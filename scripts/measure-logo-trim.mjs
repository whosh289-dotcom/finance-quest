/**
 * Measures the real artwork box inside each stock logo, and caches the raw
 * image bytes so the same files can be rendered offline for review.
 *
 * The upstream logo files are padded: a 250x250 image often holds a mark that
 * covers half the frame, so `object-contain` looks shrunken inside a square
 * tile. This script decodes every image, finds the bounding box of pixels that
 * are not white and not transparent, and writes a normalized box per ticker to
 * src/data/logo-trim.json. Entries flagged `blank` have no visible pixels at
 * all, so the app shows its monogram tile instead of an empty image.
 *
 * Usage: node scripts/measure-logo-trim.mjs
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPng } from './png.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STOCKS = resolve(ROOT, 'src/data/stocks.json');
const OUT = resolve(ROOT, 'src/data/logo-trim.json');
const CACHE = resolve(ROOT, '.logo-cache');
const CONCURRENCY = 10;

const WHITE = 244; // channels above this count as background
const ALPHA = 16; // alpha below this counts as background

mkdirSync(CACHE, { recursive: true });

export function contentBox(image) {
  const { width, height, pixel } = image;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let visible = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = pixel(x, y);
      if (a < ALPHA) continue;
      if (r >= WHITE && g >= WHITE && b >= WHITE) continue;
      visible += 1;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < minX || maxY < minY) return null;
  const boxPxW = maxX - minX + 1;
  const boxPxH = maxY - minY + 1;
  return {
    visible,
    box: {
      x: Number((minX / width).toFixed(4)),
      y: Number((minY / height).toFixed(4)),
      w: Number((boxPxW / width).toFixed(4)),
      h: Number((boxPxH / height).toFixed(4)),
      ar: Number((boxPxW / boxPxH).toFixed(2)),
    },
  };
}

async function fetchBytes(url, attempt = 0) {
  try {
    const res = await fetch(url, { headers: { accept: 'image/png,image/*' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } catch (err) {
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      return fetchBytes(url, attempt + 1);
    }
    throw err;
  }
}

async function main() {
  const stocks = JSON.parse(readFileSync(STOCKS, 'utf8'));
  const targets = new Map();
  for (const stock of stocks) {
    const url = stock?.logo_url;
    const ticker = (stock?.ticker || '').toUpperCase();
    if (url && ticker && !targets.has(ticker)) targets.set(ticker, url);
  }

  const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
  const limit = Number(process.env.LIMIT || 0);
  const entries = [...targets.entries()].slice(0, limit || undefined);
  const result = {};
  let done = 0;
  let failed = 0;

  async function worker(queue) {
    while (queue.length) {
      const [ticker, url] = queue.shift();
      const cachePath = join(CACHE, `${ticker.replace(/[^A-Z0-9._-]/gi, '_')}.bin`);
      try {
        const bytes = existsSync(cachePath)
          ? readFileSync(cachePath)
          : await fetchBytes(url);
        if (!existsSync(cachePath)) writeFileSync(cachePath, bytes);
        const image = readPng(bytes);
        const found = image ? contentBox(image) : null;
        if (!image) {
          // Not a PNG we can decode (SVG, 404 body, 16-bit); the browser still
          // renders it, so keep it but with no trim and no blank flag.
          if (previous[ticker] && !previous[ticker].blank) result[ticker] = previous[ticker];
        } else if (!found || found.visible < 12) {
          result[ticker] = { blank: true };
        } else {
          result[ticker] = found.box;
        }
      } catch {
        failed += 1;
        if (previous[ticker]) result[ticker] = previous[ticker];
      }
      done += 1;
      if (done % 200 === 0) console.log(`measured ${done}/${entries.length}`);
    }
  }

  const queue = [...entries];
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)));

  for (const [ticker, box] of Object.entries(previous)) {
    if (!result[ticker]) result[ticker] = box;
  }

  const sorted = Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(OUT, `${JSON.stringify(sorted)}\n`);
  const blanks = Object.values(sorted).filter((v) => v.blank).length;
  console.log(`wrote ${Object.keys(sorted).length} entries (${blanks} blank, ${failed} unfetched) to src/data/logo-trim.json`);
}

await main();
