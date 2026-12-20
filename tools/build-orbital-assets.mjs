#!/usr/bin/env node
/**
 * ORBITAL Q — static visual asset generator.
 *
 * Everything in assets/ is generated from this file except assets/activity.svg,
 * which is data-driven by tools/build-activity.mjs. No fonts, images, scripts
 * or remote resources are embedded.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = join(ROOT, "assets");
const PROJECTS = join(ASSETS, "projects");

const C = {
  ink: "#061416",
  deep: "#0A2022",
  plate: "#0B2425",
  jade: "#6DB8AA",
  jadeBright: "#9AD2C4",
  jadeDim: "#426B6B",
  mist: "#A8C6BD",
  muted: "#7F9F97",
  gold: "#CBA35F",
  goldSoft: "#D8B873",
  ivory: "#EEE7D5",
  body: "#C6D7CF",
};

const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, 'SFMono-Regular', Consolas, 'Liberation Mono', monospace";

const n = (value) => {
  const rounded = Math.round(value * 1000) / 1000;
  return String(Object.is(rounded, -0) ? 0 : rounded);
};
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function polar(cx, cy, r, degrees) {
  const rad = (degrees * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

/** SVG circular arc using degrees, y-down coordinate space (positive = clockwise). */
function arc(cx, cy, r, startDeg, endDeg) {
  let sweep = endDeg - startDeg;
  while (sweep < 0) sweep += 360;
  const [x1, y1] = polar(cx, cy, r, startDeg);
  const [x2, y2] = polar(cx, cy, r, endDeg);
  return `M ${n(x1)} ${n(y1)} A ${n(r)} ${n(r)} 0 ${sweep > 180 ? 1 : 0} 1 ${n(x2)} ${n(y2)}`;
}

/** A seal/archive plate: two opposite corners are cut, never rounded. */
function chamfer(x, y, width, height, cut) {
  return `M ${n(x + cut)} ${n(y)} H ${n(x + width)} V ${n(y + height - cut)} L ${n(x + width - cut)} ${n(y + height)} H ${n(x)} V ${n(y + cut)} Z`;
}

function diamond(cx, cy, radius) {
  return `M ${n(cx)} ${n(cy - radius)} L ${n(cx + radius)} ${n(cy)} L ${n(cx)} ${n(cy + radius)} L ${n(cx - radius)} ${n(cy)} Z`;
}

function svg({ width, height, title, desc, defs = "", body, ariaId = "art" }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-labelledby="${ariaId}-title ${ariaId}-desc">
  <title id="${ariaId}-title">${esc(title)}</title>
  <desc id="${ariaId}-desc">${esc(desc)}</desc>
  <defs>
${defs}
  </defs>
${body}
</svg>
`;
}

function text({
  x,
  y,
  value,
  size,
  fill = C.ivory,
  family = SANS,
  weight = 400,
  spacing = 0,
  anchor = "start",
  opacity = 1,
  extra = "",
}) {
  return `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${n(size)}" font-weight="${weight}" letter-spacing="${n(spacing)}" fill="${fill}" text-anchor="${anchor}" opacity="${n(opacity)}"${extra ? ` ${extra}` : ""}>${value}</text>`;
}

function gridDefs(id, minor = 32, major = 160, color = "#284546", opacity = 0.5) {
  return `    <pattern id="${id}" width="${minor}" height="${minor}" patternUnits="userSpaceOnUse">
      <path d="M ${minor} 0 H 0 V ${minor}" fill="none" stroke="${color}" stroke-width="1" stroke-opacity="${opacity}"/>
    </pattern>
    <pattern id="${id}-major" width="${major}" height="${major}" patternUnits="userSpaceOnUse">
      <path d="M ${major} 0 H 0 V ${major}" fill="none" stroke="${color}" stroke-width="1" stroke-opacity="${opacity * 1.35}"/>
    </pattern>`;
}

function gridLayers(width, height, id) {
  return `  <rect width="${width}" height="${height}" fill="url(#${id})"/>
  <rect width="${width}" height="${height}" fill="url(#${id}-major)"/>`;
}

