#!/usr/bin/env node
/**
 * Build the live GitHub activity board (`assets/activity.svg`) and the matching
 * `Latest public activity` block in README.md.
 *
 * Usage:
 *   GITHUB_TOKEN=... node tools/build-activity.mjs
 *   node tools/build-activity.mjs --input graphql.json --events-input events.json
 *
 * Data sources (public data only):
 *   - GitHub GraphQL: contribution calendar, public repository count, recently pushed repos
 *   - GitHub REST: /users/Wat-sons/events/public (latest public events)
 *
 * The workflow runs every 3 hours and after pushes. It only commits when the
 * board or the README block actually changed. Fails loudly when the
 * contribution data is missing or malformed so a stale board is never silently
 * replaced with zeros. Events are optional: if the events request fails the
 * board falls back to recently pushed repositories.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets", "activity.svg");
const README = join(ROOT, "README.md");
const LOGIN = "Wat-sons";
const inputFlag = process.argv.indexOf("--input");
const inputPath = inputFlag >= 0 ? process.argv[inputFlag + 1] : null;
const eventsFlag = process.argv.indexOf("--events-input");
const eventsInputPath = eventsFlag >= 0 ? process.argv[eventsFlag + 1] : null;
const ACTIVITY_START = "<!-- ACTIVITY:START -->";
const ACTIVITY_END = "<!-- ACTIVITY:END -->";

const C = {
  ink: "#061416",
  deep: "#0A2022",
  jade: "#6DB8AA",
  jadeBright: "#9AD2C4",
  jadeDim: "#3F6768",
  mist: "#A8C6BD",
  muted: "#7F9F97",
  gold: "#CBA35F",
  ivory: "#EEE7D5",
  body: "#C6D7CF",
  line: "#315455",
  heat: ["#142C2E", "#214547", "#35696A", "#6DB8AA", "#CBA35F"],
};
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";

const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const n = (value) => String(Math.round(value * 100) / 100);
const clip = (value, max) => {
  const chars = [...String(value)];
  return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : chars.join("");
};
const text = ({ x, y, value, size, fill = C.ivory, family = SANS, weight = 400, spacing = 0, anchor = "start" }) =>
  `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${n(size)}" font-weight="${weight}" letter-spacing="${n(spacing)}" fill="${fill}" text-anchor="${anchor}">${esc(value)}</text>`;

function chamfer(x, y, width, height, cut) {
  return `M ${n(x + cut)} ${n(y)} H ${n(x + width)} V ${n(y + height - cut)} L ${n(x + width - cut)} ${n(y + height)} H ${n(x)} V ${n(y + cut)} Z`;
}

function curlJson(url, { token, method = "GET", body } = {}) {
  const args = [
    "-sS", "--fail-with-body", "--retry", "3", "--retry-all-errors", "--http1.1", "--max-time", "60",
    "-H", "User-Agent: orbital-q-profile-refresh",
    "-H", "Accept: application/vnd.github+json",
  ];
  if (token) args.push("-H", `Authorization: Bearer ${token}`);
  if (body) {
    args.push("-H", "Content-Type: application/json", "--data-binary", JSON.stringify(body));
  }
  if (method !== "GET") args.push("-X", method);
  args.push(url);
  const raw = execFileSync(process.platform === "win32" ? "curl.exe" : "curl", args, {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  return JSON.parse(raw);
}

function queryGitHub() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error("GITHUB_TOKEN is missing. Run inside the workflow or pass --input for offline design work.");
  }
  const query = `query OrbitalQActivity($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays { date contributionCount }
          }
        }
      }
      repositories(first: 1, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
        totalCount
      }
      recentRepos: repositories(first: 5, orderBy: {field: PUSHED_AT, direction: DESC}, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
        nodes { name pushedAt primaryLanguage { name } stargazerCount }
      }
    }
  }`;
  return curlJson("https://api.github.com/graphql", { token, method: "POST", body: { query, variables: { login: LOGIN } } });
}

function queryEvents() {
  const token = process.env.GITHUB_TOKEN || "";
  return curlJson(`https://api.github.com/users/${LOGIN}/events/public?per_page=50`, { token });
}

const response = inputPath ? JSON.parse(readFileSync(inputPath, "utf8")) : queryGitHub();
if (response.errors?.length) throw new Error(`GitHub GraphQL error: ${response.errors.map((e) => e.message).join("; ")}`);
const user = response.data?.user;
const calendar = user?.contributionsCollection?.contributionCalendar;
const repoCount = user?.repositories?.totalCount;
if (!calendar || !Array.isArray(calendar.weeks) || !Array.isArray(calendar.weeks[0]?.contributionDays)) {
  throw new Error("GitHub response does not contain a contribution calendar.");
}
if (!Number.isFinite(Number(calendar.totalContributions)) || !Number.isFinite(Number(repoCount))) {
  throw new Error("GitHub response has no numeric contribution or repository totals.");
}

let events = [];
try {
  const rawEvents = eventsInputPath ? JSON.parse(readFileSync(eventsInputPath, "utf8")) : queryEvents();
  if (Array.isArray(rawEvents)) {
    events = rawEvents
      .filter((event) => event && event.created_at && event.repo?.name && event.type)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .map((event) => ({
        type: event.type,
        repo: event.repo.name,
        date: String(event.created_at).slice(0, 10),
        action: describeEvent(event),
      }));
  }
} catch (error) {
  console.warn(`  ! public events unavailable (${String(error.message ?? error).slice(0, 120)}); falling back to recently pushed repositories`);
}

function describeEvent(event) {
  const p = event.payload ?? {};
  switch (event.type) {
    case "PushEvent": {
      const branch = String(p.ref ?? "").replace("refs/heads/", "");
      return branch ? `pushed to ${branch}` : "pushed";
    }
    case "CreateEvent":
      return `created ${p.ref_type ?? "ref"}${p.ref ? ` ${p.ref}` : ""}`;
    case "DeleteEvent":
      return `deleted ${p.ref_type ?? "ref"}`;
    case "PullRequestEvent":
      return `${p.action ?? "updated"} PR${p.number ? ` #${p.number}` : ""}`;
    case "IssuesEvent":
      return `${p.action ?? "updated"} issue${p.issue?.number ? ` #${p.issue.number}` : ""}`;
    case "IssueCommentEvent":
      return `commented on ${p.issue?.number ? `#${p.issue.number}` : "an issue"}`;
    case "ReleaseEvent":
      return `published ${p.release?.tag_name ?? "a release"}`;
    case "WatchEvent":
      return "starred";
    case "ForkEvent":
      return "forked";
    case "PublicEvent":
      return "made public";
    default:
      return String(event.type ?? "updated").replace(/Event$/, "").toLowerCase();
  }
}

const days = calendar.weeks.flatMap((week) => week.contributionDays);
if (days.length < 300) throw new Error(`Contribution calendar is unexpectedly short (${days.length} days).`);

const total = Number(calendar.totalContributions);
const activeDays = days.filter((day) => day.contributionCount > 0).length;
let running = 0;
let longest = 0;
for (const day of days) {
  running = day.contributionCount > 0 ? running + 1 : 0;
  longest = Math.max(longest, running);
}
let currentStreak = 0;
for (let i = days.length - 1; i >= 0; i -= 1) {
  if (days[i].contributionCount > 0) currentStreak += 1;
  else if (i !== days.length - 1) break;
}
const today = days[days.length - 1];
const todayCount = Number(today.contributionCount) || 0;
const last7 = days.slice(-7).reduce((sum, day) => sum + day.contributionCount, 0);
const lastActive = [...days].reverse().find((day) => day.contributionCount > 0)?.date ?? "—";
const rangeStart = days[0].date;
const rangeEnd = days[days.length - 1].date;
if (!total && days.every((day) => day.contributionCount === 0)) {
  throw new Error("Contribution calendar is empty; refusing to publish an all-zero board.");
}

const recentRepos = (user?.recentRepos?.nodes ?? [])
  .filter((repo) => repo?.name && repo?.pushedAt)
  .slice(0, 5);
// One row per repository keeps the feed readable when several consecutive
// pushes hit the same repo; each row is that repo's newest public event.
const seenEventRepos = new Set();
const eventItems = events.filter((event) => {
  if (seenEventRepos.has(event.repo)) return false;
  seenEventRepos.add(event.repo);
  return true;
}).slice(0, 4);

const W = 1120;
const H = 360;
const plate = chamfer(0.75, 0.75, W - 1.5, H - 1.5, 18);
const chart = { left: 500, top: 84, cell: 15, gap: 4 };
const heatmapWeeks = calendar.weeks.slice(-26);
const cols = heatmapWeeks.length;
const heatmapRight = chart.left + cols * (chart.cell + chart.gap) - chart.gap;
const levelFor = (count) => {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 7) return 3;
  return 4;
};
const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const monthLabels = [];
let lastMonth = -1;
heatmapWeeks.forEach((week, index) => {
  const first = week.contributionDays.find((day) => day?.date);
  if (!first) return;
  const month = Number(first.date.slice(5, 7)) - 1;
  if (month !== lastMonth && (index === 0 || index >= 2)) {
    monthLabels.push({ x: chart.left + index * (chart.cell + chart.gap), label: monthNames[month] ?? "" });
    lastMonth = month;
  }
});
const cells = [];
let todayCell = null;
heatmapWeeks.forEach((week, weekIndex) => {
  for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
    const day = week.contributionDays[dayIndex];
    if (!day) continue;
    const x = chart.left + weekIndex * (chart.cell + chart.gap);
    const y = chart.top + dayIndex * (chart.cell + chart.gap);
    const level = levelFor(day.contributionCount);
    cells.push(
      `<rect x="${n(x)}" y="${n(y)}" width="${chart.cell}" height="${chart.cell}" rx="2.5" fill="${C.heat[level]}">` +
        `<title>${esc(`${day.date} · ${day.contributionCount} public contribution${day.contributionCount === 1 ? "" : "s"}`)}</title></rect>`,
    );
    if (day.date === today.date) todayCell = { x, y };
  }
});
if (todayCell) {
  cells.push(
    `<rect x="${n(todayCell.x - 2)}" y="${n(todayCell.y - 2)}" width="${chart.cell + 4}" height="${chart.cell + 4}" rx="4" fill="none" stroke="${C.gold}" stroke-width="1.5"/>`,
  );
}

const peakWeek = Math.max(...heatmapWeeks.map((week) => week.contributionDays.reduce((sum, day) => sum + day.contributionCount, 0)), 0);
const peakWeekIndex = heatmapWeeks.findIndex((week) => week.contributionDays.reduce((sum, day) => sum + day.contributionCount, 0) === peakWeek);
const peakLabel = `PEAK WEEK ${peakWeek}`;
const peakX = chart.left + peakWeekIndex * (chart.cell + chart.gap);
const peakAnchor = peakX > heatmapRight - 120 ? "end" : "start";
const peakTextX = peakX + (peakAnchor === "end" ? -4 : 4);

const eventRowTop = 274;
const rowGap = 21;
const eventRows = (eventItems.length ? eventItems : recentRepos.map((repo) => ({
  repo: `${LOGIN}/${repo.name}`,
  date: String(repo.pushedAt).slice(0, 10),
  action: "pushed recently",
}))).slice(0, 4);
const fallbackToRepos = eventItems.length === 0;

const defs = `    <clipPath id="activityClip"><path d="${plate}"/></clipPath>
    <radialGradient id="activityWash" cx="86%" cy="22%" r="76%">
      <stop offset="0" stop-color="#123A3D" stop-opacity=".53"/>
      <stop offset=".62" stop-color="#0A2224" stop-opacity=".16"/>
      <stop offset="1" stop-color="${C.ink}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="activityGrid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 H 0 V 32" fill="none" stroke="#284546" stroke-width="1" stroke-opacity=".30"/>
    </pattern>`;

const body = `  <path d="${plate}" fill="${C.ink}"/>
  <g clip-path="url(#activityClip)">
    <rect width="${W}" height="${H}" fill="url(#activityWash)"/>
    <rect width="${W}" height="${H}" fill="url(#activityGrid)"/>

    <!-- left: current readings -->
    ${text({ x: 48, y: 44, value: "PUBLIC ACTIVITY / LIVE SIGNAL", size: 12, fill: C.jade, family: MONO, weight: 700, spacing: 1.45 })}
    ${text({ x: 432, y: 44, value: "AUTO / 3H", size: 10.5, fill: C.muted, family: MONO, weight: 600, spacing: 1.1, anchor: "end" })}
    ${text({ x: 45, y: 130, value: String(total), size: total >= 1000 ? 72 : 82, fill: C.ivory, family: SANS, weight: 700, spacing: -1.6 })}
    ${text({ x: total >= 1000 ? 278 : 203, y: 94, value: "CONTRIBUTIONS / 365 DAYS", size: 13.5, fill: C.ivory, family: MONO, weight: 700, spacing: 1.1 })}
    ${text({ x: total >= 1000 ? 278 : 203, y: 118, value: `${activeDays} ACTIVE DAYS`, size: 12, fill: C.body, family: MONO, weight: 600, spacing: 0.85 })}
    ${text({ x: total >= 1000 ? 278 : 203, y: 140, value: `${longest}-DAY LONGEST STREAK`, size: 12, fill: C.body, family: MONO, weight: 600, spacing: 0.85 })}
    <path d="M 48 166 H 432" fill="none" stroke="${C.line}" stroke-width="1"/>

    <!-- three live counters -->
    ${text({ x: 48, y: 192, value: String(todayCount), size: 36, fill: C.ivory, family: SANS, weight: 700, spacing: -0.8 })}
    ${text({ x: 48, y: 212, value: "TODAY", size: 10.5, fill: C.jade, family: MONO, weight: 700, spacing: 1.2 })}
    ${text({ x: 170, y: 192, value: String(last7), size: 36, fill: C.ivory, family: SANS, weight: 700, spacing: -0.8 })}
    ${text({ x: 170, y: 212, value: "LAST 7 DAYS", size: 10.5, fill: C.jade, family: MONO, weight: 700, spacing: 1.2 })}
    ${text({ x: 292, y: 192, value: String(currentStreak), size: 36, fill: C.ivory, family: SANS, weight: 700, spacing: -0.8 })}
    ${text({ x: 292, y: 212, value: "CURRENT STREAK", size: 10.5, fill: C.jade, family: MONO, weight: 700, spacing: 1.2 })}

    <path d="M 48 234 H 432" fill="none" stroke="${C.line}" stroke-width="1"/>
    <rect x="48" y="253" width="6" height="6" fill="${C.gold}"/>
    ${text({ x: 64, y: 260, value: `${repoCount} PUBLIC REPOSITORIES`, size: 11.5, fill: C.body, family: MONO, weight: 600, spacing: 0.9 })}
    ${text({ x: 48, y: 287, value: `LAST ACTIVE ${lastActive}`, size: 11, fill: C.muted, family: MONO, weight: 600, spacing: 0.9 })}
    ${text({ x: 48, y: 309, value: `DATA THROUGH ${rangeEnd}`, size: 11, fill: C.muted, family: MONO, weight: 600, spacing: 0.9 })}
    ${text({ x: 48, y: 332, value: "PUBLIC CONTRIBUTIONS ONLY", size: 10.5, fill: C.muted, family: MONO, weight: 600, spacing: 0.9 })}

    <path d="M 462 34 V 326" fill="none" stroke="${C.line}" stroke-width="1.2"/>

    <!-- right: real 26-week contribution heatmap -->
    ${text({ x: 500, y: 44, value: `CONTRIBUTION HEATMAP / ${cols} WEEKS`, size: 12, fill: C.jade, family: MONO, weight: 700, spacing: 1.3 })}
    ${monthLabels.map((m) => text({ x: m.x, y: 68, value: m.label, size: 10, fill: C.muted, family: MONO, weight: 600, spacing: 1 })).join("\n    ")}
    ${cells.join("\n    ")}
    ${text({ x: 500, y: 225, value: `PEAK WEEK ${peakWeek}`, size: 10, fill: C.gold, family: MONO, weight: 700, spacing: 0.8, anchor: peakAnchor })}
    ${text({ x: 981, y: 225, value: "LESS", size: 9.5, fill: C.muted, family: MONO, weight: 600, spacing: 0.8, anchor: "end" })}
    ${C.heat.map((fill, index) => `<rect x="${n(989 + index * 10)}" y="216" width="8" height="8" rx="1.5" fill="${fill}"/>`).join("")}
    ${text({ x: 1070, y: 225, value: "MORE", size: 9.5, fill: C.muted, family: MONO, weight: 600, spacing: 0.8, anchor: "end" })}
    <path d="M 500 238 H 1070" fill="none" stroke="${C.line}" stroke-width="1"/>

    <!-- latest public events (or recently pushed repos if the events API is unavailable) -->
    ${text({ x: 500, y: 256, value: fallbackToRepos ? "RECENTLY PUSHED / REPOSITORIES" : "LATEST PUBLIC ACTIVITY", size: 11.5, fill: C.jade, family: MONO, weight: 700, spacing: 1.2 })}
    ${text({ x: 1070, y: 256, value: fallbackToRepos ? "EVENTS UNAVAILABLE" : "NEWEST FIRST", size: 9.5, fill: C.muted, family: MONO, weight: 600, spacing: 1, anchor: "end" })}
    ${eventRows.map((item, index) => {
      const rowY = eventRowTop + index * rowGap;
      const shortRepo = clip(item.repo.replace(new RegExp(`^${LOGIN}/`), ""), 20);
      return [
        `<circle cx="503" cy="${rowY - 4}" r="2.2" fill="${index === 0 ? C.gold : C.jade}"/>`,
        text({ x: 514, y: rowY, value: shortRepo, size: 11.5, fill: C.ivory, family: MONO, weight: 600, spacing: 0.1 }),
        text({ x: 666, y: rowY, value: clip(item.action, 34), size: 11.5, fill: C.body, family: SANS, weight: 400 }),
        text({ x: 1070, y: rowY, value: item.date, size: 10.5, fill: C.muted, family: MONO, weight: 500, spacing: 0.6, anchor: "end" }),
      ].join("\n    ");
    }).join("\n    ")}
  </g>
  <path d="${plate}" fill="none" stroke="${C.line}" stroke-width="1.5"/>`;

const desc = `${total} public contributions across ${activeDays} active days, a longest streak of ${longest} days, ${currentStreak}-day current streak, ${last7} in the last 7 days, ${todayCount} today, ${repoCount} public non-fork repositories. Board through ${rangeEnd}; generated from public GitHub data on ${today.date}. Latest activity: ${eventRows.map((item) => `${item.repo} ${item.action} (${item.date})`).join("; ")}`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="activity-title activity-desc">
  <title id="activity-title">QUCHEN — live public GitHub activity board, ${rangeStart} to ${rangeEnd}</title>
  <desc id="activity-desc">${esc(desc)}</desc>
  <defs>
${defs}
  </defs>
${body}
</svg>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, svg, "utf8");

/* ---------- README dynamic block ---------- */
const readme = readFileSync(README, "utf8");
const start = readme.indexOf(ACTIVITY_START);
const end = readme.indexOf(ACTIVITY_END, start);
if (start < 0 || end < 0) {
  throw new Error(`README.md must contain ${ACTIVITY_START} ... ${ACTIVITY_END} markers for the live activity block.`);
}
const eventBullets = eventItems.slice(0, 3).map((item) => {
  const repoUrl = `https://github.com/${item.repo}`;
  return `- ${item.date} · [${item.repo}](${repoUrl}) — ${item.action}`;
});
const repoBullets = recentRepos.slice(0, 3).map((repo) => {
  const repoUrl = `https://github.com/${LOGIN}/${repo.name}`;
  return `- ${String(repo.pushedAt).slice(0, 10)} · [${repo.name}](${repoUrl})${repo.primaryLanguage?.name ? ` — ${repo.primaryLanguage.name}` : ""}`;
});
const block = [
  ACTIVITY_START,
  "**Latest public activity** — public GitHub events, newest first",
  "",
  ...(eventBullets.length ? eventBullets : ["_No public events in the latest refresh._"]),
  "",
  "**Recently pushed**",
  ...repoBullets,
  ACTIVITY_END,
].join("\n");
const nextReadme = `${readme.slice(0, start)}${block}${readme.slice(end + ACTIVITY_END.length)}`;
if (nextReadme !== readme) writeFileSync(README, nextReadme, "utf8");

console.log(`wrote assets/activity.svg — ${total} contributions, ${todayCount} today, ${last7} last 7d, ${currentStreak}-day current streak, ${repoCount} public repos`);
console.log(`updated README activity block — ${eventItems.length ? `${eventItems.length} latest events` : "recent repos fallback"}`);
