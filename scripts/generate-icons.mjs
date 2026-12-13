// Builds the web logo, app icons and role cards from the artwork: `node scripts/generate-icons.mjs`.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const SOURCE = "assets/logo.jpeg";
/** Source row separating the two cards (above) from the lettering (below). */
const TEXT_TOP = 1300;
const CREAM = "#fffaf2";
/** Alpha (of 255) below which a pixel is treated as empty paper. */
const HAZE = 6;

const { data, info } = await sharp(SOURCE).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const paper = [data[0], data[1], data[2]];

/** How much darker than the paper a pixel is, per the channel that differs most. */
const darkness = (i) => Math.max(paper[0] - data[i], paper[1] - data[i + 1], paper[2] - data[i + 2]);

// Cards: flood from the edges. The white card borders are bluer than the paper,
// which stops the fill; the soft shadow becomes a real translucent shadow.
const seen = new Uint8Array(width * TEXT_TOP);
const stack = [];
const visit = (x, y) => {
  if (x < 0 || y < 0 || x >= width || y >= TEXT_TOP) return;
  const p = y * width + x;
  if (seen[p]) return;
  seen[p] = 1;
  const i = p * 4;
  if (data[i + 2] > paper[2] + 6 || darkness(i) > 60) return;
  // The shadow reaches the lettering; fade it out so it does not end in a hard edge.
  const fade = Math.min(1, (TEXT_TOP - y) / 150);
  const alpha = (Math.max(0, darkness(i) - 4) / paper[0]) * fade;
  data.set([41, 20, 82, Math.round(alpha * 255)], i);
  stack.push(x, y);
};
for (let x = 0; x < width; x++) visit(x, 0);
for (let y = 0; y < TEXT_TOP; y++) {
  visit(0, y);
  visit(width - 1, y);
}
while (stack.length) {
  const y = stack.pop();
  const x = stack.pop();
  visit(x + 1, y);
  visit(x - 1, y);
  visit(x, y + 1);
  visit(x, y - 1);
}

// Lettering: dark ink on paper, so alpha follows darkness. This also clears the
// holes inside letters, which a flood fill cannot reach.
for (let i = TEXT_TOP * width * 4; i < data.length; i += 4) {
  const alpha = Math.min(1, Math.max(0, (darkness(i) - 8) / 150));
  if (alpha > 0 && alpha < 1) {
    // Remove the paper tint from anti-aliased edges.
    for (let c = 0; c < 3; c++) {
      data[i + c] = Math.max(0, Math.min(255, Math.round(paper[c] + (data[i + c] - paper[c]) / alpha)));
    }
  }
  data[i + 3] = Math.round(alpha * 255);
}

const cutout = () => sharp(data, { raw: { width, height, channels: 4 } });
/**
 * Crops to what is visible. Unevenness in the paper leaves a barely visible haze,
 * which would otherwise count as artwork and shrink the icons.
 */
async function trimmed(image) {
  const { data, info } = await sharp(await image.png().toBuffer()).raw().toBuffer({ resolveWithObject: true });
  let left = info.width, top = info.height, right = 0, bottom = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] <= HAZE) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return sharp(data, { raw: info })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .png()
    .toBuffer();
}

const logo = await trimmed(cutout());
await sharp(logo).resize({ width: 800 }).webp({ quality: 88 }).toFile("public/logo.webp");

// Icons use the cards alone: the lettering is unreadable at icon size.
const cards = await trimmed(cutout().extract({ left: 0, top: 0, width, height: TEXT_TOP }));

async function icon(file, size, { rounded, fill }) {
  const art = await sharp(cards)
    .resize({ width: Math.round(size * fill), height: Math.round(size * fill), fit: "inside" })
    .toBuffer();
  const radius = rounded ? Math.round(size * 0.22) : 0;
  const background = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <rect width="${size}" height="${size}" rx="${radius}" fill="${CREAM}"/></svg>`;
  await sharp(Buffer.from(background))
    .composite([{ input: art, gravity: "centre" }])
    .png()
    .toFile(`public/icons/${file}`);
}

await icon("icon-192.png", 192, { rounded: true, fill: 0.86 });
await icon("icon-512.png", 512, { rounded: true, fill: 0.86 });
// Maskable and Apple icons bleed to the edge and keep the art inside the safe zone.
await icon("icon-maskable-512.png", 512, { rounded: false, fill: 0.66 });
await icon("apple-touch-icon.png", 180, { rounded: false, fill: 0.8 });

// Role cards for Undercover, with rounded corners.
await mkdir("public/roles", { recursive: true });
const CARD = { width: 600, height: 600, radius: 33 };
const mask = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD.width}" height="${CARD.height}">
    <rect width="${CARD.width}" height="${CARD.height}" rx="${CARD.radius}"/></svg>`,
);
for (const name of ["civilian", "undercover", "mr-white"]) {
  await sharp(`assets/cards/${name}.jpeg`)
    .resize(CARD.width, CARD.height)
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .webp({ quality: 82 })
    .toFile(`public/roles/${name}.webp`);
}
