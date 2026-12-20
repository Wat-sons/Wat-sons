# ORBITAL Q — Asset Ledger

All artwork in this directory is original and self-contained. No stock images, external fonts, remote sprites, analytics, scripts or animations are included.

## Manifest

| File | Size | Role | Source |
|---|---:|---|---|
| [`banner.svg`](banner.svg) | 1280 × 400 | Hero: seal mark, QUCHEN wordmark, slogan | `tools/build-orbital-assets.mjs` |
| [`orbital-q.svg`](orbital-q.svg) | 640 × 640 | Standalone square brand emblem | `tools/build-orbital-assets.mjs` |
| [`projects/xcpc-vp-tracker.svg`](projects/xcpc-vp-tracker.svg) | 1120 × 350 | Practice-matrix cover; deep ink + jade + gold | `tools/build-orbital-assets.mjs` |
| [`projects/flightly.svg`](projects/flightly.svg) | 1120 × 350 | Route-field cover; pale mist + ink + coral | `tools/build-orbital-assets.mjs` |
| [`projects/deal-radar.svg`](projects/deal-radar.svg) | 1120 × 350 | Threshold-radar cover; ink-olive + gold | `tools/build-orbital-assets.mjs` |
| [`projects/quchen-lab.svg`](projects/quchen-lab.svg) | 1120 × 350 | Five-stop launch-path cover; paper + orange | `tools/build-orbital-assets.mjs` |
| [`activity.svg`](activity.svg) | 1120 × 210 | Public GitHub activity: 365-day total, active days, streak, 53-week trace | `tools/build-activity.mjs` |
| [`end-of-transmission.svg`](end-of-transmission.svg) | 1120 × 150 | Footer seal + closing line + fading pixels | `tools/build-orbital-assets.mjs` |

## Regenerate

From the repository root:

```powershell
node tools/build-orbital-assets.mjs
GITHUB_TOKEN=<token> node tools/build-activity.mjs
node tools/verify-profile.mjs
node tools/render-check.mjs
```

`build-activity.mjs` accepts `--input path/to/graphql-response.json` for offline design work. The workflow uses the live GraphQL path and commits only when the generated file changes.

## Design Contract

- **Palette:** ink `#061416`, jade `#6DB8AA`, ivory `#EEE7D5`, gold `#CBA35F`; light covers use mist `#E9F1ED` or paper `#ECE8DC` with project-specific accents.
- **Type:** Latin display uses a Helvetica/Arial fallback stack; labels use a ui-monospace / Consolas fallback stack. No web fonts are loaded. README copy uses GitHub's native fonts and theme colours.
- **Geometry:** all plates cut the top-left and bottom-right corners; no rounded cards. The Q is a 134-radius interrupted ring (gap 26°–64°), a stepped gold tail, an orbit ellipse, a 24-tick dial and a diamond core.
- **Theme:** every image carries its own dark or light ground, so it remains legible when embedded in either GitHub theme. Only Markdown text changes with the theme.
- **Accessibility:** each SVG has an explicit `viewBox`, matching width/height, `role="img"`, `<title>`, `<desc>` and labelled headline text. README image alts are descriptive and do not hard-code volatile activity counts.
- **Safe subset:** static SVG 1.1 presentation attributes only. No scripts, remote images/fonts, filters, foreignObject, animation, inline style attributes or event handlers.

The visual rationale and review are in [`docs/superpowers/specs/2026-12-20-orbital-q-profile-design.md`](../docs/superpowers/specs/2026-12-20-orbital-q-profile-design.md) and [`docs/design-review.md`](../docs/design-review.md).
