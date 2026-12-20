# ORBITAL Q — Second-Pass Design Review

Reviewer role: senior brand design director  
Date: 2026-12-20  
Subject: first complete ORBITAL Q profile pass (generated assets + rewritten README)

## Verdict

The concept survives the review: **ORBITAL Q** is a recognisable symbol rather than a recoloured developer template. The composition is dark without being neon-cyberpunk, the seal frame supplies order rather than costume, and the project covers give each project a different visual argument. The first pass still had a few small failures of hierarchy, contrast and repetition. Those are fixed below. Nothing new was added to make the page feel busier.

## Assessment Against the Brief

| Criterion | Rating after fixes | Evidence |
|---:|---:|---|
| First-screen visual impact | 4.5 / 5 | A large constructed Q seal anchors the left; the 130 px QUCHEN wordmark and restrained orbit slogan own the right. The emblem is the visual subject, not merely an enlarged heading. |
| Independent Q recognition | 5 / 5 | Interrupted heavy ring + stepped gold data tail + tilted orbit + dial + diamond core. The silhouette works without the word ORBITAL Q. |
| Repeated cards, badges or dividers | 4.5 / 5 | No horizontal rules, no badge service, no stats-card grid. Four covers share a system but differ in ground, scale and geometry; the only repeated framing is intentional series identity. |
| Eastern technology aesthetics | 4.5 / 5 | Chamfered seal frame, ordered negative space, dial marks and restrained jade/gold. No dragon, cloud, calligraphy, red-lantern or faux-antique motif. |
| Pixel language | 4.5 / 5 | The Q tail resolves into two detached pixels; small 6–9 px signal blocks recur sparsely. No 8-bit font, game HUD or scanline layer. |
| Project-cover differentiation | 5 / 5 | Matrix/trajectory, aerial route field, threshold radar and five-node launch path are genuinely different conceptual drawings. Two light covers create a deliberate editorial rhythm. |
| Information density | 4.5 / 5 | Each section has one task. The long awards record is collapsed. Activity is one strip, not a dashboard. The remaining length is justified by four substantial projects. |
| Dark and light GitHub themes | 5 / 5 | Native README text inherits GitHub's theme; every visual plate owns its background. All measured token pairs pass 4.5:1 after the contrast correction below. |
| Necessary statistics and decoration | 5 / 5 | One activity plate replaces the language chart, four stats cards and snake. Decoration is limited to grid, registration marks, dial ticks and pixel echoes inside the original art. |

## Findings From the First Pass

### Fixed

1. **Brand name was hidden in microcopy.** The first pass put `ORBITAL Q` only in a small top-right label. A viewer would remember the Q but might not know what to call the system. The banner kicker now reads `ORBITAL Q / INDEPENDENT ENGINEERING ARCHIVE`; the top-right meta is demoted to `VISUAL FILE 02 / 2026`.
2. **The banner repeated the page's discipline line.** A tiny four-part discipline strip sat under the slogan while the native hero subline listed the same fields. The strip was removed from the SVG. The hero image is calmer and the HTML subline remains readable at small sizes and with images unavailable.
3. **Small labels on the two light covers failed AA contrast.** Measured first-pass values were Flightly muted 4.21:1 and accent 3.22:1; Lab muted 3.74:1 and accent 3.11:1. Tokens were darkened to Flightly `#4D6669` / `#A94C3B` / `#286F6A` and Lab `#58665C` / `#B43D1E`. The weakest measured pair is now 4.73:1. The broad bright fields and original project hues remain.
4. **Every project cover repeated a signature at the bottom right.** `QUCHEN / 2026` became visual filler by the fourth cover. It was removed from all four; the archive index, project art labels and actual project heading carry enough identity.
5. **Some README copy explained the design instead of expressing it.** "No badge wall — just the working set" was cut. The blank "carried through as one continuous practice" phrase was shortened to "carried through end to end".
6. **The activity alt text hard-coded numbers that the workflow can change.** It now describes the metrics generically; the generated SVG itself retains the current figures and generation date.
7. **Art strokes crossed small text on two covers.** A path-sampling audit found three Flightly route curves passing through airport-name bounds and the radar sweep passing through `¥42`; the lab cover's top-right annotation mark also touched the `ORBITAL Q / ARCHIVE` meta line, and its dashed trail showed through the outlined tile behind `05`. Airport labels were moved to collision-free offsets, the threshold labels moved below the sweep, the stray annotation mark was removed and the outlined tiles were made opaque. Re-running the stroke/text sample now reports no collisions on Flightly or Deal Radar.

### Considered and refused

- **Add a second orbit ornament at the far right of the banner.** Rejected: it would compete with the seal and eat negative space that makes the wordmark feel intentional.
- **Restore the snake or add language share cards.** Rejected: the contribution trace already does the job, while a snake is off-brand and the language chart is noisy third-party content.
- **Turn project descriptions into bordered HTML cards.** Rejected: repeated card chrome would weaken the covers; clickable covers plus one brief plus two links is enough.
- **Add icon badges for every stack entry.** Rejected: an icon wall would reintroduce the badge aesthetic; linked plain-text names are quieter, accessible and more reliable across themes.
- **Use a bright multicolour accent on the Q ring.** Rejected: the cool jade body and single warm-gold tail are more restrained and more distinctive in memory.

## What Still Has Room to Grow

- A future issue of `ORBITAL Q` could explore one carefully printed poster-like poster asset for selected-project launch notes, but it would need a real writing occasion; it should not be added as decoration.
- The Q's dial ticks are deliberately fine and disappear at very small favicon sizes. The dominant ring/tail silhouette remains; any 16 px favicon adaptation should be drawn separately, not downscaled from this emblem.
- The cover series relies on simple diagrammatic art. A future iteration could introduce original project data-derived textures only if those remain readable at 350 px tall and do not become pseudo-dashboard chrome.

## Stop Condition

The visual system and page structure are complete. There are no pending decorative additions; further work should come from real new projects, verified results or a genuine new communication need.
