// Full structural audit of the published question bank.
// Run with: bun scripts/audit-questions.mjs

const FUNDAMENTALS = new Set([
  'accountancy',
  'money-and-banking',
  'government-budget-and-open-economy',
  'financial-management',
  'financial-markets',
]);

const CONTEXT_DEPENDENT =
  /\b(same data|question above|previous question|as shown above)\b/i;
const SELF_REFERENTIAL_OPTION = /\babove\b|^(none|both|either)\b/i;
const CJK = /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;
const HTML = /<[a-z][\s\S]*>/i;

const data = await Bun.file(new URL('../db/seed-ncert.json', import.meta.url)).json();
const questions = data.questions || [];
const issues = [];
const warnings = [];

const fail = (q, label, detail) =>
  issues.push(`${q?.id || 'unknown'} | ${label} | ${detail} | ${q?.question || ''}`);
const warn = (q, label, detail) =>
  warnings.push(`${q?.id || 'unknown'} | ${label} | ${detail} | ${q?.question || ''}`);

const ids = new Set();
const texts = new Map();

for (const q of questions) {
  const options = [q.option_a, q.option_b, q.option_c, q.option_d];

  if (q.class !== 12) fail(q, 'class', String(q.class));
  if (!FUNDAMENTALS.has(q.topic_slug)) fail(q, 'fundamental', q.topic_slug);
  if (!/^[a-f0-9]{16}$/.test(q.id || '')) fail(q, 'id', q.id);
  if (ids.has(q.id)) fail(q, 'id-duplicate', q.id);
  ids.add(q.id);

  const question = String(q.question || '').trim();
  if (question.length < 8) fail(q, 'question-too-short', String(question.length));
  if (CONTEXT_DEPENDENT.test(question)) fail(q, 'question-context-dependent', question);
  if (CJK.test(question)) fail(q, 'question-cjk', question);
  if (HTML.test(question)) fail(q, 'question-html', question);
  const normalized = question.toLowerCase().replace(/\s+/g, ' ');
  if (texts.has(normalized)) fail(q, 'question-duplicate', `also ${texts.get(normalized)}`);
  texts.set(normalized, q.id);

  if (options.length !== 4) fail(q, 'options-count', String(options.length));
  const normalizedOptions = options.map((option) => String(option || '').trim().toLowerCase());
  if (normalizedOptions.some((option) => !option)) fail(q, 'option-empty', JSON.stringify(options));
  if (new Set(normalizedOptions).size !== 4) fail(q, 'options-duplicate', JSON.stringify(options));
  for (const option of options) {
    const value = String(option || '').trim();
    if (value.length > 220) fail(q, 'option-too-long', String(value.length));
    if (SELF_REFERENTIAL_OPTION.test(value)) fail(q, 'option-self-referential', value);
    if (CJK.test(value)) fail(q, 'option-cjk', value);
    if (HTML.test(value)) fail(q, 'option-html', value);
  }

  const correctIndex = Number(q.correct_index);
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
    fail(q, 'correct-index', String(q.correct_index));
    continue;
  }
  const correctText = String(options[correctIndex] || '').trim();
  const explanation = String(q.explanation || '').trim();
  if (explanation.length < 10) fail(q, 'explanation-empty', explanation);
  if (CJK.test(explanation)) fail(q, 'explanation-cjk', explanation);
  if (HTML.test(explanation)) fail(q, 'explanation-html', explanation);

  const isGenerated = explanation.startsWith('The correct answer is "');
  if (isGenerated && !explanation.startsWith(`The correct answer is "${correctText}".`)) {
    fail(q, 'explanation-answer-mismatch', `${correctText} != ${explanation.slice(0, 90)}`);
  }
  if (!isGenerated && !explanation.toLowerCase().includes(correctText.toLowerCase())) {
    const tokens = correctText
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length > 3);
    const overlap = tokens.filter((token) => explanation.toLowerCase().includes(token)).length;
    if (tokens.length && overlap / tokens.length < 0.34) {
      warn(q, 'explanation-review', `answer "${correctText}" only ${overlap}/${tokens.length} tokens in explanation`);
    }
  }

  if (!q.source_name) fail(q, 'source-name', '');
  if (!/^https:\/\//.test(q.source_url || '')) fail(q, 'source-url', q.source_url);
  if (!q.source_license) fail(q, 'source-license', '');
}

const byFundamental = {};
const bySource = {};
for (const q of questions) {
  byFundamental[q.topic_slug] = (byFundamental[q.topic_slug] || 0) + 1;
  bySource[q.source_name] = (bySource[q.source_name] || 0) + 1;
}

console.log(`Questions audited: ${questions.length}`);
console.log('By fundamental:', JSON.stringify(byFundamental));
console.log('By source:', JSON.stringify(bySource));
console.log(`STRUCTURAL ISSUES: ${issues.length}`);
for (const issue of issues.slice(0, 60)) console.log('  ISSUE', issue);
console.log(`REVIEW WARNINGS: ${warnings.length}`);
for (const warning of warnings.slice(0, 25)) console.log('  WARN', warning);

if (issues.length) process.exit(1);