function sealFrame({ x, y, width, height, cut, outer = "#365657", inner = "#2A4849", detail = true }) {
  const outerPath = chamfer(x, y, width, height, cut);
  const inset = 10;
  const innerPath = chamfer(x + inset, y + inset, width - inset * 2, height - inset * 2, Math.max(2, cut - 7));
  const marks = detail
    ? `<path d="M ${n(x + 28)} ${n(y + 49)} V ${n(y + 28)} H ${n(x + 49)} M ${n(x + width - 49)} ${n(y + 28)} H ${n(x + width - 28)} V ${n(y + 49)} M ${n(x + 28)} ${n(y + height - 49)} V ${n(y + height - 28)} H ${n(x + 49)} M ${n(x + width - 49)} ${n(y + height - 28)} H ${n(x + width - 28)} V ${n(y + height - 49)}" fill="none" stroke="${C.gold}" stroke-width="1.8" stroke-opacity=".8"/>`
    : "";
  return `  <path d="${outerPath}" fill="none" stroke="${outer}" stroke-width="1.6"/>
  <path d="${innerPath}" fill="none" stroke="${inner}" stroke-width="1.2"/>
${marks}`;
}

/**
 * The single source of the ORBITAL Q symbol.
 * Local coordinate system: centre (0, 0), nominal outer radius 178.
 */
function orbitalQ(cx, cy, scale, opts = {}) {
  const {
    accent = C.jade,
    bright = C.jadeBright,
    gold = C.gold,
    ivory = C.ivory,
    coreFill = C.deep,
    opacity = 1,
  } = opts;

  const ticks = [];
  for (let i = 0; i < 24; i += 1) {
    const angle = i * 15;
    const card = i % 6 === 0;
    const third = i % 3 === 0;
    const inner = 94;
    const outer = card ? 112 : third ? 104 : 100;
    const [x1, y1] = polar(0, 0, inner, angle);
    const [x2, y2] = polar(0, 0, outer, angle);
    ticks.push(
      `<path d="M ${n(x1)} ${n(y1)} L ${n(x2)} ${n(y2)}" stroke="${card ? gold : "#547C79"}" stroke-width="${card ? 2.4 : 1.4}" stroke-opacity="${card ? 0.95 : 0.7}" stroke-linecap="butt"/>`,
    );
  }

  const orbitAngle = (-24 * Math.PI) / 180;
  const orbitNodes = [0, 180].map((a) => {
    const x0 = 226 * Math.cos((a * Math.PI) / 180);
    const y0 = 84 * Math.sin((a * Math.PI) / 180);
    return [
      x0 * Math.cos(orbitAngle) - y0 * Math.sin(orbitAngle),
      x0 * Math.sin(orbitAngle) + y0 * Math.cos(orbitAngle),
    ];
  });

  const tail =
    'M 72 70 H 124 V 96 H 154 V 123 H 180 V 150 H 206';

  return `  <g transform="translate(${n(cx)} ${n(cy)}) scale(${n(scale)})" opacity="${n(opacity)}">
    <!-- orbital tracks -->
    <circle r="178" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1.5 13" opacity=".72"/>
    <ellipse rx="226" ry="84" transform="rotate(-24)" fill="none" stroke="${accent}" stroke-width="2.2" opacity=".46"/>
    <rect x="-6" y="-6" width="12" height="12" transform="translate(${n(orbitNodes[0][0])} ${n(orbitNodes[0][1])}) rotate(45)" fill="${gold}"/>
    <rect x="-6" y="-6" width="12" height="12" transform="translate(${n(orbitNodes[1][0])} ${n(orbitNodes[1][1])}) rotate(45)" fill="${gold}"/>

    <!-- dial -->
    <g fill="none">${ticks.join("")}</g>
    <circle r="84" fill="none" stroke="#3D6464" stroke-width="2.4"/>

    <!-- Q body: the deliberate gap opens into a pixel-data tail -->
    <path d="${arc(0, 0, 134, 64, 386)}" fill="none" stroke="${bright}" stroke-width="20" stroke-linecap="butt"/>
    <path d="${tail}" fill="none" stroke="${gold}" stroke-width="13" stroke-linejoin="miter" stroke-linecap="square"/>
    <rect x="217" y="144" width="12" height="12" fill="${gold}"/>
    <rect x="236" y="161" width="6" height="6" fill="${accent}"/>

    <!-- quiet centre -->
    <path d="${diamond(0, 0, 39)}" fill="${coreFill}" stroke="${ivory}" stroke-width="2.5"/>
    <rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" fill="${gold}"/>
  </g>`;
}

function write(relativePath, content) {
  const target = join(ROOT, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, "utf8");
  console.log(`wrote ${relativePath} (${Buffer.byteLength(content)} bytes)`);
}

/* -------------------------------------------------------------------------- */
/* 01 — HERO BANNER                                                           */
/* -------------------------------------------------------------------------- */

