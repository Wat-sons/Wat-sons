#!/usr/bin/env node
/**
 * Build assets/activity.svg from GitHub's public contribution calendar.
 *
 * Usage:
 *   GITHUB_TOKEN=... node tools/build-activity.mjs
 *   node tools/build-activity.mjs --input path/to/graphql-response.json
 *
 * The --input path is for local visual work only; it is not used in Actions.
 * Fails loudly when the response is missing or malformed so a stale plate is
 * never silently replaced with zeros.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "assets", "activity.svg");
const LOGIN = "Wat-sons";
const INPUT_FLAG = process.argv.indexOf("--input");
const inputPath = INPUT_FLAG >= 0 ? process.argv[INPUT_FLAG + 1] : null;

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
const text = ({ x, y, value, size, fill = C.ivory, family = SANS, weight = 400, spacing = 0, anchor = "start" }) =>
  `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${n(size)}" font-weight="${weight}" letter-spacing="${n(spacing)}" fill="${fill}" text-anchor="${anchor}">${esc(value)}</text>`;

function chamfer(x, y, width, height, cut) {
  return `M ${n(x + cut)} ${n(y)} H ${n(x + width)} V ${n(y + height - cut)} L ${n(x + width - cut)} ${n(y + height)} H ${n(x)} V ${n(y + cut)} Z`;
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
    }
  }`;
  const payload = JSON.stringify({ query, variables: { login: LOGIN } });
  const args = [
    "-sS",
    "--fail-with-body",
    "--retry", "3",
    "--retry-all-errors",
    "--http1.1",
    "--max-time", "60",
    "-H", `Authorization: Bearer ${token}`,
    "-H", "User-Agent: orbital-q-profile-refresh",
    "-H", "Content-Type: application/json",
    "--data-binary", payload,
    "https://api.github.com/graphql",
  ];
  const raw = execFileSync(process.platform === "win32" ? "curl.exe" : "curl", args, {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
  return JSON.parse(raw);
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

const days = calendar.weeks.flatMap((week) => week.contributionDays);
const weeks = calendar.weeks.map((week) => week.contributionDays.reduce((sum, day) => sum + day.contributionCount, 0));
if (days.length < 300) throw new Error(`Contribution calendar is unexpectedly short (${days.length} days).`);

const total = Number(calendar.totalContributions);
const activeDays = days.filter((day) => day.contributionCount > 0).length;
let running = 0;
let longest = 0;
for (const day of days) {
  running = day.contributionCount > 0 ? running + 1 : 0;
  longest = Math.max(longest, running);
}
const rangeStart = days[0].date;
const rangeEnd = days[days.length - 1].date;
const generated = new Date().toISOString().slice(0, 10);
if (!total && weeks.every((value) => value === 0)) {
  throw new Error("Contribution calendar is empty; refusing to publish an all-zero plate.");
}

const W = 1120;
const H = 210;
const plate = chamfer(0.75, 0.75, W - 1.5, H - 1.5, 18);
const chart = { left: 548, right: 1070, top: 71, bottom: 164 };
const maxWeek = Math.max(...weeks, 1);
const x = (index) => chart.left + (index / (weeks.length - 1)) * (chart.right - chart.left);
const y = (value) => chart.bottom - (value / maxWeek) * (chart.bottom - chart.top);
const line = weeks.map((value, index) => `${index ? "L" : "M"} ${n(x(index))} ${n(y(value))}`).join(" ");
const area = `${line} L ${n(chart.right)} ${n(chart.bottom)} L ${n(chart.left)} ${n(chart.bottom)} Z`;
const peakIndex = weeks.indexOf(maxWeek);
const peakX = x(peakIndex);
const peakY = y(maxWeek);
const peakAnchor = peakX > chart.right - 70 ? "end" : "start";
const peakTextX = peakX + (peakAnchor === "end" ? -10 : 10);
const gridLines = [0, 0.5, 1].map((ratio) => {
  const yy = chart.bottom - ratio * (chart.bottom - chart.top);
  return `<path d="M ${chart.left} ${n(yy)} H ${chart.right}" stroke="${C.line}" stroke-width="1" stroke-opacity="${ratio === 0 ? 0.85 : 0.45}"/>`;
});

const defs = `    <clipPath id="activityClip"><path d="${plate}"/></clipPath>
    <radialGradient id="activityWash" cx="86%" cy="22%" r="76%">
      <stop offset="0" stop-color="#123A3D" stop-opacity=".53"/>
      <stop offset=".62" stop-color="#0A2224" stop-opacity=".16"/>
      <stop offset="1" stop-color="${C.ink}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="traceFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.jade}" stop-opacity=".18"/>
      <stop offset="1" stop-color="${C.jade}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="activityGrid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 H 0 V 32" fill="none" stroke="#284546" stroke-width="1" stroke-opacity=".36"/>
    </pattern>`;

const body = `  <path d="${plate}" fill="${C.ink}"/>
  <g clip-path="url(#activityClip)">
    <rect width="${W}" height="${H}" fill="url(#activityWash)"/>
    <rect width="${W}" height="${H}" fill="url(#activityGrid)"/>

    <!-- left: the reading, not a third-party badge -->
    ${text({ x: 48, y: 45, value: "PUBLIC ACTIVITY / ROLLING 365 DAYS", size: 12, fill: C.jade, family: MONO, weight: 700, spacing: 1.55 })}
    ${text({ x: 45, y: 126, value: String(total), size: 82, fill: C.ivory, family: SANS, weight: 700, spacing: -1.6 })}
    ${text({ x: 203, y: 90, value: "CONTRIBUTIONS", size: 15, fill: C.ivory, family: MONO, weight: 700, spacing: 1.25 })}
    ${text({ x: 203, y: 116, value: `${activeDays} ACTIVE DAYS`, size: 12, fill: C.body, family: MONO, weight: 600, spacing: 0.85 })}
    ${text({ x: 203, y: 140, value: `${longest}-DAY LONGEST STREAK`, size: 12, fill: C.body, family: MONO, weight: 600, spacing: 0.85 })}
    <rect x="48" y="160" width="6" height="6" fill="${C.gold}"/>
    ${text({ x: 64, y: 167, value: `${repoCount} PUBLIC REPOSITORIES / GENERATED ${generated}`, size: 11.5, fill: C.muted, family: MONO, weight: 600, spacing: 1 })}
    <path d="M 510 40 V 180" fill="none" stroke="${C.line}" stroke-width="1.2"/>

    <!-- right: 53 weekly readings drawn as one quiet signal trace -->
    ${text({ x: 1070, y: 45, value: "WEEKLY TRACE / 53 WEEKS", size: 12, fill: C.muted, family: MONO, weight: 600, spacing: 1.35, anchor: "end" })}
    ${gridLines.join("\n    ")}
    <path d="${area}" fill="url(#traceFill)"/>
    <path d="${line}" fill="none" stroke="${C.jadeBright}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${n(peakX)}" cy="${n(peakY)}" r="9" fill="none" stroke="${C.gold}" stroke-width="1.5" opacity=".65"/>
    <circle cx="${n(peakX)}" cy="${n(peakY)}" r="4.2" fill="${C.gold}"/>
    ${text({ x: peakTextX, y: Math.max(chart.top + 9, peakY - 11), value: `PEAK ${maxWeek}`, size: 10.5, fill: C.gold, family: MONO, weight: 700, spacing: 0.8, anchor: peakAnchor })}
    <circle cx="${n(x(weeks.length - 1))}" cy="${n(y(weeks[weeks.length - 1]))}" r="3.2" fill="${C.ivory}"/>
    ${text({ x: 548, y: 193, value: `${rangeStart} → ${rangeEnd}`, size: 10.5, fill: C.muted, family: MONO, weight: 500, spacing: 0.8 })}
    ${text({ x: 1070, y: 193, value: "PUBLIC CONTRIBUTIONS / GITHUB", size: 10.5, fill: C.muted, family: MONO, weight: 600, spacing: 1.05, anchor: "end" })}
  </g>
  <path d="${plate}" fill="none" stroke="${C.line}" stroke-width="1.5"/>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="activity-title activity-desc">
  <title id="activity-title">QUCHEN — public GitHub activity, last 365 days</title>
  <desc id="activity-desc">${esc(`${total} public contributions across ${activeDays} active days, a longest streak of ${longest} days, and ${repoCount} public non-fork repositories. Weekly contribution trace from ${rangeStart} to ${rangeEnd}. Generated ${generated}.`)}</desc>
  <defs>
${defs}
  </defs>
${body}
</svg>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, svg, "utf8");
console.log(`wrote assets/activity.svg — ${total} contributions, ${activeDays} active days, ${longest}-day longest streak, ${repoCount} public repos`);
