// One-off: generates public/apple-touch-icon.png (180x180, solid ISS navy
// with a simple white ring) using only Node's built-in zlib -- no image
// library needed. apple-touch-icon specifically has unreliable SVG support
// even on modern iOS, unlike regular <link rel="icon"> favicons.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const SIZE = 180;
const NAVY = [3, 0, 55];
const WHITE = [255, 255, 255];

function crc32(buf) {
  let c;
  const table = crc32.table || (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })());
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

// Raw scanlines: filter byte 0 (none) + RGB triplets per row.
const cx = SIZE / 2;
const cy = SIZE / 2;
const outerR = 68;
const innerR = 58;
const rows = [];
for (let y = 0; y < SIZE; y++) {
  const row = [0]; // filter type: none
  for (let x = 0; x < SIZE; x++) {
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const onRing = dist <= outerR && dist >= innerR;
    const [r, g, b] = onRing ? WHITE : NAVY;
    row.push(r, g, b);
  }
  rows.push(Buffer.from(row));
}
const raw = Buffer.concat(rows);
const idatData = deflateSync(raw);

const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type: RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
  signature,
  chunk("IHDR", ihdr),
  chunk("IDAT", idatData),
  chunk("IEND", Buffer.alloc(0)),
]);

writeFileSync(new URL("../public/apple-touch-icon.png", import.meta.url), png);
console.log("wrote public/apple-touch-icon.png");
