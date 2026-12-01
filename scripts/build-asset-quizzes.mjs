/**
 * Builds a playable round for listed assets with enough real price history
 * and no hand-written questions. Short-history tickers are skipped so every
 * playable question has a completed swing and a measured follow-through.
 *
 * Each round is derived from that asset's own monthly closes (Yahoo Finance,
 * last 25 years): the largest drawdowns and run-ups become "what did you do
 * next?" questions, and the answer is whatever actually happened over the
 * following twelve months. No cause or news is invented — the situation text
 * only states the measured price move.
 *
 * Output: public/quiz-data/<SANITISED_TICKER>.json
 * Usage:  node scripts/build-asset-quizzes.mjs [--force] [--only=TMUS,ADS.DE] [--include-curated]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STOCKS = resolve(ROOT, 'src/data/stocks.json');
const CURATED = resolve(ROOT, 'src/data/questions.json');
const OUT_DIR = resolve(ROOT, 'public/quiz-data');
const CACHE_DIR = resolve(ROOT, '.quiz-cache');

const FORCE = process.argv.includes('--force');
const INCLUDE_CURATED = process.argv.includes('--include-curated');
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const ONLY = onlyArg ? new Set(onlyArg.split('=')[1].split(',').map((s) => s.toUpperCase())) : null;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const JAPAN = { TM: '7203.T', SONY: '6758.T', NTDOY: '7974.T' };

function symbolFor(stock) {
  const ticker = stock.ticker;
  if (stock.region === 'US') return [ticker.replace(/\./g, '-')]; // BRK.B -> BRK-B
  if (stock.region === 'India') return [`${ticker}.NS`, `${ticker}.BO`];
  if (stock.region === 'Japan') return [JAPAN[ticker] || `${ticker}.T`];
  return [ticker];
}

const fileKey = (ticker) => ticker.replace(/[^A-Za-z0-9]/g, '_').toUpperCase();

async function fetchChart(symbol) {
  const cache = join(CACHE_DIR, `${fileKey(symbol)}.json`);
  if (existsSync(cache)) return JSON.parse(readFileSync(cache, 'utf8'));

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=15y&interval=1mo`;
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
      // Need enough real monthly closes to find a completed swing and still
      // measure what happened afterwards. Short histories do not make a good question.
      if (points.length < 24) return null;
      const payload = { symbol, currency: result.meta?.currency || '', points };
      mkdirSync(CACHE_DIR, { recursive: true });
      writeFileSync(cache, JSON.stringify(payload));
      return payload;
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  return null;
}

const pct = (v) => Math.round(v * 100);
const label = (p) => `${MONTHS[p.m - 1]} ${p.y}`;
const money = (currency, value) => {
  const digits = value >= 1000 ? 0 : value >= 10 ? 2 : 3;
  return `${currency ? `${currency} ` : ''}${value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  })}`;
};

/**
 * Finds completed swings: a peak, a trough at least `minDrop` below it, and
 * enough months after the trough to measure the following year.
 */
function swings(points, { minDrop = 0.12, direction = 'down', gap = 8 } = {}) {
  const found = [];
  const n = points.length;
  for (let i = 12; i < n - 2; i += 1) {
    const windowStart = Math.max(0, i - 36);
    let ref = points[windowStart];
    for (let k = windowStart; k <= i; k += 1) {
      const better = direction === 'down' ? points[k].close > ref.close : points[k].close < ref.close;
      if (better) ref = points[k];
    }
    const move = direction === 'down' ? points[i].close / ref.close - 1 : points[i].close / ref.close - 1;
    const magnitude = Math.abs(move);
    if (magnitude < minDrop) continue;

    // Only keep the extreme point of a run, not every month inside it.
    const next = points[Math.min(n - 1, i + 1)];
    const betterNext = direction === 'down'
      ? points[i].close <= next.close
      : points[i].close >= next.close;
    if (!betterNext) continue;

    if (found.length && Math.abs(found[found.length - 1].index - i) < gap) {
      const prev = found[found.length - 1];
      if (magnitude > prev.magnitude) {
        found.pop();
      } else {
        continue;
      }
    }
    found.push({
      index: i,
      ref,
      point: points[i],
      magnitude,
      move,
    });
  }
  return found;
}

function questionFromSwing(stock, swing, points, currency, difficulty, kind, seq) {
  const { ref, point } = swing;
  // A full year of aftermath when the series allows it, six months otherwise.
  const horizon = points.length - swing.index >= 9 ? 12 : 6;
  const forwardIdx = Math.min(points.length - 1, swing.index + horizon);
  if (forwardIdx <= swing.index + 3) return null;
  const forward = points[forwardIdx];
  const horizonLabel = horizon === 12 ? 'twelve months' : 'six months';
  const forwardReturn = forward.close / point.close - 1;
  const name = stock.name;
  const down = kind === 'drawdown';
  const magnitude = pct(swing.magnitude);
  const fwd = pct(forwardReturn);

  const situation = down
    ? `Between ${label(ref)} and ${label(point)}, ${name} fell ${magnitude}%, from ${money(currency, ref.close)} to ${money(currency, point.close)}. This is the price history only: no forecast, no news headline, just a stock that has already been sold down hard.`
    : `From ${label(ref)} to ${label(point)}, ${name} ran up ${magnitude}%, from ${money(currency, ref.close)} to ${money(currency, point.close)}. The move is already in the books — no forecast, no news headline, just the price it actually traded.`;

  const question = down
    ? "What's your move: do you buy the dip, or wait for the bottom?"
    : "What's your move: do you invest now, or wait for it to come down?";

  const note = `${name} moved ${fwd > 0 ? '+' : ''}${fwd}% over the following ${horizonLabel}, from ${money(currency, point.close)} to ${money(currency, forward.close)}.`;

  let correctIndex;
  if (down) {
    correctIndex = forwardReturn >= 0.15 ? 0 : forwardReturn >= 0.05 ? 1 : forwardReturn > -0.05 ? 2 : 3;
  } else {
    correctIndex = forwardReturn >= 0.08 ? 0 : forwardReturn > -0.05 ? 2 : 1;
  }

  const labels = down
    ? ['Buy the dip', 'Wait for the bottom', 'Stay on sidelines', 'Sell to cut losses']
    : ['Invest now', 'Wait for it to come down', 'Stay on sidelines', 'Take profits'];
  const options = labels.map((text, index) => ({ text, correct: index === correctIndex }));

  return {
    id: `gen-${fileKey(stock.ticker).toLowerCase()}-${difficulty}-${seq}`,
    stock_name: name,
    ticker: stock.ticker,
    year: ref.y,
    period: down ? 'sharp selloff' : 'strong rally',
    situation,
    question,
    note,
    difficulty,
    options,
    // Exact months the situation describes, as YYYYMM codes. The situation
    // chart draws this window and never the aftermath, so it cannot give the
    // answer away.
    chart: { start: ref.y * 100 + ref.m, end: point.y * 100 + point.m },
  };
}

