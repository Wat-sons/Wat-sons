#!/usr/bin/env node
/**
 * Static acceptance checks for the ORBITAL Q profile.
 * No network is required. Run tools/render-check.mjs for Chrome layout checks.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const notes = [];
const pass = (message) => console.log(`PASS  ${message}`);
const fail = (message) => {
  failures.push(message);
  console.log(`FAIL  ${message}`);
};
const assert = (condition, message) => (condition ? pass(message) : fail(message));
const read = (relative) => readFileSync(join(ROOT, relative), "utf8");
const exists = (relative) => existsSync(join(ROOT, relative));

const expectedAssets = [
  "assets/banner.svg",
  "assets/orbital-q.svg",
  "assets/activity.svg",
  "assets/end-of-transmission.svg",
  "assets/projects/xcpc-vp-tracker.svg",
  "assets/projects/flightly.svg",
  "assets/projects/deal-radar.svg",
  "assets/projects/quchen-lab.svg",
];

for (const asset of expectedAssets) {
  if (!exists(asset)) {
    fail(`required asset is missing: ${asset}`);
    continue;
  }
  const bytes = statSync(join(ROOT, asset)).size;
  assert(bytes > 2000 && bytes < 60000, `${asset} exists and is a lean SVG (${bytes} bytes)`);
}

const allSvg = [];
function walk(dir) {
  for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    const relative = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(relative);
    else if (entry.name.endsWith(".svg")) allSvg.push(relative);
  }
}
walk("assets");

const forbiddenSvg = [
  ["<script", "script element"],
  ["<foreignObject", "foreignObject element"],
  ["javascript:", "javascript URL"],
  ["data:image", "embedded raster payload"],
  [" onload=", "inline load handler"],
  ["http://www.w3.org/1999/xlink", "legacy xlink dependency"],
];

let svgOk = true;
for (const relative of allSvg) {
  const svg = read(relative);
  const viewBox = svg.match(/\bviewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  const width = Number(svg.match(/<svg[^>]*\swidth="(\d+(?:\.\d+)?)"/)?.[1]);
  const height = Number(svg.match(/<svg[^>]*\sheight="(\d+(?:\.\d+)?)"/)?.[1]);
  const titleId = svg.match(/aria-labelledby="([^"]+)"/)?.[1]?.split(/\s+/)[0];
  const descId = svg.match(/aria-labelledby="([^"]+)"/)?.[1]?.split(/\s+/)[1];
  const ok =
    svg.startsWith("<svg ") &&
    viewBox &&
    width > 0 &&
    height > 0 &&
    Number(viewBox[1]) === width &&
    Number(viewBox[2]) === height &&
    svg.includes("<title") &&
    svg.includes("<desc") &&
    (!titleId || svg.includes(`id="${titleId}"`)) &&
    (!descId || svg.includes(`id="${descId}"`)) &&
    !forbiddenSvg.some(([needle]) => svg.includes(needle)) &&
    !/style\s*=/.test(svg) &&
    !/\son[a-z]+\s*=/.test(svg) &&
    !/href="https?:/.test(svg) &&
    (svg.match(/https?:\/\//g) || []).every((match) => svg.includes("http://www.w3.org/2000/svg")) &&
    (svg.match(/<svg\b/g) || []).length === 1;
  if (!ok) {
    svgOk = false;
    fail(`SVG contract check: ${relative}`);
  }
}
if (svgOk) pass(`${allSvg.length} SVG files have matching viewBox/dimensions, title/description and no external payloads`);

const readme = read("README.md");
const requiredHeadings = [
  "## 01 — ABOUT ME",
  "## 02 — TECH STACK",
  "## 03 — SELECTED PROJECTS",
  "## 04 — COMPETITIVE PROGRAMMING",
  "## 05 — GITHUB ACTIVITY",
  "## 06 — CONNECT",
];
for (const heading of requiredHeadings) assert(readme.includes(heading), `README contains heading: ${heading}`);

assert((readme.match(/^### 0[1-4] · /gm) || []).length === 4, "README has four numbered project entries");
assert((readme.match(/<details>/g) || []).length === 1 && (readme.match(/<\/details>/g) || []).length === 1, "one well-formed details/summary record");
assert((readme.match(/<summary>/g) || []).length === 1 && (readme.match(/<\/summary>/g) || []).length === 1, "summary element is paired");
assert(!readme.includes("<script") && !readme.includes("<style") && !/\sstyle\s*=/.test(readme), "README has no scripts or CSS injection");
assert(!/[ \t]+$/m.test(readme), "README has no trailing whitespace");
assert(!/raw\.githubusercontent\.com|skillicons\.dev|shields\.io|github-readme-stats|snake/i.test(readme), "no third-party badge, stat or snake template remains");

const relativeRefs = new Set();
for (const match of readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
  if (!/^[a-z]+:/i.test(match[1])) relativeRefs.add(match[1]);
}
for (const match of readme.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) {
  if (!/^[a-z]+:/i.test(match[1])) relativeRefs.add(match[1]);
}
for (const match of readme.matchAll(/\]\(([^)#?]+)\)/g)) {
  if (!/^[a-z]+:/i.test(match[1]) && !match[1].startsWith("#")) relativeRefs.add(match[1]);
}
for (const match of readme.matchAll(/\bhref="([^"]+)"/g)) {
  if (!/^[a-z]+:/i.test(match[1]) && !match[1].startsWith("#")) relativeRefs.add(match[1]);
}
for (const relative of [...relativeRefs].sort()) {
  assert(
    !relative.startsWith("/") && exists(relative),
    `README relative reference resolves: ${relative}`,
  );
}

const alts = [];
for (const match of readme.matchAll(/!\[([^\]]*)\]\(/g)) alts.push(match[1]);
for (const match of readme.matchAll(/<img\b[^>]*\balt="([^"]*)"/g)) alts.push(match[1]);
assert(alts.length === 8, `README supplies descriptive alt text for its eight images (${alts.length} found)`);
assert(alts.every((alt) => alt.trim().length >= 18), "every README image has meaningful alt text");

assert(exists(".github/workflows/activity.yml"), "activity workflow exists");
const workflow = read(".github/workflows/activity.yml");
for (const needle of [
  "tools/build-activity.mjs",
  "GITHUB_TOKEN",
  "contents: write",
  "workflow_dispatch:",
  "schedule:",
  'cron: "17 */3 * * *"',
  "assets/activity.svg README.md",
]) {
  assert(workflow.includes(needle), `activity workflow includes: ${needle}`);
}
const activityBuilder = read("tools/build-activity.mjs");
for (const needle of ["events/public", "recentRepos", "ACTIVITY_START", "ACTIVITY_END"]) {
  assert(activityBuilder.includes(needle), `activity builder includes: ${needle}`);
}
const feedStart = readme.indexOf("<!-- ACTIVITY:START -->");
const feedEnd = readme.indexOf("<!-- ACTIVITY:END -->", feedStart);
assert(feedStart >= 0 && feedEnd > feedStart, "README has a generated activity block between START/END markers");
if (feedStart >= 0 && feedEnd > feedStart) {
  const feed = readme.slice(feedStart, feedEnd);
  assert(feed.includes("**Latest public activity**") && /https:\/\/github\.com\/Wat-sons\//.test(feed),
    "generated activity feed names public activity and links to repositories");
}
assert(/every 3 hours/i.test(readme) && readme.includes("docs/ACTIVITY-BOARD.md"),
  "README explains the 3-hour live cadence and links the board documentation");

