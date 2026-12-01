// Imports CLASS 12 COMMERCE finance questions into Finance Quest's D1 seed format.
//
// Every question comes from an external source with an explicit reuse licence.
// Nothing is authored locally; this script only normalises shape, resolves the
// correct option, groups questions into the five finance fundamentals and
// records attribution/licence metadata.
//
// Sources:
//  1. OpenStax, Principles of Accounting, Volume 1: Financial Accounting —
//     CC BY-NC-SA 4.0. Multiple-choice items and the published answer key are
//     extracted from the free PDF. The extracted rows live in scripts/data.
//  2. Final Accounts Quiz GSEB by V. — MIT License. Class 12 final-accounts
//     MCQs stored in the repository's questions.json.
//  3. DECA Finance Cluster question bank by Maya! — MIT License.
//  4. ECO120 macro revision MCQs by Shanyu Zhang — MIT License.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');

const OPENSTAX_FILE = resolve(HERE, 'data/openstax-accounting.json');
const GSEB_RAW =
  'https://raw.githubusercontent.com/Ved-mangukiya/Final-Accounts-Quiz-GSEB/main/questions.json';
const DECA_RAW =
  'https://raw.githubusercontent.com/mayalh22/deca-finance-cluster/main/questions.js';
const ECO_RAW =
  'https://raw.githubusercontent.com/shanyuzhang/eco120-macro-revision/main/mcq-drill.html';

const MIT_URL = 'https://opensource.org/licenses/MIT';

const SOURCES = {
  openstax: {
    key: 'openstax-accounting',
    name: 'OpenStax — Principles of Accounting, Volume 1: Financial Accounting',
    url: 'https://openstax.org/details/books/principles-financial-accounting',
    license:
      'CC BY-NC-SA 4.0; © OpenStax; Access for free at https://openstax.org/books/principles-financial-accounting/pages/1-why-it-matters; https://creativecommons.org/licenses/by-nc-sa/4.0/; question text and answer key from the free OpenStax PDF, reformatted into four-option quiz items',
  },
  gseb: {
    key: 'gseb-final-accounts',
    name: 'Final Accounts Quiz GSEB by V.',
    url: 'https://github.com/Ved-mangukiya/Final-Accounts-Quiz-GSEB',
    license: `MIT License; Copyright (c) 2025 V.; ${MIT_URL}`,
  },
  deca: {
    key: 'deca-finance-cluster',
    name: 'DECA Finance Cluster question bank by Maya!',
    url: 'https://github.com/mayalh22/deca-finance-cluster',
    license: `MIT License; Copyright (c) 2026 Maya!; ${MIT_URL}`,
  },
  eco120: {
    key: 'eco120-macro-revision',
    name: 'ECO120 macro revision MCQs by Shanyu Zhang',
    url: 'https://github.com/shanyuzhang/eco120-macro-revision/blob/main/mcq-drill.html',
    license: `MIT License; Copyright (c) 2026 Shanyu Zhang; ${MIT_URL}`,
  },
};

const BUCKETS = {
  accountancy: {
    subjectId: 3,
    subject: 'Accountancy',
    topic: 'Financial Accounting',
    slug: 'accountancy',
  },
  money: {
    subjectId: 1,
    subject: 'Economics',
    topic: 'money and banking',
    slug: 'money-and-banking',
  },
  government: {
    subjectId: 1,
    subject: 'Economics',
    topic: 'government budget and the economy',
    slug: 'government-budget-and-open-economy',
  },
  open: {
    subjectId: 1,
    subject: 'Economics',
    topic: 'open economy macroeconomics',
    slug: 'government-budget-and-open-economy',
  },
  management: {
    subjectId: 2,
    subject: 'Business Studies',
    topic: 'financial management',
    slug: 'financial-management',
  },
  markets: {
    subjectId: 2,
    subject: 'Business Studies',
    topic: 'financial markets',
    slug: 'financial-markets',
  },
};

