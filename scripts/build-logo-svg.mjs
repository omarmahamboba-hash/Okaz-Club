// Builds the club's SVG logo set from the original transparent PNG.
//
//   node scripts/build-logo-svg.mjs
//
// Outputs (public/brand):
//   okaz-wordmark.svg  – the Arabic name, set in the logo's own typeface (Noto/Droid Kufi Arabic Black)
//                        as exact glyph outlines, fitted to the original box; fill = currentColor
//   okaz-map.svg       – the Mauritania silhouette, fully vector, fill = currentColor
//   okaz-logo.svg      – full logo: vector silhouette + vector name + the original
//                        photographic artwork clipped inside the silhouette
//   okaz-mark.svg      – same as okaz-logo without the name (for small spaces)
//   okaz-badge.svg     – the round badge (brown frame, ring, cream disc) around okaz-logo
import sharp from "sharp";
import potrace from "potrace";
import * as fontkit from "fontkit";
import { writeFile, mkdir } from "node:fs/promises";

const SRC = "reference/نادي عكاظ الثقافي.png";
const OUT = "public/brand";
const SCALE = 4; // trace on an upscaled alpha mask for smoother, more faithful curves
const SPLIT_Y = 760; // gap between the silhouette (y 59–741) and the name (y 779–874)

const PALETTE = {
  ink: "#020202", // exact colour of the name in the original
};

await mkdir(OUT, { recursive: true });
const meta = await sharp(SRC).metadata();
const W = meta.width, H = meta.height;

/** Alpha mask of a horizontal band, as a black-on-white PNG upscaled SCALE times. */
async function maskPng(y0, y1) {
  const alpha = await sharp(SRC).extractChannel(3).raw().toBuffer();
  const buf = Buffer.alloc(W * H, 255);
  for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) buf[y * W + x] = 255 - alpha[y * W + x];
  return sharp(buf, { raw: { width: W, height: H, channels: 1 } })
    .resize(W * SCALE, H * SCALE, { kernel: "lanczos3" })
    .png()
    .toBuffer();
}

function trace(png) {
  return new Promise((res, rej) =>
    potrace.trace(png, { threshold: 128, turdSize: 4, optTolerance: 0.15, alphaMax: 1, optCurve: true }, (e, svg) => {
      if (e) return rej(e);
      const d = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join(" ");
      res(d);
    }),
  );
}

/** Scales every number in a path by 1/SCALE and rounds to 2 decimals. */
const down = (d) => d.replace(/-?\d+(\.\d+)?/g, (n) => String(Math.round((parseFloat(n) / SCALE) * 100) / 100));

const mapD = down(await trace(await maskPng(0, SPLIT_Y)));

// Bounding boxes measured from the source alpha channel.
const MAP = { x: 182, y: 59, w: 807 - 182 + 1, h: 741 - 59 + 1 };
const TEXT = { x: 182, y: 779, w: 807 - 182 + 1, h: 874 - 779 + 1 };

// The name in the source PNG is only ~96 px tall, so its dots (ظ، ث، ق) are blurred together.
// Rebuild it from the typeface itself (aspect ratio of the Black weight matches the logo: 6.522 vs 6.521).
function wordmarkPath() {
  const font = fontkit.openSync("node_modules/@fontsource/noto-kufi-arabic/files/noto-kufi-arabic-arabic-900-normal.woff");
  const run = font.layout("نادي عكاظ الثقافي", { direction: "rtl", script: "arab" });
  let x = 0;
  const placed = run.glyphs.map((g, i) => {
    const p = run.positions[i];
    const path = g.path.translate(x + p.xOffset, p.yOffset);
    x += p.xAdvance;
    return path;
  });
  const bb = placed.reduce((a, p) => {
    const b = p.bbox;
    return isFinite(b.minX) ? [Math.min(a[0], b.minX), Math.min(a[1], b.minY), Math.max(a[2], b.maxX), Math.max(a[3], b.maxY)] : a;
  }, [Infinity, Infinity, -Infinity, -Infinity]);
  const s = TEXT.w / (bb[2] - bb[0]);
  return placed
    .map((p) => p.scale(s, -s).translate(TEXT.x - bb[0] * s, TEXT.y + bb[3] * s).toSVG())
    .join("")
    .replace(/-?d+.d+/g, (n) => String(Math.round(parseFloat(n) * 100) / 100));
}
const textD = wordmarkPath();

// Artwork bitmap (only what lies inside the silhouette is ever shown).
// Fully-transparent pixels are filled with a dune tone so no white fringe appears on the clip edge.
const art = await sharp(SRC)
  .extract({ left: MAP.x, top: MAP.y, width: MAP.w, height: MAP.h })
  .flatten({ background: "#9A4C1E" })
  .jpeg({ quality: 92, mozjpeg: true, chromaSubsampling: "4:4:4" })
  .toBuffer();
const artHref = `data:image/jpeg;base64,${art.toString("base64")}`;

const pad = 8;
const vb = (x, y, w, h) => `${x - pad} ${y - pad} ${w + pad * 2} ${h + pad * 2}`;
const svg = (viewBox, body, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${extra}>\n${body}\n</svg>\n`;

const titleAr = "<title>نادي عكاظ الثقافي</title>";
const clip = `<defs><clipPath id="okaz-map-clip"><path d="${mapD}"/></clipPath></defs>`;
const artImg = `<image href="${artHref}" x="${MAP.x}" y="${MAP.y}" width="${MAP.w}" height="${MAP.h}" clip-path="url(#okaz-map-clip)" preserveAspectRatio="none"/>`;

const full = { x: 182, y: 59, w: 626, h: 816 };

await writeFile(`${OUT}/okaz-map.svg`, svg(vb(MAP.x, MAP.y, MAP.w, MAP.h), `${titleAr}<path fill="currentColor" d="${mapD}"/>`, 'role="img"'));
await writeFile(`${OUT}/okaz-wordmark.svg`, svg(vb(TEXT.x, TEXT.y, TEXT.w, TEXT.h), `${titleAr}<path fill="currentColor" d="${textD}"/>`, 'role="img"'));
await writeFile(`${OUT}/okaz-mark.svg`, svg(vb(MAP.x, MAP.y, MAP.w, MAP.h), `${titleAr}${clip}${artImg}`, 'role="img"'));
await writeFile(
  `${OUT}/okaz-logo.svg`,
  svg(vb(full.x, full.y, full.w, full.h), `${titleAr}${clip}${artImg}<path fill="${PALETTE.ink}" d="${textD}"/>`, 'role="img"'),
);

// Round badge, geometry measured from the official round version (1080 px canvas).
await writeFile(
  `${OUT}/okaz-badge.svg`,
  svg(
    "0 0 1080 1080",
    `${titleAr}${clip}
<rect width="1080" height="1080" fill="#883A09"/>
<circle cx="540" cy="540" r="497" fill="#FBFAF8"/>
<circle cx="540" cy="540" r="478" fill="none" stroke="#883A09" stroke-width="5"/>
<g transform="translate(540 540) scale(0.86) translate(-495 -467)">${artImg}<path fill="#020202" d="${textD}"/></g>`,
    'role="img"',
  ),
);

console.log("done", { mapPathChars: mapD.length, textPathChars: textD.length, artKB: Math.round(art.length / 1024) });