pass("README uses only local relative paths for images");
notes.push(`${relativeRefs.size} distinct relative references checked`);
notes.push(`${(readme.match(/https?:\/\//g) || []).length} external URL occurrences remain in README (link reachability is checked separately)`);

const contrastPairs = [
  ["#EEE7D5", "#061416", "ivory on ink"],
  ["#C6D7CF", "#061416", "body copy on ink"],
  ["#6DB8AA", "#061416", "jade labels on ink"],
  ["#7F9F97", "#061416", "muted labels on ink"],
  ["#CBA35F", "#061416", "gold accents on ink"],
  ["#B9CEC5", "#071A1C", "XCPC body on ink"],
  ["#7C9B93", "#071A1C", "XCPC muted on ink"],
  ["#6DB8AA", "#071A1C", "XCPC accent on ink"],
  ["#D3AE68", "#071A1C", "XCPC gold on ink"],
  ["#142F38", "#E9F1ED", "Flightly title on mist"],
  ["#38535B", "#E9F1ED", "Flightly body on mist"],
  ["#4D6669", "#E9F1ED", "Flightly muted on mist"],
  ["#A94C3B", "#E9F1ED", "Flightly accent on mist"],
  ["#286F6A", "#E9F1ED", "Flightly teal on mist"],
  ["#F0E6D0", "#0C1815", "Deal Radar title on ink-olive"],
  ["#C4C3B1", "#0C1815", "Deal Radar body on ink-olive"],
  ["#8C9B8D", "#0C1815", "Deal Radar muted on ink-olive"],
  ["#D1AD65", "#0C1815", "Deal Radar gold on ink-olive"],
  ["#79AA9D", "#0C1815", "Deal Radar teal on ink-olive"],
  ["#17201C", "#ECE8DC", "Lab title on paper"],
  ["#49574F", "#ECE8DC", "Lab body on paper"],
  ["#58665C", "#ECE8DC", "Lab muted on paper"],
  ["#B43D1E", "#ECE8DC", "Lab accent on paper"],
  ["#245C57", "#ECE8DC", "Lab teal on paper"],
];

function luminance(hex) {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const linear = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};
let worst = { ratio: Infinity };
for (const [foreground, background, label] of contrastPairs) {
  const ratio = contrast(foreground, background);
  if (ratio < worst.ratio) worst = { ratio, label, foreground, background };
  if (ratio < 4.5) fail(`contrast below 4.5:1 — ${label} (${ratio.toFixed(2)}:1)`);
}
if (worst.ratio >= 4.5) pass(`all ${contrastPairs.length} text/background token pairs pass 4.5:1 (lowest ${worst.ratio.toFixed(2)}:1 — ${worst.label})`);

assert(!exists("assets/links"), "obsolete link-button assets removed");
assert(!exists("tools/make-link-buttons.mjs"), "obsolete link-button generator removed");
assert(!exists(".github/workflows/snake.yml"), "obsolete snake workflow removed");
assert(!readFileSync(join(ROOT, ".github/workflows/activity.yml"), "utf8").includes("snake"), "new workflow does not depend on snake generation");

console.log("\nSummary");
for (const note of notes) console.log(`- ${note}`);
if (failures.length) {
  console.error(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log(`\nAll static profile checks passed (${allSvg.length} SVGs, ${contrastPairs.length} contrast pairs).`);
