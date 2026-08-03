// Generates the real PWA/home-screen icon set from the ISS "from the
// Heart" hero artwork (src/assets/app-icon-source.png — supplied directly
// by the user, used as-is, not restyled) via sharp. Run with:
//   node scripts/generateAppIcons.mjs
//
// Outputs (all in public/, all referenced from manifest.json / index.html):
//   icon-192.png, icon-512.png       — plain "any"-purpose icons, source
//                                       resized full-bleed, no padding.
//   icon-maskable-512.png            — "maskable" purpose: OS home screens
//                                       (esp. Android) crop up to ~20% from
//                                       every edge into arbitrary shapes
//                                       (circle, squircle, ...), so the
//                                       source is scaled down and centered
//                                       on a canvas filled with the brand's
//                                       dark navy (matches manifest.json's
//                                       own background_color) rather than
//                                       used full-bleed, keeping the tulip
//                                       and ISS/125-years logo inside the
//                                       guaranteed-visible safe zone.
//   apple-touch-icon.png (180x180)   — iOS applies its own rounded-square
//                                       mask automatically; Apple's own
//                                       guidance is to supply a full-bleed
//                                       square with no pre-rounded corners
//                                       or transparency, which this source
//                                       already is.
//   favicon-32.png                   — browser-tab favicon; the source's
//                                       fine line art is illegible at this
//                                       size regardless, so this is really
//                                       just a resized crop, not a design.
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcPath = join(__dirname, "../src/assets/app-icon-source.png");
const publicDir = join(__dirname, "../public");

async function plain(size, outName) {
  const outPath = join(publicDir, outName);
  await sharp(srcPath).resize(size, size).png().toFile(outPath);
  console.log("wrote", outName, `${size}x${size}`);
}

async function maskable(size, outName, safeZoneRatio = 0.82) {
  const outPath = join(publicDir, outName);
  // Pad with the artwork's own mean color (sampled below) rather than the
  // flat brand navy — the source is a diagonal-striped gradient, so a flat
  // brand-navy pad left a visible hard-edged square seam around the
  // shrunk artwork. The mean-color pad still isn't a perfect gradient
  // continuation, but it blends far better than an arbitrary flat color.
  const stats = await sharp(srcPath).stats();
  const padColor = {
    r: Math.round(stats.channels[0].mean),
    g: Math.round(stats.channels[1].mean),
    b: Math.round(stats.channels[2].mean),
  };
  const inner = Math.round(size * safeZoneRatio);
  const artwork = await sharp(srcPath).resize(inner, inner).png().toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 3, background: padColor },
  })
    .composite([{ input: artwork, gravity: "center" }])
    .png()
    .toFile(outPath);
  console.log("wrote", outName, `${size}x${size} (artwork at ${inner}x${inner}, ${Math.round(safeZoneRatio * 100)}% safe zone, pad ${JSON.stringify(padColor)})`);
}

await plain(192, "icon-192.png");
await plain(512, "icon-512.png");
await maskable(512, "icon-maskable-512.png");
await plain(180, "apple-touch-icon.png");
await plain(32, "favicon-32.png");

console.log("done");
