# ORBITAL Q — QUCHEN Profile 2.0 Design Specification

Date: 2026-12-20  
Repository: `Wat-sons/Wat-sons`  
Baseline: `becbf80` (`main`, clean and equal to `origin/main` at audit time)

## 1. Objective

Replace the terminal/neon GitHub Profile with a compact, recognisable personal brand: **QUCHEN — ORBITAL Q**. The profile should read as a digital laboratory and technical archive, not a generic developer résumé or a README-template collage.

Success means:

1. The orbital Q is identifiable without the wordmark.
2. The hero has one strong focal point and enough negative space to breathe.
3. Projects are the visual centre of the page after the hero.
4. Achievement claims remain traceable to public repository content.
5. The page works as native GitHub Markdown/HTML, without scripts or injected CSS.

## 2. Evidence Boundary

The baseline README, the profile's own `projects/github-profile` checkout, the public project repositories, the live project sites, and the public website's structured data were checked before writing copy.

- No education, employer, research output, user count, or competition result was invented.
- The school name is already public on the personal site but is deliberately left out of the profile: it is not needed for the brand story.
- The public email address is present in the personal site's data and is the only contact channel newly surfaced in the README.
- Four selected projects are linked to their real repositories and live demos. The personal website and the larger solution archive appear as secondary archive links.
- Project metadata is qualitative; volatile star counts and stale "last updated" claims are not used.
- Five headline achievements and an expanded full record are retained. The complete record includes the two October 2026 results present in the public personal-site data (`CCPC 全国赛 · 长春站` and `第 22 届百度之星 · 决赛`), with their original wording and year. The private awards archive was not used as public copy.
- The existing Codeforces peak (`2089`, Candidate Master) comes from the public personal-site snapshot and is labelled as a peak, not as a live current rating.

## 3. Visual Thesis

**Name:** ORBITAL Q — a digital seal for an independent engineer.

The mark is not a plain letter O with a slash. It is an astrolabe-like Q:

- a heavy, interrupted jade ring forms the body;
- a thin dashed orbit and one tilted elliptical orbit surround it;
- a warm-gold, stepped data tail exits through the lower-right gap and resolves into detached pixels;
- a square seal frame with chamfered corners and dial ticks supplies order, not decoration;
- a small ivory diamond is the quiet centre.

The seal frame borrows the order and negative space of an East Asian chop without dragons, auspicious clouds, calligraphy, or a faux-antique palette. Pixel language is restricted to the Q tail, tiny indicator mosaics, and the stepped corner cuts. There are no scanlines, glows, neon gradients, cyberpunk grids, or terminal prompts.

### Palette

| Token | Value | Role |
|---|---|---|
| Ink | `#061416` | Primary dark ground |
| Deep jade | `#0B2425` | Secondary dark plate |
| Jade | `#6DB8AA` | Orbit lines, active signals |
| Pale jade | `#9AD2C4` | Q body on dark |
| Mist | `#A8C6BD` | Secondary text on ink |
| Ivory | `#EEE7D5` | Display text on ink |
| Gold | `#CBA35F` | Tail, registration marks, sparse highlight |
| Bone paper | `#ECE8DC` | Warm light cover ground |
| Mist paper | `#E9F1ED` | Pale Flightly cover ground |
| Ink on paper | `#15313A` | Text on light covers |
| Signal orange | `#E3552F` | Lab cover only; inherited from that project's identity |
| Coral | `#D66A52` | Flightly cover only; inherited from that project's identity |

The default page is not recoloured by CSS: native Markdown text follows GitHub's theme. Dark renders are self-contained ink plates, so they remain readable on both GitHub themes.

### Type

- Display: bold Helvetica/Arial-family sans, uppercase, slightly tracked. System fallback avoids font downloads and network dependencies.
- Interface/data: ui-monospace / Consolas / Courier New, uppercase labels, generous tracking.
- README body: GitHub-native type. No custom font, emoji row, or faux code terminal.
- Rhythm: 8 px base unit; large section gaps through blank lines only. No full-width horizontal rules between every section.

### Geometry

- Chamfered rectangle corners, cut at the top-left and bottom-right only.
- Orbit marks use concentric circles, interrupted arcs, sparse ticks, and small square nodes.
- Main Q ring: radius 134, stroke 20, interrupted between 26° and 64°.
- Tail: squared horizontal/vertical steps, stroke 13, followed by two detached pixel blocks.
- Seal frame: two nested chamfered squares, 12 px inset; registration marks from the orbit geometry.
- No rounded "card" container, drop shadow, glass blur, scanline, gradient text, or neon glow.

## 4. Asset Plan