function buildBanner() {
  const W = 1280;
  const H = 400;
  const plate = chamfer(0.75, 0.75, W - 1.5, H - 1.5, 22);
  const defs = `    <clipPath id="plateClip"><path d="${plate}"/></clipPath>
    <radialGradient id="wash" cx="82%" cy="12%" r="84%">
      <stop offset="0" stop-color="#144246" stop-opacity=".62"/>
      <stop offset=".55" stop-color="#0C292C" stop-opacity=".24"/>
      <stop offset="1" stop-color="${C.ink}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0A1B1D" stop-opacity="0"/>
      <stop offset="1" stop-color="#030C0D" stop-opacity=".40"/>
    </linearGradient>
${gridDefs("bannerGrid", 32, 160, "#365A5B", 0.36)}`;

  const body = `  <path d="${plate}" fill="${C.ink}"/>
  <g clip-path="url(#plateClip)">
    <rect width="${W}" height="${H}" fill="url(#wash)"/>
${gridLayers(W, H, "bannerGrid")}
    <rect width="${W}" height="${H}" fill="url(#fade)"/>

    <!-- hero seal -->
${sealFrame({ x: 48, y: 39, width: 326, height: 322, cut: 26, detail: false })}
    <path d="M 211 39 V 51 M 211 349 V 361 M 48 200 H 60 M 362 200 H 374" fill="none" stroke="${C.gold}" stroke-width="1.8" opacity=".9"/>
${orbitalQ(211, 200, 0.68)}

    <!-- editorial type block -->
${text({ x: 426, y: 66, value: "ORBITAL Q / INDEPENDENT ENGINEERING ARCHIVE", size: 13.5, fill: C.jade, family: MONO, weight: 600, spacing: 1.85 })}
${text({ x: 1224, y: 66, value: "VISUAL FILE 02 / 2026", size: 12, fill: C.muted, family: MONO, weight: 600, spacing: 1.55, anchor: "end" })}
${text({ x: 420, y: 205, value: "QUCHEN", size: 130, fill: C.ivory, family: SANS, weight: 700, spacing: 4.5 })}
    <rect x="424" y="232" width="174" height="2" fill="${C.gold}"/>
${text({ x: 424, y: 277, value: "ENGINEERING IDEAS INTO ORBIT<tspan fill=\"${C.goldSoft}\">.</tspan>", size: 25.5, fill: C.body, family: SANS, weight: 600, spacing: 1.85 })}
    <!-- pixel echo of the Q tail -->
    <g>
      <rect x="1212" y="346" width="9" height="9" fill="${C.jade}"/>
      <rect x="1199" y="346" width="9" height="9" fill="${C.jadeDim}"/>
      <rect x="1186" y="346" width="9" height="9" fill="${C.jade}"/>
      <rect x="1186" y="333" width="9" height="9" fill="${C.gold}"/>
      <rect x="1173" y="333" width="9" height="9" fill="${C.jadeDim}"/>
      <rect x="1160" y="333" width="9" height="9" fill="${C.jade}"/>
    </g>
  </g>
  <path d="${plate}" fill="none" stroke="#35595A" stroke-width="1.5"/>`;

  write(
    "assets/banner.svg",
    svg({
      width: W,
      height: H,
      title: "QUCHEN — ORBITAL Q",
      desc: "A deep-ink editorial banner: a geometric orbital Q inside a seal frame at left; the QUCHEN wordmark and the line 'Engineering ideas into orbit.' at right.",
      defs,
      body,
      ariaId: "banner",
    }),
  );
}

/* -------------------------------------------------------------------------- */
/* 02 — STANDALONE BRAND EMBLEM                                               */
/* -------------------------------------------------------------------------- */

