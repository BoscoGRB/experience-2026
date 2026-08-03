// Generates the real PWA/home-screen icon set from the ISS "from the
// Heart" hero artwork (src/assets/app-icon-source.png — supplied directly
// by the user, used as-is, not restyled) via sharp. Run with:
//   node scripts/generateAppIcons.mjs
//
// Every output filename is suffixed with a short hash of the source
// image's bytes (icon-192.<hash>.png, etc.) and manifest.json / index.html
// are rewritten in place to point at the new names. This is NOT just
// cache-busting Firebase Hosting's own Cache-Control (max-age=3600) — iOS
// Safari caches the *apple-touch-icon* specifically keyed to its URL in a
// way that survives removing and re-adding the home-screen icon, and is
// well documented to often ignore query-string cache-busting (?v=2) for
// this specific resource. A genuinely different filename is the reliable
// fix, confirmed necessary after a real-device test showed the OLD
// placeholder ring icon still appearing post-reinstall despite the server
// already serving the new bytes correctly (verified via curl).
//
// Outputs (all in public/):
//   icon-192.<hash>.png, icon-512.<hash>.png   — plain "any"-purpose icons,
//                                                 source resized full-bleed.
//   icon-maskable-512.<hash>.png     — "maskable" purpose: OS home screens
//                                       (esp. Android) crop up to ~20% from
//                                       every edge into arbitrary shapes
//                                       (circle, squircle, ...), so the
//                                       source is scaled to an 82% safe
//                                       zone and centered on a canvas
//                                       padded with the artwork's own mean
//                                       color (sampled below — a flat brand
//                                       color left a visible hard seam
//                                       against the source's diagonal
//                                       gradient), keeping the tulip and
//                                       ISS/125-years logo inside the
//                                       guaranteed-visible region.
//   apple-touch-icon.<hash>.png (180x180) — iOS applies its own
//                                       rounded-square mask automatically;
//                                       Apple's own guidance is a
//                                       full-bleed square with no
//                                       pre-rounded corners or
//                                       transparency, which this already is.
//   favicon-32.<hash>.png             — browser-tab favicon; the source's
//                                       fine line art is illegible at this
//                                       size regardless, so this is really
//                                       just a resized crop, not a design.
import sharp from "sharp";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readFileSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const srcPath = join(__dirname, "../src/assets/app-icon-source.png");
const publicDir = join(__dirname, "../public");
const manifestPath = join(publicDir, "manifest.json");
const indexHtmlPath = join(__dirname, "../index.html");

const hash = createHash("sha256").update(readFileSync(srcPath)).digest("hex").slice(0, 8);

const BASE_NAMES = ["icon-192", "icon-512", "icon-maskable-512", "apple-touch-icon", "favicon-32"];

// Remove any previously generated (differently-hashed) icon files so
// regenerating from new source art doesn't leave orphans behind.
for (const file of readdirSync(publicDir)) {
  if (BASE_NAMES.some((base) => file.startsWith(`${base}.`) && file.endsWith(".png"))) {
    unlinkSync(join(publicDir, file));
  }
}

function outName(base) {
  return `${base}.${hash}.png`;
}

async function plain(size, base) {
  const name = outName(base);
  await sharp(srcPath).resize(size, size).png().toFile(join(publicDir, name));
  console.log("wrote", name, `${size}x${size}`);
  return name;
}

async function maskable(size, base, safeZoneRatio = 0.82) {
  const name = outName(base);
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
    .toFile(join(publicDir, name));
  console.log("wrote", name, `${size}x${size} (artwork at ${inner}x${inner}, ${Math.round(safeZoneRatio * 100)}% safe zone, pad ${JSON.stringify(padColor)})`);
  return name;
}

const icon192 = await plain(192, "icon-192");
const icon512 = await plain(512, "icon-512");
const iconMaskable512 = await maskable(512, "icon-maskable-512");
const appleTouchIcon = await plain(180, "apple-touch-icon");
const favicon32 = await plain(32, "favicon-32");

const manifest = JSON.parse(readFileSync(manifestPath, "utf-8"));
manifest.icons = [
  { src: `/${icon192}`, sizes: "192x192", type: "image/png", purpose: "any" },
  { src: `/${icon512}`, sizes: "512x512", type: "image/png", purpose: "any" },
  { src: `/${iconMaskable512}`, sizes: "512x512", type: "image/png", purpose: "maskable" },
];
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log("updated manifest.json");

let html = readFileSync(indexHtmlPath, "utf-8");
html = html.replace(/href="\/favicon-32(\.[a-f0-9]+)?\.png"/, `href="/${favicon32}"`);
html = html.replace(/href="\/apple-touch-icon(\.[a-f0-9]+)?\.png"/, `href="/${appleTouchIcon}"`);
writeFileSync(indexHtmlPath, html);
console.log("updated index.html");

console.log("done, hash =", hash);
