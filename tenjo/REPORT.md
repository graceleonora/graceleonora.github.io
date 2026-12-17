# REPORT: Tenjo, a field of possible futures

Written 17 December 2026.

## What was built

One file, `tenjo/index.html` (about 47 KB), with its CSS and JavaScript inside it. System fonts only. It makes no network request of any kind, and stores nothing.

- A small agent-based model: 40 patches in an 8 by 5 grid, one number each (plant cover, 0 to 1), yearly steps from 2027 to 2040, a seeded random number generator.
- 36 futures (4 data centre options by 3 climates by 3 community responses), each run with seeds 1, 2 and 3: 108 runs.
- Spanish first, with an English switch. Every label exists in both.

## Which steps were done

| Step | Status | Notes |
|---|---|---|
| 1. The model | Done | The model itself is about 60 lines, after the `ASSUMPTIONS` object. |
| 2. The field | Done | 108 SVG lines, three selectors, a readout on touch, hover or arrow keys, a computed sentence, a text description, and a table of the 36 futures. |
| 3. Where each value comes from | Done | 23 entries. Four statuses plus a fifth, "added by a participant", which Step 5 needs. |
| 4. What the model does not hold | Done | Fourth item left in its bracket. |
| 5. Add what you know | Done | Changes the value, status and source, reruns the 108 runs, writes to a record. Restore button. Memory only. |
| 6. The grid (optional) | Done | Labelled as a diagram, not a map. Year slider. |
| 7. Link to the sounding world (optional) | Placeholder only | The heading is there with the bracket and no link. See "Brackets". |
| 8. Second measure (optional) | Done | Water per year, same selectors. |
| Deploy | **Not done** | See "Deploying" below. |

## Checked in a browser (Chromium, 1280 px and 380 px wide)

- The only request is the page itself. No console errors.
- 108 lines draw in each chart. Selectors change which are strong.
- The sentence changes with the selection and after a value is added.
- Adding a value redraws the field, marks the value "added by a participant" and writes to the record. Restore works.
- No sideways scroll at 380 px. The prototype notice is on the first screen at 380 by 700.
- Keyboard: selectors, chart (arrow keys step through lines), slider, form and buttons were all reached and used by keyboard.

Not checked: a real phone, Safari, Firefox, a screen reader.

## Choices I made that you did not specify

1. **A future "crosses a threshold" if at least one of its three runs does.** The page says so under the chart. The stricter rule (all three runs) gives smaller counts.
2. **Year 2027 is the starting state** (all patches at 0.4). The first step is 2028, so the earliest possible threshold is 2030, and the water chart runs from 2028.
3. **The same three seeds are used for every future**, so seed 1 has the same dry years in every future with the same climate. This makes the futures comparable.
4. **Water is in relative units**: 1.0 is the rain of an ordinary year in the "as now" climate. The page says this is not litres or millimetres.
5. **With all three selectors on "all", every line is faint**, as specified. The sentence then speaks of all 36 futures.
6. **The grid shows** the line last touched or focused, or the first run that matches the selectors.
7. **The restore button** leaves the record in place and adds a line saying the assumptions were restored.
8. **Parallel Studio "es aliado"** in the Spanish footer, for "is a partner". "Socio" can imply a business partner.

## Every assumption and its value

Every source is "Grace Turtle, December 2026". Every status is "assumed". I chose the numbers so that the lines spread apart by 2040. They carry no other meaning.

| Key | Name | Value |
|---|---|---|
| `startCover` | Starting plant cover of each patch (0 to 1) | 0.4 |
| `waterNeeded` | Water a patch needs in a year to grow | 0.9 |
| `growthRate` | How fast cover grows when water is above the need | 0.5 |
| `declineRate` | How fast cover falls when water is below the need | 0.4 |
| `neighbourEffect` | Boost to growth from the cover of neighbouring patches | 0.5 |
| `noise` | Random yearly variation per patch | 0.02 |
| `rain_wetter` | Yearly rainfall, wetter climate | 1.15 |
| `rain_now` | Yearly rainfall, climate as now | 1 |
| `rain_drier` | Yearly rainfall, drier climate | 0.95 |
| `dryChance_wetter` | Chance of a dry year, wetter climate | 0.1 |
| `dryChance_now` | Chance of a dry year, climate as now | 0.2 |
| `dryChance_drier` | Chance of a dry year, drier climate with more El Niño years | 0.35 |
| `dryYearFactor` | Share of rainfall that falls in a dry year | 0.6 |
| `year_announced` | Year the data centre starts to press on water, if built as announced (the model does not hold the real date) | 2028 |
| `year_delayed` | Year it starts to press on water, if delayed | 2031 |
| `pressure_built` | Pressure on shared water, data centre built | 0.1 |
| `pressure_scaled` | Pressure on shared water, data centre scaled up | 0.2 |
| `retain_now` | Water the land retains, response as now | 0 |
| `retain_conservation` | Water the land retains, conservation response | 0.08 |
| `retain_regenerative` | Water the land retains, regenerative response | 0.16 |
| `recover_now` | Speed of cover recovery, response as now | 1 |
| `recover_conservation` | Speed of cover recovery, conservation response | 1.3 |
| `recover_regenerative` | Speed of cover recovery, regenerative response | 1.6 |

