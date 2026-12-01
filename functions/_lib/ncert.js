// Shared helpers for the Finance Quest question APIs.

export const SUBJECTS = {
  1: 'Economics',
  2: 'Business Studies',
  3: 'Accountancy',
};

// Class 12 commerce is the minimum and only level; age is not part of the app.
export const QUIZ_CLASS = 12;

// Five core finance fundamentals. Detailed source topics are grouped inside
// these, so players see the core rather than a long list of textbook chapters.
export const CORE_FUNDAMENTALS = [
  {
    slug: 'accountancy',
    label: 'Accountancy',
    subject: 'Accountancy',
    topics: null, // every Accountancy topic belongs here
  },
  {
    slug: 'money-and-banking',
    label: 'Money & Banking',
    subject: 'Economics',
    topics: ['money and banking'],
  },
  {
    slug: 'government-budget-and-open-economy',
    label: 'Government Budget & Open Economy',
    subject: 'Economics',
    topics: ['government budget and the economy', 'open economy macroeconomics'],
  },
  {
    slug: 'financial-management',
    label: 'Financial Management',
    subject: 'Business Studies',
    topics: ['financial management'],
  },
  {
    slug: 'financial-markets',
    label: 'Financial Markets',
    subject: 'Business Studies',
    topics: ['financial markets'],
  },
];

const LEGACY_FUNDAMENTALS = {
  '12-accountancy-accounting-for-partnership-basic-concepts': 'accountancy',
  '12-accountancy-accounting-for-share-capital-and-debentures': 'accountancy',
  '12-accountancy-analysis-of-financial-statements-and-accounting-ratios': 'accountancy',
  '12-accountancy-cash-flow-statement': 'accountancy',
  '12-accountancy-computerised-accounting-system': 'accountancy',
  '12-accountancy-dissolution-of-a-partnership-firm': 'accountancy',
  '12-accountancy-reconstitution-of-a-partnership-firm-admission-retirement-and-dea': 'accountancy',
  '12-economics-money-and-banking': 'money-and-banking',
  '12-economics-government-budget-and-the-economy': 'government-budget-and-open-economy',
  '12-economics-open-economy-macroeconomics': 'government-budget-and-open-economy',
  '12-business-studies-financial-management': 'financial-management',
  '12-business-studies-financial-markets': 'financial-markets',
};

export function fundamentalForQuestion(row) {
  if (String(row.subject || '').toLowerCase() === 'accountancy') return 'accountancy';
  const topic = String(row.topic || '').trim().toLowerCase();
  const match = CORE_FUNDAMENTALS.find((item) => item.topics?.includes(topic));
  return match?.slug || LEGACY_FUNDAMENTALS[String(row.topic_slug || '')] || 'accountancy';
}

export function normalizeFundamentalSlug(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (CORE_FUNDAMENTALS.some((item) => item.slug === value)) return value;
  return LEGACY_FUNDAMENTALS[value] || value;
}

export function fundamentalLabel(raw) {
  const slug = normalizeFundamentalSlug(raw);
  return CORE_FUNDAMENTALS.find((item) => item.slug === slug)?.label || raw;
}

// Certificate grades are earned from accuracy, not fixed by the level.
const PERFORMANCE_GRADES = [
  { id: 'master', min: 90 },
  { id: 'expert', min: 70 },
  { id: 'intermediate', min: 55 },
  { id: 'beginner', min: 40 },
];

export function performanceGrade(accuracy) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  return PERFORMANCE_GRADES.find((grade) => pct >= grade.min)?.id || 'not-passed';
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  });
}

export function normalizeClass() {
  return QUIZ_CLASS;
}

export function normalizeRoundSize(raw) {
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value)) return 10;
  return Math.min(20, Math.max(10, value));
}

export function isValidUserId(value) {
  return typeof value === 'string' && /^[a-f0-9-]{36}$/i.test(value);
}

export function isSameOrigin(request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}

export function parseTopics(raw) {
  if (!Array.isArray(raw) && typeof raw !== 'string') return [];
  const parts = Array.isArray(raw) ? raw : raw.split(',');
  const seen = new Set();
  return parts
    .flatMap((part) => String(part || '').split(','))
    .map((part) => part.trim().toLowerCase())
    .filter((part) => {
      if (!part || seen.has(part)) return false;
      seen.add(part);
      return true;
    })
    .slice(0, 60);
}

export async function currentCycle(env, userId, cls) {
  const row = await env.DB.prepare(
    'SELECT cycle, cycle_started_at FROM ncert_user_cycles WHERE user_id = ? AND class = ?'
  )
    .bind(userId, cls)
    .first();
  if (row) return Number(row.cycle) || 1;

  const cycle = 1;
  const now = new Date().toISOString();
  await env.DB.prepare(
    'INSERT OR IGNORE INTO ncert_user_cycles (user_id, class, cycle, cycle_started_at) VALUES (?, ?, ?, ?)'
  )
    .bind(userId, cls, cycle, now)
    .run();
  return cycle;
}

export function shapeQuestion(row) {
  return {
    id: row.id,
    class: Number(row.class),
    subject_id: Number(row.subject_id),
    subject: row.subject,
    fundamental: fundamentalForQuestion(row),
    topic: row.topic,
    question: row.question,
    options: [row.option_a, row.option_b, row.option_c, row.option_d],
    source: {
      name: row.source_name,
      url: row.source_url,
      license: row.source_license || null,
    },
  };
}

export function shuffleWithSeed(items, seed) {
  let state = seed >>> 0 || 1;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function randomSeed() {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return bytes[0] >>> 0;
}
