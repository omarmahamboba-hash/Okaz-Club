// Extracts the dominant colours of the club logo with k-means in Lab-ish RGB space.
import sharp from "sharp";
const files = process.argv.slice(2);
for (const f of files) {
  const { data, info } = await sharp(f).resize(300, 300, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = [];
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (r > 235 && g > 235 && b > 235) continue; // ignore white background
    px.push([r, g, b]);
  }
  const k = 10;
  let c = Array.from({ length: k }, (_, i) => px[Math.floor((i + 0.5) * px.length / k)].slice());
  let assign = new Int32Array(px.length);
  for (let it = 0; it < 30; it++) {
    const sum = Array.from({ length: k }, () => [0, 0, 0, 0]);
    px.forEach((p, i) => {
      let best = 0, bd = Infinity;
      c.forEach((q, j) => { const d = (p[0]-q[0])**2 + (p[1]-q[1])**2 + (p[2]-q[2])**2; if (d < bd) { bd = d; best = j; } });
      assign[i] = best; const s = sum[best]; s[0]+=p[0]; s[1]+=p[1]; s[2]+=p[2]; s[3]++;
    });
    c = sum.map((s, j) => s[3] ? [s[0]/s[3], s[1]/s[3], s[2]/s[3]] : c[j]);
  }
  const counts = new Array(k).fill(0); assign.forEach(a => counts[a]++);
  const hex = (v) => "#" + v.map(x => Math.round(x).toString(16).padStart(2, "0")).join("").toUpperCase();
  console.log("\n" + f, info.width + "x" + info.height);
  c.map((q, j) => ({ hex: hex(q), share: (100 * counts[j] / px.length).toFixed(1) }))
   .sort((a, b) => b.share - a.share).forEach(x => console.log(x.hex, x.share + "%"));
}
// Sample specific points (frame colour of the round version)
const { data } = await sharp(files[1]).raw().toBuffer({ resolveWithObject: true });
const at = (x, y) => { const i = (y * 1080 + x) * 3; return [data[i], data[i+1], data[i+2]]; };
console.log("\nframe corner", at(10, 10), "frame mid-edge", at(540, 15), "inner bg", at(540, 120), "ring", at(540, 62));
