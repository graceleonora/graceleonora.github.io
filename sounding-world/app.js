/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */
"use strict";
(async function () {
  const $ = (id) => document.getElementById(id);
  const RAD = Math.PI / 180;
  const world = await (await fetch("data/world.json")).json();
  const P = world.points, M = world.months;
  const byId = Object.fromEntries(P.map((p) => [p.id, p]));
  const monthOf = Object.fromEntries(M.map((m) => [m.month, m]));
  const R0 = world.hearing.radius, LIMIT = world.hearing.limit;
  const unit = (lon, lat) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  P.forEach((p) => { p.v = unit(p.lon, p.lat); });
  const unvisited = new Set(world.unvisited);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- hearing: the same rule as pipeline/movement_check.py ---------- */
  function hearing(lon, lat) {
    const f = unit(lon, lat);
    const d = P.map((p) => Math.acos(Math.max(-1, Math.min(1, dot(f, p.v)))) / RAD);
    let R = R0;
    if (P.length > LIMIT) R = Math.min(R, d.slice().sort((a, b) => a - b)[LIMIT]);
    let sum = 0;
    const w = d.map((x) => { const v = x < R ? Math.cos(Math.PI * x / (2 * R)) ** 2 : 0; sum += v; return v; });
    const k = Math.max(1, sum);
    let nearest = 0;
    d.forEach((x, i) => { if (x < d[nearest]) nearest = i; });
    return { d, R, gain: w.map((v) => v / k), nearest };
  }

  /* ---------- state ---------- */
  const today = new Date();
  const step = Math.min(364, Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(today.getFullYear(), 0, 1)) / 864e5));
  const start = byId[world.agents.wandering[step]];
  const S = { lon: start.lon, lat: start.lat, glide: null, follow: null, playing: false, h: null, shownPoint: null, shownMonth: null };
  const facedMonth = () => ((Math.round(S.lon / 30) % 12) + 12) % 12 + 1;
  const AGENTS = { expecting: "Expecting", surprised: "Surprised", wandering: "Wandering" };

  /* ---------- sound ---------- */
  let ctx = null, master = null;
  const voices = new Map();
  const probe = document.createElement("audio");
  const EXT = probe.canPlayType('audio/ogg; codecs="opus"') ? "ogg" : "mp4";

  function voiceFor(p) {
    let v = voices.get(p.id);
    if (v) return v;
    v = { ready: false, dead: false };
    voices.set(p.id, v);
    fetch(`audio/${p.id}.${EXT}`).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((buf) => {
      if (v.dead) return;
      const m = monthOf[p.month];
      v.src = new AudioBufferSourceNode(ctx, { buffer: buf, loop: true });
      v.gain = new GainNode(ctx, { gain: 0 });
      v.pan = new StereoPannerNode(ctx, { pan: 0 });
      v.src.connect(v.gain).connect(v.pan).connect(master);
      /* seen and heard: where the two views disagree, the sound is doubled */
      v.delay = new DelayNode(ctx, { delayTime: m.delay_ms / 1000, maxDelayTime: 0.25 });
      v.wet = new GainNode(ctx, { gain: 0.8 * m.gap });
      v.gain.connect(v.delay).connect(v.wet).connect(v.pan);
      v.src.start(0, Math.random() * buf.duration);
      v.ready = true;
      hear();
    }).catch(() => { voices.delete(p.id); });
    return v;
  }

  function hear() {
    S.h = hearing(S.lon, S.lat);
    if (!ctx || !S.playing) return;
    const right = [-Math.sin(S.lon * RAD), Math.cos(S.lon * RAD), 0];
    const t = ctx.currentTime;
    P.forEach((p, i) => {
      const d = S.h.d[i];
      if (d < S.h.R + 8) {
        const v = voiceFor(p);
        if (v.ready) {
          v.gain.gain.setTargetAtTime(S.h.gain[i], t, 0.027);          /* about 80 ms to settle */
          v.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, dot(p.v, right) / Math.sin(R0 * RAD))), t, 0.027);
        }
      } else {
        const v = voices.get(p.id);
        if (v && v.ready) v.gain.gain.setTargetAtTime(0, t, 0.027);
        if (v && d > S.h.R + 30) {                                      /* far away: let the clip go */
          v.dead = true;
          if (v.src) { try { v.src.stop(t + 0.3); } catch (e) {} setTimeout(() => v.pan.disconnect(), 400); }
          voices.delete(p.id);
        }
      }
    });
  }

  async function startSound() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = new GainNode(ctx, { gain: 2 });
      master.connect(new DynamicsCompressorNode(ctx, { threshold: -6, ratio: 12, attack: 0.003, release: 0.2 })).connect(ctx.destination);
    }
    await ctx.resume();
    S.playing = true;
    $("start").disabled = true; $("stop").disabled = false;
    $("state").textContent = "Sounding.";
    hear(); panels(true);
  }
  function stopSound(why) {
    if (!ctx) return;
    ctx.suspend();
    S.playing = false;
    $("start").disabled = false; $("stop").disabled = true;
    $("start").textContent = "Start sounding again";
    $("state").textContent = why || "Stopped.";
  }
  $("start").addEventListener("click", startSound);
  $("stop").addEventListener("click", () => stopSound());
  let hiddenWhilePlaying = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && S.playing) { hiddenWhilePlaying = true; stopSound("Paused while the page is hidden."); }
    else if (!document.hidden && hiddenWhilePlaying) { hiddenWhilePlaying = false; startSound(); }
  });

  /* ---------- the sphere, drawn on a 2D canvas ---------- */
  const cv = $("sphere"), g = cv.getContext("2d");
  let W = 0, H = 0, scale = 1, dirty = true;
  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.max(W, H * 1.15) / 2 / Math.tan(50 * RAD);
    dirty = true;
  }
  addEventListener("resize", resize);

  function camera() {
    const lo = S.lon * RAD, la = S.lat * RAD;
    return { f: unit(S.lon, S.lat), r: [-Math.sin(lo), Math.cos(lo), 0], u: [-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la)] };
  }
  function project(c, v) {
    const z = dot(v, c.f);
    if (z < 0.08) return null;
    return [W / 2 + scale * dot(v, c.r) / z, H / 2 - scale * dot(v, c.u) / z, z];
  }
  function path(c, pts) {
    let pen = false;
    g.beginPath();
    for (const v of pts) {
      const q = project(c, v);
      if (!q) { pen = false; continue; }
      if (pen) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]);
      pen = true;
    }
    g.stroke();
  }
  const meridian = (lon) => { const a = []; for (let la = -86; la <= 86; la += 4) a.push(unit(lon, la)); return a; };
  const INK = "#f6f3ee", ACC = "#d86fc0", DIM = "rgba(246,243,238,.22)";

  function draw() {
    const c = camera(), h = S.h;
    g.clearRect(0, 0, W, H);
    g.lineWidth = 1; g.setLineDash([]);
    g.strokeStyle = DIM;
    for (let m = 0; m < 12; m++) path(c, meridian(m * 30 - 15));
    const eq = []; for (let lo = 0; lo <= 360; lo += 4) eq.push(unit(lo, 0));
    g.strokeStyle = "rgba(246,243,238,.5)"; path(c, eq);
    /* months where seen and heard disagree are marked with a hatch */
    g.setLineDash([2, 5]);
    for (const m of M) {
      g.strokeStyle = `rgba(216,111,192,${(0.15 + 0.75 * m.gap).toFixed(2)})`;
      if (m.gap >= 0.4) for (const off of [-9, -3, 3, 9]) path(c, meridian((m.month - 1) * 30 + off));
    }
    g.setLineDash([]);
    g.font = '12px "JetBrains Mono", monospace'; g.textAlign = "center";
    for (const m of M) {
      const q = project(c, unit((m.month - 1) * 30, -5));
      if (!q) continue;
      g.fillStyle = m.heard_is === "generated" ? ACC : INK;
      g.fillText(`${m.name.slice(0, 3)} ${m.year}`, q[0], q[1]);
      g.fillStyle = "rgba(246,243,238,.6)";
      g.fillText(m.heard_is === "generated" ? "to come" : "recorded", q[0], q[1] + 15);
    }
    /* what is within hearing */
    g.strokeStyle = "rgba(246,243,238,.35)";
    g.beginPath(); g.arc(W / 2, H / 2, scale * Math.tan(h.R * RAD), 0, 7); g.stroke();
    g.beginPath(); g.moveTo(W / 2 - 6, H / 2); g.lineTo(W / 2 + 6, H / 2); g.moveTo(W / 2, H / 2 - 6); g.lineTo(W / 2, H / 2 + 6); g.stroke();
    /* agents' trails: the last fourteen days */
    Object.keys(AGENTS).forEach((k, n) => {
      const trail = [];
      for (let s = Math.max(0, step - 14); s <= step; s++) trail.push(byId[world.agents[k][s]].v);
      g.strokeStyle = ["rgba(246,243,238,.55)", "rgba(216,111,192,.7)", "rgba(150,190,255,.6)"][n];
      g.setLineDash([[], [6, 4], [1, 4]][n]); g.lineWidth = 1.5; path(c, trail); g.setLineDash([]); g.lineWidth = 1;
      const q = project(c, trail[trail.length - 1]);
      if (q) { g.fillStyle = g.strokeStyle; g.textAlign = "left"; g.fillText(AGENTS[k] + (S.follow === k ? " (following)" : ""), q[0] + 14, q[1] - 12); g.textAlign = "center"; }
    });
    /* the sounding points */
    P.forEach((p, i) => {
      const q = project(c, p.v);
      if (!q) return;
      const r = 4 + 11 * Math.sqrt(h.gain[i]);
      if (h.gain[i] > 0) { g.fillStyle = `rgba(216,111,192,${(0.12 + 0.5 * h.gain[i]).toFixed(2)})`; g.beginPath(); g.arc(q[0], q[1], r + 7, 0, 7); g.fill(); }
      g.beginPath(); g.arc(q[0], q[1], r, 0, 7);
      if (p.status === "recorded") { g.fillStyle = INK; g.fill(); } else { g.strokeStyle = ACC; g.lineWidth = 2.5; g.stroke(); g.lineWidth = 1; }
      if (p.expected) { g.strokeStyle = p.status === "recorded" ? INK : ACC; g.beginPath(); g.arc(q[0], q[1], r + 4, 0, 7); g.stroke(); }
      if (unvisited.has(p.id)) { g.strokeStyle = INK; g.setLineDash([2, 3]); g.beginPath(); g.arc(q[0], q[1], r + 8, 0, 7); g.stroke(); g.setLineDash([]); }
      if (i === h.nearest) { g.fillStyle = INK; g.fillText(p.id, q[0], q[1] - r - 12); }
    });
  }

  /* ---------- the panels follow the listener ---------- */
  const row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
  function panels(force) {
    const m = monthOf[facedMonth()], p = P[S.h.nearest];
    if (force || S.shownMonth !== m.month) {
      S.shownMonth = m.month;
      $("seenSub").textContent = `${m.name} ${m.year} · scene of ${m.scene_date}, ${m.overpass_utc.slice(0, 5)} UTC · ${m.platform}`;
      $("seenRgb").src = `img/seen_${m.tag}_true_colour.webp`; $("seenRgb").alt = m.seen_text;
      $("seenNdvi").src = `img/seen_${m.tag}_ndvi.webp`; $("seenNdvi").alt = m.ndvi_text;
      $("seenText").textContent = `${m.seen_text} ${m.ndvi_text}`;
      const whose = m.heard_is === "generated" ? " The heard side of this month is the model's: the recorder had stopped." : "";
      $("gapText").textContent = m.gap >= 0.4
        ? `Seen and heard disagree here (${m.gap.toFixed(2)} on a scale of 0 to 1). This month's sound is doubled with a ${Math.round(m.delay_ms)} ms delay.${whose}`
        : `Seen and heard are close here (${m.gap.toFixed(2)} on a scale of 0 to 1).${whose}`;
    }
    if (force || S.shownPoint !== p.id) {
      S.shownPoint = p.id;
      const when = p.status === "recorded" ? `recorded ${p.time.slice(0, 5)} on ${p.date}` : `generated for ${monthOf[p.month].name}, the time to come`;
      $("heardSub").textContent = `${p.id} · ${when}`;
      $("card").innerHTML = row("Status", p.status === "recorded" ? "Recorded" : "Generated")
        + (p.status === "generated" ? row("Made from", `half-second pieces of ${p.made_from.join(", ")}`) : row("Source", `<a href="${p.source_page}">the Observatory's page for this recording</a>`))
        + row("Admitted by", p.admitted_by.join("; ")) + row("Visibility", p.visibility)
        + row("Surprise", `${p.surprise.toFixed(2)}${p.expected ? " (this month's expected sound)" : ""}`)
        + row("No agent has visited", unvisited.has(p.id) ? "yes" : "no");
      if (S.playing) { $("spec").hidden = false; $("spec").src = `img/${p.id}.png`; $("spec").alt = p.heard_text; $("heardText").textContent = p.heard_text; }
      const n = S.h.gain.filter((x) => x > 0).length;
      $("where").textContent = `Facing ${m.name} ${m.year}, ${m.heard_is === "generated" ? "the time to come" : "recorded"}. Nearest point ${p.id}, ${when}. ${n} point${n === 1 ? "" : "s"} within hearing.`;
    }
  }

  /* ---------- moving ---------- */
  function face(lon, lat) {
    S.lon = ((lon % 360) + 360) % 360; S.lat = Math.max(-85, Math.min(85, lat));
    hear(); panels(false); dirty = true;
  }
  function manual(dlon, dlat) { S.glide = null; setFollow(null); face(S.lon + dlon, S.lat + dlat); }
  function glideTo(lon, lat) {
    if (reduced) { face(lon, lat); return; }
    let d = ((lon - S.lon + 540) % 360) - 180;
    S.glide = { lon0: S.lon, lat0: S.lat, dlon: d, dlat: lat - S.lat, t0: performance.now(), ms: 400 + 12 * Math.hypot(d, lat - S.lat) };
  }
  let drag = null;
  cv.addEventListener("pointerdown", (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const k = 100 / Math.max(W, H * 1.15);
    manual(-(e.clientX - drag[0]) * k, (e.clientY - drag[1]) * k);
    drag = [e.clientX, e.clientY];
  });
  ["pointerup", "pointercancel"].forEach((n) => cv.addEventListener(n, () => { drag = null; }));
  cv.addEventListener("keydown", (e) => {
    const t = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
    if (t) { e.preventDefault(); manual(t[0], t[1]); }
  });
  document.querySelectorAll("[data-turn]").forEach((b) => b.addEventListener("click", () => { const t = b.dataset.turn.split(",").map(Number); manual(t[0], t[1]); }));

  const go = $("goto");
  go.innerHTML = '<option value="">a month…</option>' + M.slice().sort((a, b) => a.month - b.month)
    .map((m) => `<option value="${m.month}">${m.name} ${m.year} · ${m.heard_is === "generated" ? "to come, generated" : "recorded"}</option>`).join("");
  go.addEventListener("change", () => { if (go.value) { setFollow(null); glideTo((go.value - 1) * 30, 0); go.value = ""; } });

  function slope(sign) {
    const here = P[S.h.nearest];
    const next = here.neighbours.map((id) => byId[id]).sort((a, b) => sign * (b.surprise - a.surprise))[0];
    setFollow(null);
    if (sign * (next.surprise - here.surprise) <= 0) {
      $("where").textContent = `${here.id} is already the ${sign > 0 ? "most surprising" : "most expected"} of its neighbours.`;
      glideTo(here.lon, here.lat); return;
    }
    glideTo(next.lon, next.lat);
  }
  $("toExpected").addEventListener("click", () => slope(-1));
  $("toSurprising").addEventListener("click", () => slope(1));

  function setFollow(k) {
    S.follow = k;
    document.querySelectorAll("#agents button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.agent === k)));
    if (!k) return;
    const p = byId[world.agents[k][step]];
    $("agentNote").textContent = `Today is step ${step + 1} of 365. ${AGENTS[k]} is at ${p.id}, ${monthOf[p.month].name}, ${p.status}. It moves once a day.`;
    glideTo(p.lon, p.lat);
  }
  $("agents").innerHTML = Object.entries(AGENTS).map(([k, n]) => `<button data-agent="${k}" aria-pressed="false">${n}</button>`).join(" ");
  document.querySelectorAll("#agents button").forEach((b) => b.addEventListener("click", () => setFollow(S.follow === b.dataset.agent ? null : b.dataset.agent)));
  $("agentNote").textContent = `Three agents move through this space, one step a day. ${world.unvisited.length} of ${P.length} points have never been visited by any of them.`;

  /* ---------- the sensing cards: figures taken from the data ---------- */
  const cloudy = M.filter((m) => m.clear < 0.97);
  $("cloudy").textContent = cloudy.length
    ? `in ${cloudy.map((m) => `${m.name} ${m.year}`).join(" and ")} the clearest scene of the month was still partly cloud.` : "";
  $("overpass").textContent = `${M[0].overpass_utc.slice(0, 5)} UTC`;
  $("landcover").textContent = Object.entries(world.land_cover.share_of_box).sort((x, y) => y[1] - x[1])
    .map(([k, v]) => `${k}: ${(100 * v).toFixed(v < 0.01 ? 1 : 0)}% of the box`).join(". ") + ".";
  $("elevation").textContent = `In this box the land runs from ${Math.round(world.elevation.lowest_metres)} to ${Math.round(world.elevation.highest_metres)} metres.`;
  const player = (id, kind, label) => `<label>${label}<audio controls preload="none"><source src="audio/ear_${id}_${kind}.ogg" type='audio/ogg; codecs="opus"'><source src="audio/ear_${id}_${kind}.mp4" type="audio/mp4"></audio></label>`;
  $("dropped").innerHTML = world.dropped.map((id) => {
    const p = byId[id];
    return `<div class="ear"><p class="mono">${id} · recorded ${p.time.slice(0, 5)} on ${p.date}</p>
      ${player(id, "recording", "The recording")}${player(id, "codec", "What the codec rebuilt")}${player(id, "dropped", "The recording minus the rebuild")}
      <div class="scroll" tabindex="0" aria-label="Three spectrograms, scrolls sideways"><img loading="lazy" width="1723" height="779" src="img/ear_${id}.webp"
        alt="Three spectrograms of ${id}, stacked: the recording, the codec's rebuild, and the difference between them. The rebuild resembles the recording. The difference is nearly as full as the recording itself."></div></div>`;
  }).join("");

  function frame(now) {
    if (S.glide) {
      const gl = S.glide, x = Math.min(1, (now - gl.t0) / gl.ms), e = x * x * (3 - 2 * x);
      face(gl.lon0 + gl.dlon * e, gl.lat0 + gl.dlat * e);
      if (x >= 1) S.glide = null;
    }
    if (dirty) { draw(); dirty = false; }
    requestAnimationFrame(frame);
  }
  resize(); face(S.lon, S.lat); panels(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { dirty = true; });
  requestAnimationFrame(frame);
  window.soundingWorld = { hearing, state: S, voices };
})();
