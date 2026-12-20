#!/usr/bin/env node
/**
 * Local visual sanity check for every SVG in assets/.
 *
 * This is a development tool, not a GitHub Action. It uses the locally
 * installed Playwright package and system Chrome. It does not fetch anything.
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);

function loadPlaywright() {
  try {
    return require("@playwright/test");
  } catch {
    const globalRoot =
      process.platform === "win32" && process.env.APPDATA
        ? join(process.env.APPDATA, "npm", "node_modules")
        : execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
    return require(join(globalRoot, "@playwright/test"));
  }
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

const files = walk(join(ROOT, "assets"))
  .filter((file) => file.endsWith(".svg"))
  .sort();

if (!files.length) throw new Error("No SVG assets found");

const { chromium } = loadPlaywright();
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();
let failures = 0;

for (const file of files) {
  const source = readFileSync(file, "utf8");
  const viewBox = source.match(/\bviewBox="([^"]+)"/)?.[1];
  if (!viewBox) {
    console.error(`FAIL ${file}: no viewBox`);
    failures += 1;
    continue;
  }
  const [, , width, height] = viewBox.split(/\s+/).map(Number);
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<!doctype html><html><head><style>html,body{margin:0;background:#4a4a4a}svg{display:block}</style></head><body>${source}</body></html>`,
    { waitUntil: "load" },
  );
  const report = await page.evaluate(() => {
    const root = document.querySelector("svg");
    const rootRect = root.getBoundingClientRect();
    const width = root.viewBox.baseVal.width;
    const height = root.viewBox.baseVal.height;
    const insideDefs = (node) => {
      for (let el = node; el && el !== root; el = el.parentElement) {
        if (el.tagName.toLowerCase() === "defs") return true;
      }
      return false;
    };
    const overflow = [];
    for (const el of root.querySelectorAll("*")) {
      if (insideDefs(el)) continue;
      const tag = el.tagName.toLowerCase();
      if (["tspan", "title", "desc"].includes(tag)) continue;
      const rect = el.getBoundingClientRect();
      const box = {
        x: rect.left - rootRect.left,
        y: rect.top - rootRect.top,
        width: rect.width,
        height: rect.height,
      };
      if (!box.width && !box.height) continue;
      const dx = Math.max(0, -box.x, box.x + box.width - width);
      const dy = Math.max(0, -box.y, box.y + box.height - height);
      if (dx > 1.5 || dy > 1.5) {
        overflow.push({
          tag,
          text: (el.textContent || "").trim().slice(0, 55),
          x: Math.round(box.x),
          y: Math.round(box.y),
          w: Math.round(box.width),
          h: Math.round(box.height),
          dx: Math.round(dx * 10) / 10,
          dy: Math.round(dy * 10) / 10,
        });
      }
    }
    const texts = [...root.querySelectorAll("text")].map((el) => {
      const rect = el.getBoundingClientRect();
      return {
        text: el.textContent.trim().replace(/\s+/g, " ").slice(0, 70),
        width: Math.round(el.getComputedTextLength() * 10) / 10,
        x: Math.round((rect.left - rootRect.left) * 10) / 10,
        right: Math.round((rect.right - rootRect.left) * 10) / 10,
      };
    });
    return {
      root: { w: rootRect.width, h: rootRect.height, vbw: width, vbh: height },
      overflow,
      widestText: texts.sort((a, b) => b.width - a.width).slice(0, 3),
      textCount: texts.length,
    };
  });
  const relative = file.slice(ROOT.length + 1).replaceAll("\\", "/");
  const rootOk =
    Math.abs(report.root.w - width) < 2 &&
    Math.abs(report.root.h - height) < 2 &&
    report.overflow.length === 0;
  if (!rootOk) failures += 1;
  console.log(
    `${rootOk ? "PASS" : "FAIL"} ${relative} ${width}x${height} · ${report.textCount} text nodes · overflow=${report.overflow.length}`,
  );
  if (process.env.VERBOSE && report.widestText.length) console.dir(report.widestText, { depth: 3 });
  if (!rootOk) {
    console.dir(report, { depth: 5 });
  }
}

await browser.close();
if (failures) {
  console.error(`${failures} SVG render check(s) failed.`);
  process.exit(1);
}
console.log("All SVG assets render inside their viewBoxes.");
