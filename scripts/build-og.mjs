// Social card (1200x630) used when the site link is shared (WhatsApp, Facebook, X…).
//   node scripts/build-og.mjs
import sharp from "sharp";
import * as fontkit from "fontkit";
import { readFile } from "node:fs/promises";

const W = 1200, H = 630;
const kufi = (w) => fontkit.openSync(`node_modules/@fontsource/noto-kufi-arabic/files/noto-kufi-arabic-arabic-${w}-normal.woff`);

/** Shapes Arabic text into an SVG path, right-aligned at `right`, baseline at `y`; shrinks to fit `maxWidth`. */
function textPath(font, text, size, right, y, maxWidth = 560) {
  const run = font.layout(text, { direction: "rtl", script: "arab" });
  const advance = run.positions.reduce((a, p) => a + p.xAdvance, 0);
  const s = Math.min(size / font.unitsPerEm, maxWidth / advance);
  const width = advance * s;
  let x = 0, d = "";
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i];
    d += g.path.translate(x + p.xOffset, p.yOffset).scale(s, -s).translate(right - width, y).toSVG();
    x += p.xAdvance;
  });
  return d;
}

const lines = Array.from({ length: 16 }, (_, i) =>
  `<path d="M-20 ${360 + i * 22} C 300 ${300 + i * 22}, 600 ${430 + i * 20}, 900 ${360 + i * 21} S 1150 ${310 + i * 22}, 1220 ${370 + i * 21}" stroke="#EFBA3E" stroke-opacity="${0.22 - i * 0.012}" fill="none"/>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#883A09"/><stop offset=".55" stop-color="#6A2D07"/><stop offset="1" stop-color="#472319"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  ${lines}
  <circle cx="930" cy="315" r="235" fill="#FBFAF8"/>
  <circle cx="930" cy="315" r="222" fill="none" stroke="#883A09" stroke-width="4"/>
  <path fill="#FBFAF8" d="${textPath(kufi(900), "نادي عكاظ الثقافي", 74, 640, 275)}"/>
  <path fill="#EFBA3E" d="${textPath(kufi(700), "كلية الآداب والعلوم الإنسانية", 34, 640, 345)}"/>
  <rect x="${640 - 180}" y="400" width="180" height="4" rx="2" fill="#EFBA3E"/>
</svg>`;

const logo = await sharp(await readFile("public/brand/okaz-logo.svg"), { density: 220 }).resize({ height: 360 }).png().toBuffer();
const meta = await sharp(logo).metadata();
await sharp(Buffer.from(svg))
  .composite([{ input: logo, left: Math.round(930 - meta.width / 2), top: Math.round(315 - meta.height / 2) }])
  .png({ compressionLevel: 9 })
  .toFile("src/app/opengraph-image.png");
console.log("ok");