// Keyword weights select the closest of the five user-facing fundamentals.
// All source questions remain verbatim; only the grouping is automated.
const DECA_KEYWORDS = {
  accountancy: [
    ['financial statement', 4],
    ['balance sheet', 4],
    ['income statement', 4],
    ['cash flow statement', 4],
    ['accounting', 3],
    ['accountant', 3],
    ['journal', 3],
    ['ledger', 3],
    ['audit', 3],
    ['gaap', 3],
    ['cost accounting', 3],
    ['managerial accounting', 3],
    ['accounts payable', 3],
    ['accounts receivable', 3],
    ['depreciation', 2],
    ['liabilities', 2],
    ['equity', 2],
    ['revenue', 2],
    ['expenses', 2],
    ['trial balance', 3],
  ],
  money: [
    ['bank', 3],
    ['banking', 3],
    ['savings', 3],
    ['loan', 3],
    ['deposit', 3],
    ['credit union', 3],
    ['money supply', 4],
    ['central bank', 4],
    ['federal reserve', 4],
    ['monetary', 4],
    ['currency', 3],
    ['inflation', 3],
    ['debit card', 3],
    ['interest', 2],
    ['financial institution', 2],
  ],
  government: [
    ['government', 3],
    ['tax', 3],
    ['fiscal', 4],
    ['deficit', 4],
    ['surplus', 3],
    ['tariff', 4],
    ['import', 3],
    ['export', 3],
    ['exchange rate', 4],
    ['gdp', 4],
    ['unemployment', 3],
    ['recession', 3],
    ['trade', 2],
    ['international', 3],
    ['globalization', 4],
    ['regulation', 2],
    ['compliance', 2],
  ],
  management: [
    ['capital budgeting', 4],
    ['working capital', 4],
    ['cash flow', 3],
    ['forecast', 3],
    ['financial planning', 4],
    ['wacc', 4],
    ['cost of capital', 4],
    ['dividend', 3],
    ['leverage', 3],
    ['net present value', 4],
    ['internal rate of return', 4],
    ['payback', 3],
    ['risk management', 3],
    ['enterprise risk', 3],
    ['budget', 3],
    ['profit', 2],
    ['capital structure', 4],
    ['financial manager', 3],
  ],
  markets: [
    ['stock market', 5],
    ['bond market', 5],
    ['capital market', 5],
    ['money market', 5],
    ['financial market', 5],
    ['securities', 4],
    ['portfolio', 4],
    ['mutual fund', 4],
    ['broker', 4],
    ['nasdaq', 4],
    ['nyse', 4],
    ['commodity', 4],
    ['derivative', 4],
    ['stock', 3],
    ['bond', 3],
    ['trader', 3],
    ['yield', 3],
    ['insurance', 2],
    ['investment', 2],
    ['share', 2],
  ],
};

// Questions that depend on a previous question, table or chart are not
// standalone MCQs, so they are excluded from the rotating quiz bank.
const CONTEXT_DEPENDENT_MARKERS = [
  /\bsame data\b/i,
  /\b(?:above|given|following) (?:data|information|table|graph)\b/i,
  /\b(?:from|in) the (?:above|previous) question\b/i,
  /\bquestion above\b/i,
  /\bas (?:shown|stated) above\b/i,
  /\brefer to the (?:table|graph|passage)\b/i,
  /\baccording to the (?:passage|table|graph|above)\b/i,
];

