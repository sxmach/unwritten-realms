// Makes client/public/ornaments/grain.png: the stone grain tiled over panels.
// It replaces an SVG noise filter that the browser had to re-draw behind every
// panel and button, which made phones lag. Uses only Node's built-in zlib.
// Run: node docs/grain-generator.mjs client/public/ornaments/grain.png
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const SIZE = 160; // tiles seamlessly
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Tileable value noise: a few octaves of a wrapped random grid, smoothly blended.
function octave(cells) {
  const g = Array.from({ length: cells * cells }, rand);
  const at = (x, y) => g[((y + cells) % cells) * cells + ((x + cells) % cells)];
  const s = (t) => t * t * (3 - 2 * t);
  return (px, py) => {
    const fx = (px / SIZE) * cells, fy = (py / SIZE) * cells;
    const x = Math.floor(fx), y = Math.floor(fy), tx = s(fx - x), ty = s(fy - y);
    const a = at(x, y) + (at(x + 1, y) - at(x, y)) * tx;
    const b = at(x, y + 1) + (at(x + 1, y + 1) - at(x, y + 1)) * tx;
    return a + (b - a) * ty;
  };
}
const layers = [[octave(80), 0.5], [octave(40), 0.3], [octave(20), 0.2]];

const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0; // PNG row filter: none
  for (let x = 0; x < SIZE; x++) {
    let v = 0;
    for (const [f, w] of layers) v += f(x, y) * w;
    const fine = rand(); // pixel-level speckle
    const n = Math.min(1, Math.max(0, v * 0.8 + fine * 0.2));
    const i = y * (SIZE * 4 + 1) + 1 + x * 4;
    // Warm stone dust (the old filter's colour), alpha carries the grain.
    raw[i] = 140; raw[i + 1] = 107; raw[i + 2] = 76;
    raw[i + 3] = Math.round(Math.max(0, n - 0.35) * 0.65 * 255 * 0.55);
  }
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]);
writeFileSync(process.argv[2] ?? 'grain.png', png);
console.log(`wrote ${png.length} bytes`);