const LEVELS = {
  easy: { down: { min: 0.35 }, up: { min: 0.6 } },
  medium: { down: { min: 0.2, max: 0.35 }, up: { min: 0.3, max: 0.6 } },
  hard: { down: { min: 0.12, max: 0.2 }, up: { min: 0.15, max: 0.3 } },
};

// Only recent, real trading history: some tickers carry back-filled pre-IPO
// prices that never actually traded, so anything before 2014 is dropped.
const HISTORY_START_YEAR = 2014;

function buildQuestions(stock, payload) {
  const points = payload.points.filter((p) => p.y >= HISTORY_START_YEAR);
  if (points.length < 14) return [];
  const currency = payload.currency;
  const questions = [];
  let seq = 0;

  for (const [difficulty, bands] of Object.entries(LEVELS)) {
    const downs = swings(points, { minDrop: bands.down.min, direction: 'down' })
      .filter((s) => !bands.down.max || s.magnitude <= bands.down.max)
      .sort((a, b) => b.magnitude - a.magnitude)
      .slice(0, 5);
    const ups = swings(points, { minDrop: bands.up.min, direction: 'up' })
      .filter((s) => !bands.up.max || s.magnitude <= bands.up.max)
      .sort((a, b) => b.magnitude - a.magnitude)
      .slice(0, 5);

    for (const swing of downs) {
      const q = questionFromSwing(stock, swing, points, currency, difficulty, 'drawdown', seq);
      if (q) {
        questions.push(q);
        seq += 1;
      }
    }
    for (const swing of ups) {
      const q = questionFromSwing(stock, swing, points, currency, difficulty, 'rally', seq);
      if (q) {
        questions.push(q);
        seq += 1;
      }
    }
  }

  return questions;
}

const stocks = JSON.parse(readFileSync(STOCKS, 'utf8'));
const curated = new Set(JSON.parse(readFileSync(CURATED, 'utf8')).map((q) => q.ticker.toUpperCase()));
const targets = stocks.filter((s) => {
  if (curated.has(s.ticker.toUpperCase()) && !INCLUDE_CURATED) return false;
  if (ONLY) return ONLY.has(s.ticker.toUpperCase());
  return true;
});

mkdirSync(OUT_DIR, { recursive: true });

let index = 0;
let built = 0;
let empty = 0;
const failures = [];
const started = Date.now();

async function worker() {
  while (index < targets.length) {
    const stock = targets[index];
    index += 1;
    const key = fileKey(stock.ticker);
    const outPath = join(OUT_DIR, `${key}.json`);
    if (!FORCE && existsSync(outPath)) {
      built += 1;
      continue;
    }

    let payload = null;
    for (const symbol of symbolFor(stock)) {
      payload = await fetchChart(symbol);
      if (payload) break;
    }
    if (!payload) {
      failures.push(stock.ticker);
      continue;
    }

    const questions = buildQuestions(stock, payload);
    if (!questions.length) {
      empty += 1;
      failures.push(stock.ticker);
      continue;
    }

    writeFileSync(outPath, `${JSON.stringify({
      ticker: stock.ticker,
      name: stock.name,
      symbol: payload.symbol,
      currency: payload.currency,
      generated: new Date().toISOString().slice(0, 10),
      questions,
    }, null, 2)}\n`);
    built += 1;

    if (built % 100 === 0) {
      console.log(`  ${built}/${targets.length} written, ${failures.length} without data…`);
    }
  }
}

const CONCURRENCY = 4;
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

console.log(`Built ${built} asset quizzes (${empty} had too little data, ${failures.length} unavailable) in ${((Date.now() - started) / 1000).toFixed(0)}s`);
if (failures.length) console.log(`No round: ${failures.slice(0, 60).join(', ')}`);

// One combined bank lets "choose many assets" mix from any number of picks
// with a single request instead of one request per asset.
if (!ONLY) {
  const combined = [];
  for (const file of readdirSync(OUT_DIR)) {
    if (!file.endsWith('.json') || file === 'all-generated-questions.json') continue;
    const data = JSON.parse(readFileSync(join(OUT_DIR, file), 'utf8'));
    if (Array.isArray(data?.questions)) combined.push(...data.questions);
  }
  writeFileSync(
    join(OUT_DIR, 'all-generated-questions.json'),
    `${JSON.stringify({ questions: combined })}\n`
  );
  console.log(`Wrote combined generated bank: ${combined.length} questions`);
}
