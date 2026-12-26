# ORBITAL Q 2.0 — Compatibility & Delivery Report

Checked: 2026-12-20 (Asia/Shanghai)<br>
Live page: <https://github.com/Wat-sons><br>
Baseline: `becbf80` · visual redesign: `38a531c` · activity refresh: `f54c1a9` · cover polish: `c5b8a54`

## Result

**Pass.** The redesigned profile is live on `main`, all eight local SVG assets load in the actual GitHub page in both themes, and the six README sections render in the intended order. The activity workflow has already completed a successful first run.

## Local checks

| Check | Result | Evidence |
|---|---|---|
| Node syntax (`node --check`) on four tools | Pass | no syntax errors |
| XML parse of eight SVG files | Pass | Python `ElementTree.parse` accepted all 8 |
| SVG contract | Pass | matching `viewBox`/width/height, title + desc, no script, style, foreignObject, remote href or embedded raster payload |
| SVG text containment in Chrome | Pass | `tools/render-check.mjs`: 8/8 assets, 0 text/element bounds outside their canvas; total 66 text nodes |
| Cover stroke/text sampling | Pass after polish | Flightly route labels repositioned; Deal Radar threshold labels moved below the sweep; lab annotation mark removed. No route or ring stroke now crosses Flightly or Deal Radar text. |
| Static README checks | Pass | `docs/evidence/static-check.txt`: 9 relative references resolve, 4 project entries, 1 details block, 8 meaningful image alts, 24 contrast pairs |
| Minimum text contrast in the design system | Pass | 4.73:1 — Lab accent `#B43D1E` on paper `#ECE8DC`; all measured pairs exceed 4.5:1 |
| Whitespace / patch hygiene | Pass | `git diff --check` exit 0 on the delivered commit |
| Markdown render through GitHub's own `/markdown` API | Pass | 6 `h2`, 4 `h3`, 8 `img`, 1 `details`, 23 award table rows; `<div align>`, `<img align>` and `<details>` survive |

The source of the local checks:

- [`tools/verify-profile.mjs`](../tools/verify-profile.mjs)
- [`tools/render-check.mjs`](../tools/render-check.mjs)
- [`docs/evidence/static-check.txt`](evidence/static-check.txt)
- [`docs/evidence/render-check.txt`](evidence/render-check.txt)

## Link audit

All HTTP(S) destinations in the final README were checked with Chrome-style headers through the working network route:

- **34 unique URLs** checked on the final pass.
- **33 returned a successful status** (final 200 after redirects where applicable).
- **1 returned an automated-client 403:** `https://codeforces.com/profile/quchen666`. The account itself was verified through the official Codeforces API (`user.info`, HTTP 200): handle `quchen666`, rating `1992`, peak `2089`, rank and max rank `candidate master`. The API snapshot is kept in [`docs/evidence/codeforces-api.json`](evidence/codeforces-api.json).
- All four project repositories and all four project demos return 200:
  - `XCPC-VP-Tracker`, `flightly`, `deal-radar`, `wat-sons-lab`.
- `mailto:2673052046@qq.com` comes from the public personal-site profile data and is not an HTTP response to test.
- The personal-site competition anchor `#competition` and the public contact URLs return 200.

The raw result list is in [`docs/evidence/link-check.json`](evidence/link-check.json). A misspelling of `Flightly` (`flighty` instead of the verified repository/pages slug `flightly`) was caught by this audit before the delivery commit and corrected everywhere.

## Actual GitHub rendering

System Chrome (Playwright 1.60) loaded the public profile over the working proxy. Results are recorded in [`docs/evidence/live-render.json`](evidence/live-render.json).

