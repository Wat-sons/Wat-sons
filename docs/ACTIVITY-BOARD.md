# Live GitHub activity board — how it works

Section 05 of the profile is no longer a weekly, one-number plate. It is a live activity board rendered from public GitHub data, plus a generated **Latest public activity** feed in the README.

## What updates

| Artifact | Source | Refresh |
|---|---|---|
| `assets/activity.svg` | GitHub GraphQL (contribution calendar, public repo count, recently pushed repos) + REST public events | Rebuilt by [the activity workflow](../.github/workflows/activity.yml) **every 3 hours at :17 UTC**, after pushes to `main`, and on manual dispatch |
| `README.md` block between `<!-- ACTIVITY:START -->` and `<!-- ACTIVITY:END -->` | Same run — latest public events and recently pushed repositories | Same run |

`README.md` and `assets/activity.svg` are committed by the workflow only when their content actually changes. No refresh → no commit. The workflow has `contents: write`, uses the repository `GITHUB_TOKEN`, and does not call any third-party service.

## Board contents

- **365-day total** public contributions, active days and longest streak.
- **Today**, **last 7 days** and **current streak** counters (the current streak still counts yesterday when today is 0).
- **26-week contribution heatmap** built from the real daily `contributionCalendar` — one square per day, level 0–4; today is outlined in gold; the peak week is labelled.
- **Latest public activity**: the four newest public events from `GET /users/Wat-sons/events/public` (`PushEvent`, `CreateEvent`, `PullRequestEvent`, `IssuesEvent`, `ReleaseEvent`, `WatchEvent`, …), newest first.
- **Recently pushed repositories**: fallback list from the GraphQL `repositories(orderBy: PUSHED_AT)` query if the events request is unavailable.
- Public repository count and the calendar range end date.

## Failure policy

- Missing, malformed or all-zero contribution data → the script **fails loudly**; the workflow does not commit; the previous valid board remains.
- Public events endpoint failure → warning, then the board and README block fall back to **recently pushed repositories** (real data, labelled as such) instead of inventing events.
- Workflow failure leaves the last valid board and README untouched.

## Privacy / honesty

- Only **public** contributions and public events are used; private contributions are never queried or shown.
- GitHub Actions schedules are best-effort: the README says "every 3 hours", meaning the intended cadence; GitHub may delay a scheduled run. The live calendar link is the source of truth if a refresh is late or the image fails.
- The board is generated data, not a third-party badge, stat service, snake animation or screenshot; only the first-party GitHub API is called.

## Local commands

```bash
# normal run (inside the workflow, or locally with a token)
GITHUB_TOKEN=... node tools/build-activity.mjs

# deterministic/offline design work
node tools/build-activity.mjs --input graphql-response.json --events-input events-response.json

# static contract checks and SVG render check
node tools/verify-profile.mjs
node tools/render-check.mjs
```

`--input` is a GraphQL response for the query in `tools/build-activity.mjs`; `--events-input` is a REST public-events array. Both are for local design/regression work only and are never used by the workflow.

## 2026-12-26 refresh

The previous plate (weekly, 1120×210, 365-day aggregate + weekly trace) was replaced by this 1120×360 board. The workflow cron changed from Monday-only to every 3 hours, the README block now changes with actual public activity, and `verify-profile.mjs` checks for the markers, the 3-hour cadence and the generated feed.

First live refresh after the change: workflow run [`51898510121`](https://github.com/Wat-sons/Wat-sons/actions/runs/51898510121) (success) committed [`20776c0`](https://github.com/Wat-sons/Wat-sons/commit/20776c0), updating the board to 356 public contributions / 4 today / 57 last 7 days / 20-day streak and refreshing the README **Recently pushed** feed. No refresh loop was triggered by the bot commit.