function buildEmblem() {
  const S = 640;
  const plate = chamfer(0.75, 0.75, 638.5, 638.5, 24);
  const defs = `    <clipPath id="emblemClip"><path d="${plate}"/></clipPath>
    <radialGradient id="emblemWash" cx="52%" cy="42%" r="72%">
      <stop offset="0" stop-color="#123A3C" stop-opacity=".68"/>
      <stop offset=".7" stop-color="#0A2224" stop-opacity=".28"/>
      <stop offset="1" stop-color="${C.ink}" stop-opacity="0"/>
    </radialGradient>
${gridDefs("emblemGrid", 32, 160, "#35595A", 0.32)}`;

  const body = `  <path d="${plate}" fill="${C.ink}"/>
  <g clip-path="url(#emblemClip)">
    <rect width="${S}" height="${S}" fill="url(#emblemWash)"/>
${gridLayers(S, S, "emblemGrid")}
${sealFrame({ x: 40, y: 40, width: 560, height: 560, cut: 34, detail: true })}
    <path d="M 320 40 V 55 M 320 585 V 600 M 40 320 H 55 M 585 320 H 600" fill="none" stroke="${C.jade}" stroke-width="1.6" opacity=".75"/>
${orbitalQ(320, 326, 0.9)}
${text({ x: 320, y: 118, value: "ORBITAL Q", size: 26, fill: C.jadeBright, family: MONO, weight: 700, spacing: 6.2, anchor: "middle" })}
${text({ x: 320, y: 575, value: "<tspan fill=\"${C.ivory}\">QUCHEN</tspan> / DIGITAL LABORATORY", size: 13, fill: C.muted, family: MONO, weight: 600, spacing: 2.05, anchor: "middle" })}
  </g>
  <path d="${plate}" fill="none" stroke="#35595A" stroke-width="1.5"/>`;

  write(
    "assets/orbital-q.svg",
    svg({
      width: S,
      height: S,
      title: "ORBITAL Q — QUCHEN brand emblem",
      desc: "The original ORBITAL Q mark: an interrupted jade ring, a stepped gold data tail, an orbital ellipse, dial ticks and a diamond core inside a chamfered seal frame.",
      defs,
      body,
      ariaId: "emblem",
    }),
  );
}

/* -------------------------------------------------------------------------- */
/* 03 — SELECTED PROJECT COVERS                                               */
/* -------------------------------------------------------------------------- */

const COVER_W = 1120;
const COVER_H = 350;

const PALETTES = {
  xcpc: {
    bg: "#071A1C",
    panel: "#0B2729",
    ink: C.ivory,
    body: "#B9CEC5",
    muted: "#7C9B93",
    accent: "#6DB8AA",
    accent2: "#D3AE68",
    rule: "#2C4D4E",
    grid: "#284A4C",
    gridOpacity: 0.42,
    wash: "#103639",
  },
  flightly: {
    bg: "#E9F1ED",
    panel: "#F6F9F5",
    ink: "#142F38",
    body: "#38535B",
    muted: "#4D6669",
    accent: "#A94C3B",
    accent2: "#286F6A",
    rule: "#B8CBC5",
    grid: "#B7CBC5",
    gridOpacity: 0.5,
    wash: "#D7E7E5",
  },
  radar: {
    bg: "#0C1815",
    panel: "#10221D",
    ink: "#F0E6D0",
    body: "#C4C3B1",
    muted: "#8C9B8D",
    accent: "#D1AD65",
    accent2: "#79AA9D",
    rule: "#35483F",
    grid: "#2B3D35",
    gridOpacity: 0.45,
    wash: "#1B2A20",
  },
  lab: {
    bg: "#ECE8DC",
    panel: "#F5F1E6",
    ink: "#17201C",
    body: "#49574F",
    muted: "#58665C",
    accent: "#B43D1E",
    accent2: "#245C57",
    rule: "#CEC8B8",
    grid: "#CFC8B8",
    gridOpacity: 0.55,
    wash: "#E1DDCF",
  },
};
Object.freeze(PALETTES);
for (const palette of Object.values(PALETTES)) Object.freeze(palette);
const XCPC_PALETTE = { ...PALETTES.xcpc };
const FLIGHTLY_PALETTE = { ...PALETTES.flightly };
const RADAR_PALETTE = { ...PALETTES.radar };
const LAB_PALETTE = { ...PALETTES.lab };

