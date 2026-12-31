// Turns PNG captures of any width (a 1440 browser capture, a 2x or 4x Figma export...)
// into the WebP versions the site uses: src/assets/captures/<name>-full-<width>.webp.
// Widths default to 1440 and 960; pass others as a comma list (mobile screens: 480,320).
// Images are only ever reduced: a width wider than the source becomes the source's own width.
// Run with: node scripts/process-captures.mjs <capture.png> [more.png...] <name> [widths]
// Several PNGs are set side by side, aligned to the top, with a gap between and around them.
//   --crop=<px>  keep only the first px of each source's height (a page's first screen)
//   --gap=<px>   the gap, in source px (default 48)
//   --quality=<1-100>  WebP quality (default 80); lower it for very long photo pages
// The source PNGs are only read, from any folder; keep them outside the repo.
import { mkdirSync, statSync } from "node:fs";
import { parseArgs } from "node:util";
import sharp from "sharp";

const DEFAULT_WIDTHS = "1440,960";
const DEFAULT_GAP = "48";
const DEFAULT_QUALITY = "80";
// --color-surface in global.css: the frame's own background.
const BACKGROUND = "#1a1a1a";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    crop: { type: "string" },
    gap: { type: "string", default: DEFAULT_GAP },
    quality: { type: "string", default: DEFAULT_QUALITY },
  },
});
const isPng = (arg) => /\.png$/i.test(arg);
const sources = positionals.filter(isPng);
const [name, widthList = DEFAULT_WIDTHS] = positionals.filter(
  (arg) => !isPng(arg),
);
const requested = widthList.split(",").map(Number);
const crop = values.crop === undefined ? Infinity : Number(values.crop);
const gap = Number(values.gap);
const quality = Number(values.quality);
if (
  sources.length === 0 ||
  !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name ?? "") ||
  !requested.every((width) => Number.isInteger(width) && width > 0) ||
  !(crop === Infinity || (Number.isInteger(crop) && crop > 0)) ||
  !(Number.isInteger(gap) && gap >= 0) ||
  !(Number.isInteger(quality) && quality >= 1 && quality <= 100)
) {
  console.error(
    "Usage: node scripts/process-captures.mjs <capture.png> [more.png...] <name> [width,width...] [--crop=px] [--gap=px] [--quality=1-100]",
  );
  process.exit(1);
}

const outDir = new URL("../src/assets/captures/", import.meta.url);
mkdirSync(outDir, { recursive: true });

const captures = [];
for (const source of sources) {
  const { width, height } = await sharp(source).metadata();
  console.log(`${source}: ${width}x${height}`);
  captures.push({ source, width, height: Math.min(height, crop) });
}

const image = captures.length === 1 ? single(captures[0]) : await row(captures);
const sourceWidth = image.width;

const widths = [
  ...new Set(requested.map((width) => Math.min(width, sourceWidth))),
];
for (const width of requested.filter((width) => width > sourceWidth)) {
  console.warn(
    `${width}w is wider than the source: kept at ${sourceWidth}w instead.`,
  );
}

for (const width of widths) {
  const output = new URL(`${name}-full-${width}.webp`, outDir);
  const info = await image
    .open()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality })
    .toFile(output.pathname);
  const kb = (statSync(output).size / 1024).toFixed(1);
  console.log(
    `src/assets/captures/${name}-full-${width}.webp: ${info.width}x${info.height}, ${kb} KB`,
  );
}

function single({ source, width, height }) {
  return {
    width,
    open: () => sharp(source).extract({ left: 0, top: 0, width, height }),
  };
}

// Every source keeps its own size: nothing is scaled until the row is reduced as a whole.
async function row(items) {
  let left = gap;
  const layers = [];
  for (const item of items) {
    const input = await single(item).open().png().toBuffer();
    layers.push({ input, left, top: gap });
    left += item.width + gap;
  }
  const width = left;
  const height = Math.max(...items.map((item) => item.height)) + 2 * gap;
  const canvas = await sharp({
    create: { width, height, channels: 3, background: BACKGROUND },
  })
    .composite(layers)
    .png()
    .toBuffer();
  return { width, open: () => sharp(canvas) };
}
