# ORBITAL Q Profile 2.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans for inline execution. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a fully implemented, original ORBITAL Q GitHub Profile with validated local assets and a live-render check.

**Architecture:** A Node generator produces all static SVGs from the design tokens; a smaller Node script produces the public-activity plate from GitHub GraphQL; README is native GitHub Markdown + minimal HTML; a workflow refreshes only the activity plate.

**Tech Stack:** Node 22 (generator + validation), SVG 1.1, GitHub Markdown, GitHub Actions, Playwright/Chrome (visual checks), Python 3.10 (XML and contrast checks).

---

### Task 1: Record the audit and design baseline

**Files:**
- Existing baseline: `README.md`, `assets/banner.svg`, `.github/workflows/snake.yml`
- Evidence read from sibling clones: `Wat-sons`, `XCPC-VP-Tracker`, `flightly`, `deal-radar`, `wat-sons-lab`, `Wat-sons.github.io`
- Create: `docs/superpowers/specs/2026-12-20-orbital-q-profile-design.md`

- [x] Verify canonical checkout, `origin/main` and baseline commit `becbf80`.
- [x] Check four selected project repositories, live demo response, stack and facts.
- [x] Check competitions against public homepage data; keep original wording.
- [x] Record palette, mark geometry, page structure and evidence boundary in the spec.

### Task 2: Build the ORBITAL Q geometry and static assets

**Files:**
- Create: `tools/build-orbital-assets.mjs`
- Create: `assets/banner.svg`, `assets/orbital-q.svg`, `assets/end-of-transmission.svg`
- Create: `assets/projects/xcpc-vp-tracker.svg`, `assets/projects/flightly.svg`, `assets/projects/deal-radar.svg`, `assets/projects/quchen-lab.svg`

- [ ] Write shared helpers for polar arcs, chamfered plates, grid patterns, system-font text and accessible SVG metadata.
- [ ] Implement the Q mark once and reuse it in banner, emblem and footer at different scales.
- [ ] Compose the 1280×400 banner with seal at left, QUCHEN at right and readable slogan.
- [ ] Compose four 1120×350 covers: matrix/data path, route network, threshold radar, five-node launch staircase.
- [ ] Run generator and confirm all seven static SVGs parse as XML.

### Task 3: Generate the public-activity plate

**Files:**
- Create: `tools/build-activity.mjs`
- Create: `assets/activity.svg`
- Create/Modify: `.github/workflows/activity.yml`
- Delete: `.github/workflows/snake.yml`

- [ ] Query GraphQL `contributionsCollection.contributionCalendar` and public non-fork repo total.
- [ ] Compute total contributions, active days, longest streak and 53 weekly totals; fail loudly on missing data.
- [ ] Render one ink plate with one sparkline and three readings; include generation date and labels.
- [ ] Add weekly/manual workflow with `contents: write`, setup-node, script run and a no-diff-safe commit step.
- [ ] Run locally with the authenticated credential and inspect computed numbers.

### Task 4: Rewrite README and documentation

**Files:**
- Modify: `README.md`
- Create: `assets/README-assets.md`
- Create: `docs/design-review.md`
- Create: `docs/compatibility-report.md`
- Delete: obsolete `assets/links/**`, `tools/make-link-buttons.mjs`

- [ ] Replace hero, add exact six section headings, four project entries, abbreviated + full competitions, activity fallback, six connect entries and footer.
- [ ] Ensure all asset references are relative and all project/contact links are real.
- [ ] Document asset purpose and editing workflow in `assets/README-assets.md`.
- [ ] Leave obsolete assets and workflow out of the README and delete them in the cleanup commit.

### Task 5: First-pass visual review and refinement

**Files:**
- Review: all SVG assets and `README.md`
- Modify as findings require
- Create: `docs/design-review.md`

- [ ] Render first pass in Chrome at 1280 and 390 CSS px, dark and light emulation.
- [ ] Check title/art collisions, visual weight, mobile legibility, repetition, template signals, and decorative noise.
- [ ] Remove or simplify anything that does not support brand recall, project recognition or factual clarity.
- [ ] Re-run generator, tests and render checks after refinements.

### Task 6: Compatibility verification and delivery

**Files:**
- Create: `tools/verify-profile.mjs`
- Create: `docs/compatibility-report.md`
- Create: `docs/evidence/` local verification output (only compact, non-sensitive evidence is committed)

- [ ] Run a script that verifies SVG XML, viewBox, dimensions, local references, required anchors, heading count, link inventory and contrast pairs.
- [ ] Use Playwright/Chrome to verify every inline SVG's element bounding boxes stay inside the canvas, at desktop and mobile widths.
- [ ] Check all URLs reachable through the configured network route; record anti-bot outcomes separately from missing links.
- [ ] Commit, push to `origin/main` via HTTPS, then verify the live GitHub profile DOM and asset responses.
- [ ] Capture final dark/light screenshots locally; confirm README section count, image natural sizes, and no horizontal overflow.
- [ ] Write final compatibility report with actual observed outcomes and no overclaims.

## Verification Command Sheet

```powershell
node tools/build-orbital-assets.mjs
node tools/build-activity.mjs
node tools/verify-profile.mjs
node tools/render-check.mjs
git diff --check
git status --short
```

Expected: generator exits 0, all local asset checks pass, Chrome reports no clipped text, `git diff --check` has no output and intended files are staged before commit.