const OPEN_ECONOMY_MARKERS = [
  'tariff',
  'import',
  'export',
  'exchange rate',
  'trade',
  'international',
  'globalization',
  'foreign',
];

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function cleanText(value) {
  return String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashId(value) {
  let a = 2166136261;
  let b = 2166136261;
  const text = String(value);
  const reversed = [...text].reverse().join('');
  for (let i = 0; i < text.length; i += 1) {
    a ^= text.charCodeAt(i);
    a = Math.imul(a, 16777619);
    b ^= reversed.charCodeAt(i);
    b = Math.imul(b, 16777619);
  }
  return `${(a >>> 0).toString(16).padStart(8, '0')}${(b >>> 0)
    .toString(16)
    .padStart(8, '0')}`;
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      'user-agent': 'finance-quest-importer/3.0',
      accept: 'text/html,application/json,application/javascript;q=0.9,*/*;q=0.8',
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response.text();
}

function answerIndexFromText(answerText, options) {
  const normalized = normalizeText(answerText);
  const direct = options.findIndex((option) => normalizeText(option) === normalized);
  if (direct >= 0) return direct;

  const letter = String(answerText || '')
    .trim()
    .match(/^[\(\[]?([a-dA-D])[\)\].:]?(?:\s|$)/);
  if (letter) {
    const index = letter[1].toUpperCase().charCodeAt(0) - 65;
    if (index >= 0 && index < options.length) return index;
  }
  return -1;
}

function makeQuestion({
  text,
  options,
  correctIndex,
  explanation,
  bucketKey,
  topicOverride,
  source,
  keyExtra = '',
}) {
  const questionText = cleanText(text);
  const cleanOptions = options.map(cleanText);
  const bucket = BUCKETS[bucketKey];
  if (CONTEXT_DEPENDENT_MARKERS.some((marker) => marker.test(questionText))) return null;
  // Options like "Both of the above" or "None" are ambiguous when options are
  // shown one per row, so only keep questions with four self-contained choices.
  if (
    cleanOptions.some(
      (option) => /\babove\b/i.test(option) || /^(none|both|either)\b/i.test(option.trim())
    )
  ) {
    return null;
  }
  if (
    !questionText ||
    !bucket ||
    cleanOptions.length !== 4 ||
    cleanOptions.some((option) => !option) ||
    !Number.isInteger(correctIndex) ||
    correctIndex < 0 ||
    correctIndex > 3
  ) {
    return null;
  }

  const topic = topicOverride || bucket.topic;
  const correctText = cleanOptions[correctIndex];
  const cleanExplanation =
    cleanText(explanation) || `The correct answer is "${correctText}".`;

  return {
    id: hashId(
      `${source.key}:${keyExtra}:${bucket.slug}:${questionText}`
    ),
    class: 12,
    subject_id: bucket.subjectId,
    subject: bucket.subject,
    topic_slug: bucket.slug,
    topic,
    question: questionText,
    option_a: cleanOptions[0],
    option_b: cleanOptions[1],
    option_c: cleanOptions[2],
    option_d: cleanOptions[3],
    correct_index: correctIndex,
    explanation: cleanExplanation,
    source_name: source.name,
    source_url: source.url,
    source_license: source.license,
  };
}

function classifyDecaQuestion(item) {
  const text = `${item?.q || ''} ${item?.exp || ''}`.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const [key, keywords] of Object.entries(DECA_KEYWORDS)) {
    const score = keywords.reduce((total, [word, weight]) => {
      return text.includes(word) ? total + weight : total;
    }, 0);
    if (score > bestScore) {
      best = key;
      bestScore = score;
    }
  }
  if (bestScore < 3) return null;
  const openEconomy = OPEN_ECONOMY_MARKERS.some((word) => text.includes(word));
  return {
    bucketKey: best,
    topicOverride:
      best === 'government' && openEconomy
        ? BUCKETS.open.topic
        : BUCKETS[best].topic,
  };
}

async function importOpenStaxAccounting() {
  const rows = JSON.parse(await readFile(OPENSTAX_FILE, 'utf8'));
  return rows
    .map((row, index) =>
      makeQuestion({
        text: row.question,
        options: row.options,
        correctIndex: answerIndexFromText(row.answer, row.options),
        explanation: '',
        bucketKey: 'accountancy',
        source: SOURCES.openstax,
        keyExtra: `ch${row.chapter}-q${row.number}-${index}`,
      })
    )
    .filter(Boolean);
}

async function importGsebFinalAccounts() {
  const rows = JSON.parse(await fetchText(GSEB_RAW));
  return rows
    .map((row, index) => {
      const options = Array.isArray(row?.options) ? row.options : [];
      const correctIndex = answerIndexFromText(row?.answer, options);
      return makeQuestion({
        text: row?.question,
        options,
        correctIndex,
        explanation: '',
        bucketKey: 'accountancy',
        topicOverride: row?.category || BUCKETS.accountancy.topic,
        source: SOURCES.gseb,
        keyExtra: `q${index}`,
      });
    })
    .filter(Boolean);
}

async function importDecaFinance() {
  const code = await fetchText(DECA_RAW);
  const { ALL_QUESTIONS } = new Function(`${code}\nreturn { ALL_QUESTIONS };`)();
  const result = [];
  for (const [index, item] of ALL_QUESTIONS.entries()) {
    const classification = classifyDecaQuestion(item);
    if (!classification) continue;
    const options = Array.isArray(item?.opts) ? item.opts : [];
    const question = makeQuestion({
      text: item?.q,
      options,
      correctIndex: Number.isInteger(item?.ans) ? item.ans : -1,
      explanation: item?.exp,
      bucketKey: classification.bucketKey,
      topicOverride: classification.topicOverride,
      source: SOURCES.deca,
      keyExtra: `q${index}`,
    });
    if (question) result.push(question);
  }
  return result;
}