| View | Result |
|---|---|
| `1440 px`, dark (`prefers-color-scheme: dark`) | HTTP 200; body background `rgb(13, 17, 23)`; body text `rgb(240, 246, 252)`; 6/6 section headings; 8/8 README images loaded; article 846 px wide, scroll width 846 px |
| `1440 px`, light (`prefers-color-scheme: light`) | HTTP 200; body background `rgb(255, 255, 255)`; body text `rgb(31, 35, 40)`; 6/6 section headings; 8/8 images loaded; no horizontal overflow |
| Details on light theme | Closed by default; clicking `Extended award record` opens it; 23 table rows remain present and the article scroll width stays 846 px |
| `390 px`, light | 8/8 images loaded; article 308 px wide, scroll width 308 px; document width 390 px (no horizontal overflow); banner and covers scale to 308 px |
| Image request failures | 0 for profile assets |

Observed natural image sizes:

- banner `1280 × 400` → `846 × 264`
- orbital emblem `640 × 640` → `132 × 132` content box (plus GitHub's 20 px float padding)
- four project covers `1120 × 350` → `846 × 264` each
- activity plate `1120 × 210` → `846 × 159`
- end mark `1120 × 150` → `846 × 113`

Live screenshots:

- [README, dark, full article](evidence/live-readme-dark.png)
- [README, light, full article](evidence/live-readme-light.png)
- [README, light, 390 px](evidence/live-readme-light-mobile.png)
- [Expanded award record, light](evidence/live-awards-open-light.png)

The rendered README's images are rewritten by GitHub to repository-relative served URLs under `/Wat-sons/Wat-sons/raw/main/assets/...`; the workflow link is rewritten to `/Wat-sons/Wat-sons/blob/main/.github/workflows/activity.yml`. They do not point at camo, a badge service or an unstable third-party host.

### 2026-12-26 — Flightly cover refresh

Flightly's cover was updated with the **AERIAL JOURNAL / AERO Vol. 02.1** redesign. The profile now uses a real `1120 × 350` hero crop from the updated Flightly page (`assets/projects/flighty.webp`) instead of the retired pale route-field `flighty.svg`; the project description, tags (`TypeScript / React / Recharts`) and alt text now say AERIAL JOURNAL / AERO, and `build-orbital-assets.mjs` no longer regenerates the old vector cover. The cover set is therefore **7 SVG assets + 1 WebP project cover**; `verify-profile.mjs` validates the WebP as a lean cover asset and now checks 19 text contrast pairs.

## Activity automation

- Workflow: [`Refresh public activity`](../.github/workflows/activity.yml)
- First manual dispatch: [run `50611380696`](https://github.com/Wat-sons/Wat-sons/actions/runs/50611380696)
- Result: **success**, 8 steps completed, 23 seconds from queue to completion.
- The run generated an update and committed it as `f54c1a9` (`chore(activity): refresh ORBITAL Q signal`), changing the canonical `assets/activity.svg` from 316 to 318 public contributions.
- The workflow uses the repository `GITHUB_TOKEN`, writes only to `main`, and only commits when the generated SVG changes.

One delivery-time CDN observation: immediately after the bot commit, `/raw/main/assets/activity.svg` and `raw.githubusercontent.com/.../main/...` briefly continued to serve the previous 316-contribution bytes, while `/raw/refs/heads/main/assets/activity.svg` and the Git object at `f54c1a9` already contained 318. A later recheck returned 318 from `/raw/main` too. This was normal edge-cache lag on the same stable relative URL, not a missing asset or a layout failure.

### 2026-12-26 — activity board 2.0 (live, not weekly)

The weekly 365-day plate was replaced by a live board and a generated README feed:

- Schedule changed from Monday-only to **every 3 hours at :17 UTC**; pushes to `main` also trigger a refresh (the bot's own commit is skipped via `paths-ignore` to avoid a loop); manual dispatch remains.
- `tools/build-activity.mjs` now queries the public contribution calendar plus recently pushed repos (GraphQL) and public events (REST `/users/Wat-sons/events/public`). It renders a 26-week daily heatmap, today / last-7-days / current-streak counters, the yearly totals and the latest public activity; the README block between `ACTIVITY:START/END` is regenerated from the same run.
- Events are deduplicated per repository (newest event per repo) and the events list falls back to recently pushed repositories if the REST call fails — never invented activity.
- Commits happen only when `assets/activity.svg` or the README block changes. Details and local commands: [`ACTIVITY-BOARD.md`](ACTIVITY-BOARD.md).
- Proof on the same day: workflow run [`51898510121`](https://github.com/Wat-sons/Wat-sons/actions/runs/51898510121) completed success from the push; its bot commit [`20776c0`](https://github.com/Wat-sons/Wat-sons/commit/20776c0) refreshed `assets/activity.svg` (356 public contributions / 4 today / 57 last 7 days / 20-day streak) and the README **Recently pushed** feed. The bot commit did not trigger another run (paths-ignore).

## Requirements trace

| Brief requirement | Where it landed |
|---|---|
| Original ORBITAL Q | [`assets/orbital-q.svg`](../assets/orbital-q.svg), reused in banner and end mark |
| Original SVG banner | [`assets/banner.svg`](../assets/banner.svg) |
| 3–5 real selected projects with covers, tags, repository and demo links | 4 projects in README §03; covers under [`assets/projects/`](../assets/projects) |
| Real competition record, no invented results | README §04; 5 featured results + collapsed 23-row public record |
| Auxiliary GitHub activity with fallback | README §05; custom generated plate + native profile link |
| Unified Connect entries | README §06; GitHub, site, public email, Codeforces, Nowcoder, writing |
| Ending line and transmission graphic | README footer; [`assets/end-of-transmission.svg`](../assets/end-of-transmission.svg) |
| Relative local image paths | verified by static check and by live GitHub rendering |
| GitHub-safe HTML/Markdown, no JS/CSS injection | static check; live DOM; only `div`, `sub`, `img`, `br`, `details`, `summary` |
| Dark/light theme readability | explicit ink/light image grounds; measured text contrast; live dark/light render |
| Visual review with removals | [`docs/design-review.md`](design-review.md) |
| Design specification | [`docs/superpowers/specs/2026-12-20-orbital-q-profile-design.md`](superpowers/specs/2026-12-20-orbital-q-profile-design.md) |

## File change list

**Replaced**

- `README.md`
- `assets/banner.svg`

**Added**

- `.github/workflows/activity.yml`
- `assets/orbital-q.svg`
- `assets/activity.svg`
- `assets/end-of-transmission.svg`
- `assets/projects/xcpc-vp-tracker.svg`
- `assets/projects/flightly.svg`
- `assets/projects/deal-radar.svg`
- `assets/projects/quchen-lab.svg`
- `assets/README-assets.md`
- `docs/design-review.md`
- `docs/compatibility-report.md`
- `docs/superpowers/specs/2026-12-20-orbital-q-profile-design.md`
- `docs/superpowers/plans/2026-12-20-orbital-q-profile.md`
- `tools/build-orbital-assets.mjs`
- `tools/build-activity.mjs`
- `tools/verify-profile.mjs`
- `tools/render-check.mjs`
- `docs/evidence/*` (checks, link audit, live render metrics and screenshots)

**Removed**

- `.github/workflows/snake.yml` (old dynamic asset no longer referenced)
- `assets/links/**` (old hard-coded link buttons)
- `tools/make-link-buttons.mjs` (old button generator)

## Known limits / sensible next steps

1. Codeforces blocks simple automated GETs from this network with 403; keep the link, and use its official API (or a browser) for verification. I did not replace the canonical profile link.
2. The activity board is a public-contribution snapshot refreshed every 3 hours (GitHub may delay scheduled runs). It is not a real-time dashboard and does not include private contributions. If cadence matters, change the cron in the workflow.
3. GitHub's edge cache can lag a few moments behind an automated commit. A reload after cache expiry shows the new plate at the same path; no action is normally needed.
4. The Q is drawn for 640 px and above all the way down to a 40 px footer mark. If a 16 px favicon is later needed, draw a simplified ring/tail variant rather than downscaling the full dial.
5. Any future project addition should keep the same rule: real repository + real demo + a cover that expresses that project rather than repeating the archive frame with another title.
