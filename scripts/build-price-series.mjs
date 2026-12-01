/**
 * Builds one compact monthly price series per asset so the quiz can draw the
 * price path behind each historical scenario.
 *
 * Yahoo Finance monthly closes, cached locally, trimmed to the years the
 * asset's questions actually cover. The chart component slices the window the
 * question describes, so no future price is ever drawn before the answer.
 *
 * Output: public/price-data/<SANITISED_TICKER>.json
 * Usage:  node scripts/build-price-series.mjs [--force] [--only=TMUS,ADS.DE]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STOCKS = resolve(ROOT, 'src/data/stocks.json');
const PLAYABLE = resolve(ROOT, 'src/data/playable-tickers.json');
const CURATED = resolve(ROOT, 'src/data/questions.json');
const QUIZ_DIR = resolve(ROOT, 'public/quiz-data');
const OUT_DIR = resolve(ROOT, 'public/price-data');
const CACHE_DIR = resolve(ROOT, '.price-cache');
const QUIZ_CACHE = resolve(ROOT, '.quiz-cache');

const FORCE = process.argv.includes('--force');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const ONLY = onlyArg ? new Set(onlyArg.split('=')[1].split(',').map((s) => s.toUpperCase())) : null;

const JAPAN = { TM: '7203.T', SONY: '6758.T', NTDOY: '7974.T' };

// Indices, metals, crude and crypto do not use their display ticker on Yahoo.
const SPECIAL = {
  NIFTY50: ['^NSEI'],
  SENSEX: ['^BSESN'],
  XAUUSD: ['XAUUSD=X', 'GC=F'],
  XAGUSD: ['XAGUSD=X', 'SI=F'],
  WTI: ['CL=F'],
  BTCUSD: ['BTC-USD'],
  // Zomato renamed to Eternal in 2025; the history is the same series.
  ZOMATO: ['ETERNAL.NS', 'ZOMATO.NS'],
  ETHUSD: ['ETH-USD'],
};

function symbolFor(stock) {
  const ticker = stock.ticker;
  if (SPECIAL[ticker]) return SPECIAL[ticker];
  if (stock.region === 'US') return [ticker.replace(/\./g, '-')];
  if (stock.region === 'India') return [`${ticker}.NS`, `${ticker}.BO`];
  if (stock.region === 'Japan') return [JAPAN[ticker] || `${ticker}.T`];
  return [ticker];
}

const fileKey = (ticker) => ticker.replace(/[^A-Za-z0-9]/g, '_').toUpperCase();

async function fetchChart(symbol, preferLong) {
  const cacheFile = join(CACHE_DIR, `${fileKey(symbol)}.json`);
  if (existsSync(cacheFile)) return JSON.parse(readFileSync(cacheFile, 'utf8'));

  // The quiz build already cached 15 years of monthly closes for most assets.
  const legacy = join(QUIZ_CACHE, `${fileKey(symbol)}.json`);
  if (!preferLong && existsSync(legacy)) {
    const payload = JSON.parse(readFileSync(legacy, 'utf8'));
    mkdirSync(CACHE_DIR, { recursive: true });
    writeFileSync(cacheFile, JSON.stringify(payload));
    return payload;
  }

  // Full monthly history for assets with hand-written episodes (some go back
  // decades); the cached 15-year window is enough for generated rounds.
  const url = preferLong
    ? `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?period1=0&period2=${Math.floor(Date.now() / 1000)}&interval=1mo`
    : `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=15y&interval=1mo`;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (response.status === 429) {
        await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
        continue;
      }
      if (!response.ok) return null;
      const json = await response.json();
      const result = json?.chart?.result?.[0];
      if (!result?.timestamp?.length) return null;
      const closes = result.indicators?.quote?.[0]?.close || [];
      const points = [];
      for (let i = 0; i < result.timestamp.length; i += 1) {
        const close = closes[i];
        if (typeof close !== 'number' || !Number.isFinite(close) || close <= 0) continue;
        const date = new Date(result.timestamp[i] * 1000);
        points.push({
          y: date.getUTCFullYear(),
          m: date.getUTCMonth() + 1,
          close: Math.round(close * 100) / 100,
        });
      }
      if (points.length < 6) return null;
      const payload = { symbol, currency: result.meta?.currency || '', points };
      mkdirSync(CACHE_DIR, { recursive: true });
      writeFileSync(cacheFile, JSON.stringify(payload));
      return payload;
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  return null;
}

// Earliest year any question of this asset covers, so a series is only as long
// as its charts need.
const firstYear = new Map();
function noteYear(ticker, year) {
  if (!Number.isFinite(year)) return;
  const current = firstYear.get(ticker);
  if (current === undefined || year < current) firstYear.set(ticker, year);
}

const curated = JSON.parse(readFileSync(CURATED, 'utf8'));
const curatedTickers = new Set();
for (const question of curated) {
  const ticker = question.ticker.toUpperCase();
  curatedTickers.add(ticker);
  noteYear(ticker, Number(question.year));
}

if (existsSync(QUIZ_DIR)) {
  for (const file of readdirSync(QUIZ_DIR)) {
    if (!file.endsWith('.json') || file === 'all-generated-questions.json') continue;
    const data = JSON.parse(readFileSync(join(QUIZ_DIR, file), 'utf8'));
    for (const question of data?.questions || []) {
      noteYear(question.ticker.toUpperCase(), Number(question.year));
    }
  }
}

const stocks = JSON.parse(readFileSync(STOCKS, 'utf8'));
const playable = new Set(JSON.parse(readFileSync(PLAYABLE, 'utf8')).map((t) => t.toUpperCase()));
const wanted = new Set([...playable, ...curatedTickers]);
const targets = stocks.filter((stock) => {
  const ticker = stock.ticker.toUpperCase();
  if (!wanted.has(ticker)) return false;
  if (ONLY) return ONLY.has(ticker);
  return true;
});

mkdirSync(OUT_DIR, { recursive: true });

let index = 0;
let built = 0;
let skipped = 0;
const failures = [];
const started = Date.now();

async function worker() {
  while (index < targets.length) {
    const stock = targets[index];
    index += 1;
    const ticker = stock.ticker.toUpperCase();
    const key = fileKey(ticker);
    const outPath = join(OUT_DIR, `${key}.json`);
    if (!FORCE && existsSync(outPath)) continue;

    const preferLong = curatedTickers.has(ticker);
    let payload = null;
    for (const symbol of symbolFor(stock)) {
      payload = await fetchChart(symbol, preferLong);
      if (payload) break;
    }
    if (!payload) {
      failures.push(ticker);
      continue;
    }

    const fromYear = (firstYear.get(ticker) ?? 2014) - 1;
    const points = payload.points
      .filter((p) => p.y >= fromYear && p.y <= 2100)
      .map((p) => [p.y * 100 + p.m, p.close]);
    if (points.length < 6) {
      skipped += 1;
      failures.push(ticker);
      continue;
    }

    writeFileSync(
      outPath,
      `${JSON.stringify({
        ticker: stock.ticker,
        symbol: payload.symbol,
        currency: payload.currency,
        points,
      })}\n`
    );
    built += 1;
  }
}

const CONCURRENCY = 4;
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

console.log(
  `Wrote ${built} price series (${skipped} too short, ${failures.length} without data) in ${((Date.now() - started) / 1000).toFixed(0)}s`
);
if (failures.length) console.log(`No chart: ${failures.slice(0, 60).join(', ')}`);