| Asset | Canvas | Role |
|---|---:|---|
| `assets/banner.svg` | 1280 × 400 | Hero: seal mark, oversized QUCHEN wordmark, slogan, discipline line |
| `assets/orbital-q.svg` | 640 × 640 | Standalone square brand emblem, used small at the start of About |
| `assets/projects/xcpc-vp-tracker.svg` | 1120 × 350 | Deep ink cover; practice matrix + gold data path |
| `assets/projects/flightly.svg` | 1120 × 350 | Pale mist cover; real monitored-route network |
| `assets/projects/deal-radar.svg` | 1120 × 350 | Deep olive cover; threshold radar |
| `assets/projects/quchen-lab.svg` | 1120 × 350 | Warm paper cover; 02 projects / 03 experiments launch staircase |
| `assets/activity.svg` | 1120 × 210 | Generated public-activity plate; one sparkline and three readings |
| `assets/end-of-transmission.svg` | 1120 × 150 | Footer seal, closing line, sparse pixel tail |

All assets are local relative-path SVGs, have explicit `viewBox` + dimensions, and contain a title/description. No external images, fonts, scripts, animations, filters that require foreign objects, or watermarked material are used.

## 5. README Information Architecture

1. **Hero** — linked banner only + one compact discipline line. No long introduction.
2. **01 / ABOUT ME** — one short point of view, small emblem, five concise focus lines.
3. **02 / TECH STACK** — a typographic ledger in four groups. No icon wall, no repeated badge service.
4. **03 / SELECTED PROJECTS** — four editorial case files, each with a clickable cover, one-sentence brief, stack line, live demo, repository. Different imagery and two light covers break repetition.
5. **04 / COMPETITIVE PROGRAMMING** — compact peak-rating line, five representative results, one collapsed full table.
6. **05 / GITHUB ACTIVITY** — one custom generated plate (365-day contributions, active days, longest streak, public repository count) plus the native GitHub fallback link. No third-party stat cards, no language chart, no snake.
7. **06 / CONNECT** — six plain linked channels in two short rows plus contact email; the same understated grammar as the stack ledger.
8. **END OF TRANSMISSION** — closing graphic with "Keep exploring. Keep building."

## 6. Dynamic Data

`tools/build-activity.mjs` queries GitHub GraphQL for the public contribution calendar, writes `assets/activity.svg`, and is run by `.github/workflows/activity.yml` weekly and manually. A committed SVG remains available if a workflow run fails. The README includes a native profile link as the text fallback.

The old Snake workflow and all generated-link button assets are removed because the redesigned page no longer uses them.

## 7. Compatibility Strategy

- GitHub-supported HTML only: `div`, `sub`, `img`, `details`, `summary`, `br`.
- No `style` attributes, class-based CSS, JavaScript, iframes, `<object>`, or raw inline SVG in Markdown.
- Relative asset paths only. No raw.githubusercontent URLs, no external shields, no external fonts.
- Markdown links are ordinary inline links; HTML `details` is closed structurally with native tags.
- All SVGs use presentation attributes, local definitions, and broadly supported SVG 1.1 features.
- Theme check: Markdown is native and theme-aware; all image plates include their own background, and every text/background pair is contrast-checked. Two covers intentionally use light plates as visual punctuation.
- Validation: XML parsing, viewBox/aspect checks, local path existence, link reachability (network available via configured local proxy), heading/detail integrity, and Chrome rendering under both GitHub theme settings.
- Actual-render acceptance: push to `main`, then inspect the live `github.com/Wat-sons` DOM and take dark/light screenshots after assets and README propagate.

## 8. Deliberate Omissions

- No generic "Ask me about" stickers, visitor counter, trophies, meme badges, typing animation, streak-fire card, emoji headings, or contributor metrics.
- No top-languages chart: it is noisy, third-party hosted, and adds little to the brand.
- No visitor tracking or hidden analytics.
- No unnecessary icons directory. Stack and contact entries are linked text; accessibility and theme stability outrank decorative icon walls.
- No summary metric of total stars. At this scale it would look like filler rather than proof.

## 9. Acceptance Checks

- The Q mark remains recognisable at 128 px README display size and 40 px footer size.
- At 390 px viewport width, native text is readable and the major images still identify the project by name.
- Hero title and project titles do not collide with art, and all text stays inside its SVG canvas.
- Both `prefers-color-scheme` states show readable README text and loading images.
- All 6 contact channels, 4 project demos, 4 repositories, banner site link, and content links resolve or are known anti-bot responses.
- `docs/design-review.md` records a real second-pass critique and the removals that followed.
- `docs/compatibility-report.md` records commands, counts, and live-render evidence without claiming more than was observed.