async function importEco120Macro() {
  const html = await fetchText(ECO_RAW);
  const match = html.match(/const QS=(\[[\s\S]*?\]);/);
  if (!match) throw new Error('ECO120 MCQ array not found');
  const rows = new Function(`return ${match[1]};`)();

  return rows
    .map((row, index) => {
      const options = Array.isArray(row?.o) ? row.o : [];
      const text = `${row?.b || ''} ${row?.q || ''}`.toLowerCase();
      let bucketKey = 'government';
      if (
        ['货币与银行', '利率与传导', 'is-mp', '通胀与菲利普斯'].some((marker) =>
          String(row?.b || '').includes(marker)
        )
      ) {
        bucketKey = 'money';
      } else if (
        ['国际贸易'].some((marker) => String(row?.b || '').includes(marker)) ||
        ['tariff', 'exchange rate', 'import', 'export', 'trade'].some((marker) =>
          text.includes(marker)
        )
      ) {
        bucketKey = 'open';
      }
      const correctText = options[Number(row?.a)];
      // Source references contain some Chinese lecture notes. Keep only the
      // English reference so explanations stay readable in the quiz UI.
      const sourceNote = cleanText(row?.s || '')
        .replace(/[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/[\s·|+]+$/g, '')
        .trim();
      const explanation = `The correct answer is "${correctText}".${
        sourceNote ? ` Source reference: ${sourceNote}.` : ''
      }`;
      return makeQuestion({
        text: row?.q,
        options,
        correctIndex: Number(row?.a),
        explanation,
        bucketKey,
        source: SOURCES.eco120,
        keyExtra: `q${index}`,
      });
    })
    .filter(Boolean);
}

console.log('Importing openly licensed Class 12 commerce finance questions…');
const [openstax, gseb, deca, eco120] = await Promise.all([
  importOpenStaxAccounting(),
  importGsebFinalAccounts(),
  importDecaFinance(),
  importEco120Macro(),
]);
console.log(`  OpenStax Financial Accounting (CC BY-NC-SA 4.0): ${openstax.length}`);
console.log(`  Final Accounts Quiz GSEB (MIT): ${gseb.length}`);
console.log(`  DECA Finance Cluster (MIT): ${deca.length}`);
console.log(`  ECO120 macro revision (MIT): ${eco120.length}`);

const seen = new Set();
const questions = [...openstax, ...gseb, ...deca, ...eco120].filter((question) => {
  const key = normalizeText(question.question);
  if (!key || seen.has(key)) return false;
  seen.add(key);
  return true;
});
if (!questions.length) throw new Error('Importer produced no questions');

const byClass = {};
const bySubject = {};
const byFundamental = {};
const bySource = {};
for (const question of questions) {
  byClass[question.class] = (byClass[question.class] || 0) + 1;
  bySubject[question.subject] = (bySubject[question.subject] || 0) + 1;
  byFundamental[question.topic_slug] = (byFundamental[question.topic_slug] || 0) + 1;
  bySource[question.source_name] = (bySource[question.source_name] || 0) + 1;
}

const outPath = resolve(ROOT, 'db/seed-ncert.json');
await mkdir(dirname(outPath), { recursive: true });
await writeFile(
  outPath,
  `${JSON.stringify(
    {
      generated_at: new Date().toISOString(),
      source: {
        name: 'Openly licensed Class 12 commerce finance question sources',
        page: 'https://finance-quest.pages.dev',
        sources: Object.values(SOURCES).map((source) => ({
          name: source.name,
          page: source.url,
          license: source.license,
        })),
      },
      totals: {
        questions: questions.length,
        by_class: byClass,
        by_subject: bySubject,
        by_fundamental: byFundamental,
        by_source: bySource,
      },
      questions,
    },
    null,
    2
  )}\n`
);

console.log(`Wrote ${questions.length} questions to ${outPath}`);
console.log(JSON.stringify(byFundamental));
console.log(JSON.stringify(bySource, null, 2));
