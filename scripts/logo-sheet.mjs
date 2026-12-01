/**
 * Renders every stock logo at the size it gets on the site — same tile height,
 * same per-logo width, same zoom — so the whole set can be reviewed by eye.
 * Output goes to .logo-sheets/sheet-NN.png, with the tickers in drawing order
 * printed to stdout.
 *
 * Usage: node scripts/logo-sheet.mjs [--tile=72] [--width=1400] [--per=120]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPng, encodePng } from './png.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STOCKS = resolve(ROOT, 'src/data/stocks.json');
const TRIM = resolve(ROOT, 'src/data/logo-trim.json');
const CACHE = resolve(ROOT, '.logo-cache');
const OUT_DIR = resolve(ROOT, '.logo-sheets');

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? Number(hit.split('=')[1]) : fallback;
};

const TILE = arg('tile', 72);
const SHEET_W = arg('width', 1400);
const PER = arg('per', 120);
const GAP = 8;
const MAX_ZOOM = 3.4;
const MAX_ASPECT = 2.2;

function fillTransform(trim, nw, nh, tileW, tileH) {
  if (!trim || trim.blank || !nw || !nh) return { zoom: 1, dx: 0, dy: 0 };
  const contain = Math.min(tileW / nw, tileH / nh);
  const zoom = Math.min(MAX_ZOOM, Math.min(tileW / (trim.w * nw * contain), tileH / (trim.h * nh * contain)));
  const centerX = (trim.x + trim.w / 2 - 0.5) * nw * contain;
  const centerY = (trim.y + trim.h / 2 - 0.5) * nh * contain;
  return { zoom, dx: -centerX * zoom, dy: -centerY * zoom };
}

function drawTile(canvas, canvasW, ox, oy, tileW, image, trim) {
  for (let y = 0; y < TILE; y += 1) {
    for (let x = 0; x < tileW; x += 1) {
      const edge = x === 0 || y === 0 || x === tileW - 1 || y === TILE - 1;
      const i = ((oy + y) * canvasW + ox + x) * 4;
      const v = edge ? 200 : 255;
      canvas[i] = v;
      canvas[i + 1] = v;
      canvas[i + 2] = v;
      canvas[i + 3] = 255;
    }
  }
  if (!image || (trim && trim.blank)) return;

  const { zoom, dx, dy } = fillTransform(trim, image.width, image.height, tileW, TILE);
  const contain = Math.min(tileW / image.width, TILE / image.height);
  const drawnW = image.width * contain;
  const drawnH = image.height * contain;
  const left = (tileW - drawnW) / 2;
  const top = (TILE - drawnH) / 2;
  const cx = tileW / 2;
  const cy = TILE / 2;

  for (let y = 1; y < TILE - 1; y += 1) {
    for (let x = 1; x < tileW - 1; x += 1) {
      const ex = cx + (x - cx - dx) / zoom;
      const ey = cy + (y - cy - dy) / zoom;
      const u = (ex - left) / drawnW;
      const v = (ey - top) / drawnH;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      const sx = Math.min(image.width - 1, Math.max(0, Math.floor(u * image.width)));
      const sy = Math.min(image.height - 1, Math.max(0, Math.floor(v * image.height)));
      const [r, g, b, a] = image.pixel(sx, sy);
      if (a === 0) continue;
      const i = ((oy + y) * canvasW + ox + x) * 4;
      const alpha = a / 255;
      canvas[i] = Math.round(r * alpha + canvas[i] * (1 - alpha));
      canvas[i + 1] = Math.round(g * alpha + canvas[i + 1] * (1 - alpha));
      canvas[i + 2] = Math.round(b * alpha + canvas[i + 2] * (1 - alpha));
      canvas[i + 3] = 255;
    }
  }
}

const stocks = JSON.parse(readFileSync(STOCKS, 'utf8'));
const trimData = JSON.parse(readFileSync(TRIM, 'utf8'));
const seen = new Set();
const list = [];
for (const stock of stocks) {
  const ticker = (stock?.ticker || '').toUpperCase();
  if (!ticker || seen.has(ticker) || !stock.logo_url) continue;
  seen.add(ticker);
  list.push({ ticker, url: stock.logo_url });
}

mkdirSync(OUT_DIR, { recursive: true });

const images = new Map();
for (const item of list) {
  const cachePath = join(CACHE, `${item.ticker.replace(/[^A-Z0-9._-]/gi, '_')}.bin`);
  images.set(item.ticker, existsSync(cachePath) ? readPng(readFileSync(cachePath)) : null);
}

const tileWidth = (ticker) => {
  const trim = trimData[ticker];
  const aspect = trim && !trim.blank && trim.ar ? Math.min(MAX_ASPECT, Math.max(1, trim.ar)) : 1;
  return Math.round(TILE * aspect);
};

// Flow layout: same row height, per-logo widths, wrap at the sheet width.
function layout(items) {
  const rows = [];
  let row = [];
  let x = GAP;
  for (const item of items) {
    const w = tileWidth(item.ticker);
    if (x + w + GAP > SHEET_W) {
      rows.push(row);
      row = [];
      x = GAP;
    }
    row.push({ ...item, x, w });
    x += w + GAP;
  }
  if (row.length) rows.push(row);
  return rows;
}

let sheet = 0;
for (let start = 0; start < list.length; start += PER) {
  sheet += 1;
  const rows = layout(list.slice(start, start + PER));
  const height = rows.length * (TILE + GAP) + GAP;
  const canvas = Buffer.alloc(SHEET_W * height * 4, 245);
  const order = [];
  rows.forEach((row, rowIndex) => {
    const oy = GAP + rowIndex * (TILE + GAP);
    row.forEach((item) => {
      drawTile(canvas, SHEET_W, item.x, oy, item.w, images.get(item.ticker), trimData[item.ticker]);
      order.push(item.ticker);
    });
  });
  const file = join(OUT_DIR, `sheet-${String(sheet).padStart(2, '0')}.png`);
  writeFileSync(file, encodePng(SHEET_W, height, canvas));
  console.log(`${file} -> ${order.join(',')}`);
}