function coverShell({ palette, defs = "", art, index, kicker, title, summary, tags, titleSize = 62, ariaId }) {
  const p = palette;
  const plate = chamfer(0.75, 0.75, COVER_W - 1.5, COVER_H - 1.5, 18);
  const allDefs = `    <clipPath id="coverClip"><path d="${plate}"/></clipPath>
    <radialGradient id="coverWash" cx="83%" cy="24%" r="72%">
      <stop offset="0" stop-color="${p.wash}" stop-opacity=".8"/>
      <stop offset=".72" stop-color="${p.bg}" stop-opacity=".2"/>
      <stop offset="1" stop-color="${p.bg}" stop-opacity="0"/>
    </radialGradient>
${gridDefs("coverGrid", 32, 160, p.grid, p.gridOpacity)}
${defs}`;

  const titleMarkup = title
    .map((line, i) => text({ x: 48, y: 128 + i * 66, value: line, size: titleSize, fill: p.ink, weight: 700, spacing: 0.8 }))
    .join("\n");
  const summaryMarkup = summary
    .map((line, i) => text({ x: 48, y: 247 + i * 23, value: line, size: 16.7, fill: p.body, weight: 400, spacing: 0.05 }))
    .join("\n");

  const body = `  <path d="${plate}" fill="${p.bg}"/>
  <g clip-path="url(#coverClip)">
    <rect width="${COVER_W}" height="${COVER_H}" fill="url(#coverWash)"/>
${gridLayers(COVER_W, COVER_H, "coverGrid")}
${art(p)}
  </g>
  <path d="${plate}" fill="none" stroke="${p.rule}" stroke-width="1.3"/>
${text({ x: 48, y: 53, value: `${index} / ${kicker}`, size: 12.5, fill: p.accent, family: MONO, weight: 700, spacing: 1.45 })}
${text({ x: 1072, y: 53, value: "ORBITAL Q / ARCHIVE", size: 11.5, fill: p.muted, family: MONO, weight: 600, spacing: 1.4, anchor: "end" })}
${titleMarkup}
${summaryMarkup}
    <rect x="48" y="306" width="6" height="6" fill="${p.accent}"/>
${text({ x: 64, y: 320, value: tags, size: 12, fill: p.accent, family: MONO, weight: 700, spacing: 1.15 })}`;

  const result = svg({
    width: COVER_W,
    height: COVER_H,
    title: title.join(" "),
    desc: `${kicker} project cover for QUCHEN's ORBITAL Q profile. ${summary.join(" ")}`,
    defs: allDefs,
    body,
    ariaId,
  });
  return result;
}