Also fixed in the code and not listed as assumptions: the grid is 8 by 5, the years are 2027 to 2040, the seeds are 1, 2 and 3, a threshold is three falling years in a row, and the sentence counts thresholds before 2035.

With these values the opening sentence reads: 8 of 36 futures cross a threshold before 2035; all 8 have the data centre delayed, built or scaled up, the climate as now or drier, and the community response as now or conservation. In 2040, cover ranges from 0.07 to about 0.99.

## Brackets left unfilled

Each is highlighted in pale yellow on the page so that it is easy to find. Search `index.html` for `[`.

| Bracket | Where | What is needed |
|---|---|---|
| `[rewilding]` / `[renaturalización]` | The question above the chart | Organizmo's own word. "Renaturalización" is my translation of the placeholder, not Organizmo's word. In Spanish the article "la" and "la pone" must agree with the word chosen. |
| `[Anything Organizmo has chosen to keep out. Reason: withheld by the community.]` | Fourth item of "What the model does not hold" | What Organizmo keeps out, or delete the item. |
| `[address of the sounding room]` | "Listen to the territory" | The address, as a link. Your note says the sounding room must first stop saying it will be built on Pask. If there is no time, delete the whole section. |
| `[Licence]` | Footer, and the `LICENSE` file | A licence. `LICENSE` is a placeholder that grants no permission. |
| `[repository address]` | Footer | If the code stays in this repository after merging, it would be `https://github.com/graceleonora/graceleonora.github.io/tree/main/tenjo`. |
| `[new address]` | Deployment | See below. |
| Check the Spanish | Whole page | I wrote all the Spanish beyond the lines you gave. It needs a reading by Ana María or someone at Organizmo. |

## What a reviewer could mistake for a measured fact

1. **"Year the data centre starts to press on water, if built as announced: 2028."** I do not know the announced date. 2028 is a placeholder so the model can run. The label says the model does not hold the real date, but a reader may still take 2028 as the announced year. Replace it with the real date and a link (status "recorded"), or keep it and be ready to say it is assumed.
2. **"Delayed to 2031."** From your brief. It appears in a selector label, which looks more settled than a table row.
3. **The three reasons in "What the model does not hold"**: "not disclosed by the developer", "not in any public map", "no public figure at municipal level". These are claims about the world, taken from your brief. I did not verify them. Each should be true on the day of submission.
4. **"Built as announced"** implies there is a public announcement. The page does not link to one.
5. **"More El Niño years"** names a real phenomenon. The dry-year chances (0.1, 0.2, 0.35) are not taken from any climate record.
6. **Numbers with two decimals**, such as "cover in 2040: 0.26", look precise. Each is labelled as modelled from assumptions, but the precision can still mislead.
7. **The grid of patches** could be read as a plan of the land. It is labelled "not a map", and the patches have no position in the real territory.
8. **"The land held by Fundación Organizmo"** and **"Made with Fundación Organizmo"** are from your brief. They state a relationship that Organizmo should be comfortable with.
9. **The sentence under the chart** reads like a finding. It is a description of the model's output and changes when any assumption changes.

The page does not show where the data centre is, draws no map, and does not mention Pask or any platform.

## Deploying

Not done yet, for two reasons:

- The new address is still a bracket.
- This repository publishes `main` to queering.ai through GitHub Pages. The work is on the branch `claude/wonderful-allen-3nalvq`. Merging it would publish the page at `https://queering.ai/tenjo/`. I did not merge, because that changes your public site.

`_config.yml` now excludes `tenjo/README.md`, `tenjo/REPORT.md` and `tenjo/LICENSE` from the built site, so only the page itself would be published.

## AI disclosure

This page was built with Claude Code, Anthropic's AI coding tool. Name it in the application's AI disclosure.
