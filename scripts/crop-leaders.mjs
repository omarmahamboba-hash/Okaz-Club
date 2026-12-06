// Crops the leaders' portraits from the official executive-bureau poster.
import sharp from "sharp";
const SRC = "reference/WhatsApp Image 2026-12-06 at 7.09.12 PM.jpeg";
const S = process.argv[2] ?? "public/leaders";
// [file, left, top, right, bottom] — the portrait frames, above each name label
const boxes = [
  ["president", 418, 434, 563, 580],
  ["secretary-general", 168, 462, 304, 594],
  ["vice-2", 72, 713, 207, 852],
  ["relations", 297, 711, 438, 851],
  ["culture", 541, 711, 679, 851],
  ["media", 780, 711, 918, 851],
  ["organization", 675, 971, 812, 1108],
];
for (const [name, l, t, r, b] of boxes) {
  await sharp(SRC).extract({ left: l + 7, top: t + 7, width: r - l - 14, height: b - t - 10 }) // inset past the rounded frame corners
    .resize(320, 320, { fit: "cover", position: "top", kernel: "lanczos3" })
    .sharpen({ sigma: 0.6 })
    .webp({ quality: 88 })
    .toFile(`${S}/${name}.webp`);
}
console.log("ok");