function xcpcArt(p) {
  const x0 = 650;
  const y0 = 90;
  const cell = 27;
  const gap = 9;
  const cols = 10;
  const rows = 5;
  const stride = cell + gap;
  const pattern = [
    "0110110101",
    "1011010100",
    "0100111011",
    "0011101001",
    "1000110100",
  ];
  const goldNodes = new Set(["4-1", "3-3", "2-5", "1-7", "0-9"]);
  const cells = [];
  const centers = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = x0 + col * stride;
      const y = y0 + row * stride;
      const on = pattern[row][col] === "1";
      const hot = goldNodes.has(`${row}-${col}`);
      if (hot) {
        cells.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${p.accent2}"/>`);
        cells.push(`<path d="M ${x + 6} ${y + cell - 6} V ${y + 6} H ${x + cell - 6}" fill="none" stroke="${p.bg}" stroke-width="2"/>`);
        centers.push([x + cell / 2, y + cell / 2]);
      } else if (on) {
        cells.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${p.accent}" fill-opacity=".78"/>`);
        cells.push(`<rect x="${x + 3}" y="${y + 3}" width="${cell - 6}" height="${cell - 6}" fill="none" stroke="${p.bg}" stroke-opacity=".18" stroke-width="1"/>`);
      } else {
        cells.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="none" stroke="${p.rule}" stroke-width="1.4"/>`);
      }
    }
  }

  // The gold cells form one continuous, stepped ascent through the matrix.
  const path = `M ${centers.map(([x, y]) => `${x} ${y}`).join(" L ")}`;

  return `    <!-- practice matrix: quiet cells, a few active cells, one gold trajectory -->
    <g>
      <path d="${path}" fill="none" stroke="${p.accent2}" stroke-width="2.4" stroke-opacity=".9"/>
${centers.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${p.accent2}"/>`).join("\n")}
${cells.join("\n")}
    </g>
    <path d="M 644 81 H 690 M 644 81 V 114 M 1076 293 H 1030 M 1076 293 V 260" fill="none" stroke="${p.muted}" stroke-width="1.3" opacity=".7"/>
${text({ x: 652, y: 303, value: "PRACTICE TRACE / 01", size: 10.5, fill: p.muted, family: MONO, weight: 600, spacing: 1.5 })}`;
}

function flightlyArt(p) {
  const nodes = {
    TYN: [690, 150],
    SJW: [730, 122],
    WUH: [830, 193],
    FOC: [984, 221],
    XMN: [955, 263],
  };
  const routes = [
    { from: "SJW", to: "XMN", accent: false, shift: [-20, -28] },
    { from: "SJW", to: "FOC", accent: false, shift: [-30, -18] },
    { from: "TYN", to: "FOC", accent: true, shift: [-8, -44] },
    { from: "TYN", to: "XMN", accent: false, shift: [26, 40] },
    { from: "WUH", to: "FOC", accent: false, shift: [20, -32] },
  ];
  const routeMarkup = routes
    .map(({ from, to, accent, shift }) => {
      const [x1, y1] = nodes[from];
      const [x2, y2] = nodes[to];
      const [sx, sy] = shift;
      const d = `M ${x1} ${y1} C ${n(x1 + sx)} ${n(y1 + sy)}, ${n(x2 - 62)} ${n(y2 + sy / 2)}, ${x2} ${y2}`;
      return `<path d="${d}" fill="none" stroke="${accent ? p.accent : p.accent2}" stroke-width="${accent ? 3.4 : 1.7}" stroke-opacity="${accent ? 0.95 : 0.62}" stroke-linecap="round"/>`;
    })
    .join("\n");

  // Label offsets were chosen against sampled route curves and node rims so
  // no airport name sits on top of a line. See docs/design-review.md.
  const labelLayout = {
    TYN: { dx: 12, dy: 8, anchor: "start" },
    SJW: { dx: 12, dy: -10, anchor: "start" },
    WUH: { dx: 12, dy: 20, anchor: "end" },
    FOC: { dx: 12, dy: 8, anchor: "start" },
    XMN: { dx: 12, dy: 8, anchor: "start" },
  };
  const nodeMarkup = Object.entries(nodes)
    .map(([name, [x, y]]) => {
      const primary = name === "TYN" || name === "FOC";
      const { dx, dy, anchor } = labelLayout[name];
      return `<g>
        <circle cx="${x}" cy="${y}" r="${primary ? 8 : 6.5}" fill="${p.bg}" stroke="${primary ? p.accent : p.accent2}" stroke-width="2.4"/>
        <circle cx="${x}" cy="${y}" r="2.4" fill="${primary ? p.accent : p.accent2}"/>
        <text x="${x + dx}" y="${y + dy}" text-anchor="${anchor}" font-family="${MONO}" font-size="12.5" font-weight="700" letter-spacing="1" fill="${p.ink}">${name}</text>
      </g>`;
    })
    .join("\n");

  return `    <!-- real monitored airports, abstract route field -->
    <g opacity=".72">
      <path d="M 648 258 C 748 194, 874 112, 1048 98" fill="none" stroke="${p.accent2}" stroke-width="1.2" stroke-dasharray="2 10" stroke-linecap="round"/>
      <path d="M 650 100 C 780 146, 906 216, 1068 250" fill="none" stroke="${p.accent2}" stroke-width="1" stroke-dasharray="1 12" stroke-linecap="round"/>
    </g>
${routeMarkup}
${nodeMarkup}
    <!-- one fare point catches the light -->
    <rect x="924" y="156" width="8" height="8" transform="rotate(45 928 160)" fill="${p.accent}"/>
${text({ x: 1070, y: 84, value: "FARE FIELD / OBSERVED", size: 10.5, fill: p.muted, family: MONO, weight: 600, spacing: 1.35, anchor: "end" })}
${text({ x: 1070, y: 303, value: "ROUTE MAP / 02", size: 10.5, fill: p.muted, family: MONO, weight: 600, spacing: 1.5, anchor: "end" })}`;
}

function radarArt(p) {
  const cx = 850;
  const cy = 176;
  const radii = [39, 75, 111];
  const rays = [];
  for (let i = 0; i < 24; i += 1) {
    const angle = i * 15;
    const [x1, y1] = polar(cx, cy, 116, angle);
    const [x2, y2] = polar(cx, cy, i % 3 === 0 ? 126 : 121, angle);
    rays.push(`<path d="M ${n(x1)} ${n(y1)} L ${n(x2)} ${n(y2)}" stroke="${i % 6 === 0 ? p.accent : p.accent2}" stroke-width="${i % 6 === 0 ? 2 : 1.2}" opacity=".72"/>`);
  }
  const sweepStart = polar(cx, cy, 111, -72);
  const sweepEnd = polar(cx, cy, 111, -12);
  const sweep = `M ${cx} ${cy} L ${n(sweepStart[0])} ${n(sweepStart[1])} A 111 111 0 0 1 ${n(sweepEnd[0])} ${n(sweepEnd[1])} Z`;

  return `    <!-- threshold radar: 42 / 35 / 30 are the project's real default focus lines -->
    <g>
      <circle cx="${cx}" cy="${cy}" r="${radii[2]}" fill="none" stroke="${p.accent2}" stroke-width="1.2" opacity=".45"/>
      <circle cx="${cx}" cy="${cy}" r="${radii[1]}" fill="none" stroke="${p.accent2}" stroke-width="1.4" opacity=".55"/>
      <circle cx="${cx}" cy="${cy}" r="${radii[0]}" fill="none" stroke="${p.accent}" stroke-width="1.6" opacity=".75"/>
      <path d="${sweep}" fill="${p.accent}" opacity=".08"/>
      <path d="M ${cx} ${cy} L ${n(sweepEnd[0])} ${n(sweepEnd[1])}" stroke="${p.accent}" stroke-width="2" opacity=".9"/>
      <g>${rays.join("")}</g>
      <path d="M ${cx} ${cy - 118} V ${cy + 118} M ${cx - 118} ${cy} H ${cx + 118}" fill="none" stroke="${p.rule}" stroke-width="1" opacity=".75"/>
      <path d="M ${cx} ${cy - 6} L ${cx + 8} ${cy} L ${cx} ${cy + 6} L ${cx - 8} ${cy} Z" fill="${p.accent}"/>
      <!-- tracked price anomalies -->
      <rect x="897" y="139" width="9" height="9" fill="${p.accent}"/>
      <rect x="933" y="202" width="7" height="7" fill="${p.accent2}"/>
      <rect x="822" y="207" width="6" height="6" fill="${p.accent2}"/>
      <circle cx="925" cy="106" r="11" fill="none" stroke="${p.accent}" stroke-width="1.5" opacity=".75"/>
      <rect x="921" y="102" width="8" height="8" fill="${p.accent}"/>
    </g>
${text({ x: cx + 46, y: cy + 16, value: "¥42", size: 12, fill: p.accent, family: MONO, weight: 700 })}
${text({ x: cx + 82, y: cy + 16, value: "¥35", size: 12, fill: p.accent, family: MONO, weight: 700 })}
${text({ x: cx + 118, y: cy + 16, value: "¥30", size: 12, fill: p.accent, family: MONO, weight: 700 })}
${text({ x: 652, y: 305, value: "THRESHOLD / LIVE SCAN", size: 10.5, fill: p.muted, family: MONO, weight: 600, spacing: 1.45 })}
${text({ x: 1072, y: 305, value: "PRICE SIGNAL / 03", size: 10.5, fill: p.muted, family: MONO, weight: 600, spacing: 1.45, anchor: "end" })}`;
}

function labArt(p) {
  // A five-stop launch path: two shipped projects then three in-page experiments.
  const tiles = [
    { cx: 672, cy: 232, label: "01", kind: "project" },
    { cx: 761, cy: 210, label: "02", kind: "project" },
    { cx: 850, cy: 180, label: "03", kind: "lab" },
    { cx: 939, cy: 143, label: "04", kind: "lab" },
    { cx: 1028, cy: 105, label: "05", kind: "lab" },
  ];
  const size = 62;
  const trail = `M 646 260 C 750 262, 850 244, 1052 83`;
  const tileMarkup = tiles
    .map(({ cx, cy, label, kind }) => {
      const x = cx - size / 2;
      const y = cy - size / 2;
      if (kind === "project") {
        return `<g>
        <rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${p.accent}"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="${MONO}" font-size="16" font-weight="700" letter-spacing="1" fill="${p.bg}">${label}</text>
      </g>`;
      }
      return `<g>
        <rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${p.bg}" stroke="${p.accent2}" stroke-width="1.8"/>
        <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="${MONO}" font-size="16" font-weight="700" letter-spacing="1" fill="${p.accent2}">${label}</text>
      </g>`;
    })
    .join("\n");

  return `    <!-- five-node launch path: 02 shipped projects + 03 in-page experiments -->
    <path d="${trail}" fill="none" stroke="${p.accent2}" stroke-width="1.6" opacity=".6" stroke-dasharray="2 8" stroke-linecap="round"/>
${tileMarkup}
    <!-- three orbit markers echo the 03 experiments without another label row -->
    <circle cx="1034" cy="83" r="9" fill="none" stroke="${p.accent}" stroke-width="1.7"/>
    <circle cx="1056" cy="67" r="4.5" fill="${p.accent}"/>
    <rect x="645" y="286" width="6" height="6" fill="${p.accent}"/>
${text({ x: 659, y: 292, value: "02 PROJECTS / SHIPPED", size: 10.5, fill: p.accent, family: MONO, weight: 700, spacing: 1.25 })}
${text({ x: 1072, y: 292, value: "03 EXPERIMENTS / IN-PAGE", size: 10.5, fill: p.accent2, family: MONO, weight: 700, spacing: 1.25, anchor: "end" })}
    <!-- the launch trail intentionally runs beneath the opaque tiles -->`;
}

function buildCovers() {
  write(
    "assets/projects/xcpc-vp-tracker.svg",
    coverShell({
      palette: XCPC_PALETTE,
      index: "PRJ—01",
      kicker: "COMPETITIVE PROGRAMMING",
      title: ["XCPC-VP", "TRACKER"],
      summary: [
        "A local-first practice board for XCPC virtual contests —",
        "built to turn scattered solutions into visible progress.",
      ],
      tags: "JAVASCRIPT / PYTHON / LOCAL-FIRST",
      art: xcpcArt,
      ariaId: "xcpc",
    }),
  );

  write(
    "assets/projects/flightly.svg",
    coverShell({
      palette: FLIGHTLY_PALETTE,
      index: "PRJ—02",
      kicker: "PERSONAL FARE ATLAS",
      title: ["FLIGHTLY", "AERIAL"],
      summary: [
        "A personal flight-fare atlas: tracked routes, price history",
        "and a quiet interface that speaks only from real data.",
      ],
      tags: "TYPESCRIPT / REACT / D3-GEO",
      art: flightlyArt,
      ariaId: "flightly",
    }),
  );

  write(
    "assets/projects/deal-radar.svg",
    coverShell({
      palette: RADAR_PALETTE,
      index: "PRJ—03",
      kicker: "AUTOMATED PRICE WATCH",
      title: ["DEAL", "RADAR"],
      summary: [
        "An automated group-buy price watcher that scores drops",
        "against personal thresholds and keeps the history.",
      ],
      tags: "PYTHON / SQLITE / GITHUB ACTIONS",
      art: radarArt,
      ariaId: "radar",
    }),
  );

  write(
    "assets/projects/quchen-lab.svg",
    coverShell({
      palette: LAB_PALETTE,
      index: "PRJ—04",
      kicker: "EXPERIMENTAL INTERFACE",
      title: ["WAT—SONS", "LAB"],
      summary: [
        "An interactive register of shipped projects and open",
        "experiments — designed as a small digital laboratory.",
      ],
      tags: "TYPESCRIPT / REACT / VITE",
      art: labArt,
      ariaId: "lab",
    }),
  );
}

/* -------------------------------------------------------------------------- */
/* 04 — END OF TRANSMISSION                                                   */
/* -------------------------------------------------------------------------- */

function buildEndMark() {
  const W = 1120;
  const H = 150;
  const plate = chamfer(0.75, 0.75, W - 1.5, H - 1.5, 16);
  const defs = `    <clipPath id="endClip"><path d="${plate}"/></clipPath>
${gridDefs("endGrid", 32, 160, "#304E4F", 0.30)}`;

  const pixels = [
    [944, 72, 8, C.jadeDim],
    [958, 72, 8, C.jade],
    [972, 72, 8, C.jadeDim],
    [986, 72, 8, C.jade],
    [1000, 72, 8, C.gold],
    [1014, 72, 8, C.jadeDim],
    [1028, 72, 8, C.jade],
    [1042, 72, 8, C.gold],
  ];
  const pixelMarkup = pixels
    .map(([x, y, s, color]) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${color}"/>`)
    .join("\n");

  const body = `  <path d="${plate}" fill="${C.ink}"/>
  <g clip-path="url(#endClip)">
${gridLayers(W, H, "endGrid")}
${sealFrame({ x: 28, y: 25, width: 100, height: 100, cut: 12, detail: false })}
${orbitalQ(78, 75, 0.163)}
${text({ x: 155, y: 75, value: "END OF TRANSMISSION", size: 27, fill: C.ivory, family: SANS, weight: 700, spacing: 4.2 })}
${text({ x: 157, y: 105, value: "KEEP EXPLORING. KEEP BUILDING.", size: 13, fill: C.goldSoft, family: MONO, weight: 600, spacing: 2.25 })}
    <path d="M 918 76 H 1110" fill="none" stroke="${C.jadeDim}" stroke-width="1.4"/>
${pixelMarkup}
  </g>
  <path d="${plate}" fill="none" stroke="#35595A" stroke-width="1.3"/>`;

  write(
    "assets/end-of-transmission.svg",
    svg({
      width: W,
      height: H,
      title: "END OF TRANSMISSION — Keep exploring. Keep building.",
      desc: "A slim ink footer plate with a small ORBITAL Q seal, the closing line and a fading pixel signal.",
      defs,
      body,
      ariaId: "end",
    }),
  );
}

mkdirSync(PROJECTS, { recursive: true });
buildBanner();
buildEmblem();
buildCovers();
buildEndMark();
console.log("ORBITAL Q static assets are ready.");
