// Pages Function: GET /api/questions
// Serves the curated question bank from D1 so content can be updated without
// rebuilding the client bundle. Supports ?level= and ?ticker= filters.

const LEVELS = new Set([
  'easy',
  'medium',
  'hard',
  'beginner',
  'intermediate',
  'expert',
  'master',
]);
const BANK_LEVELS = {
  beginner: 'easy',
  intermediate: 'medium',
  expert: 'hard',
  master: 'hard',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });
}

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const level = (params.get('level') || '').toLowerCase();
  const ticker = (params.get('ticker') || '').toUpperCase();

  if (level && !LEVELS.has(level)) return json({ error: 'Invalid level' }, 400);

  const clauses = [];
  const binds = [];
  if (level) {
    clauses.push('q.difficulty = ?');
    binds.push(BANK_LEVELS[level] || level);
  }
  if (ticker) {
    clauses.push('q.ticker = ?');
    binds.push(ticker);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  let rows;
  try {
    rows = await env.DB.prepare(
      `SELECT q.id, q.stock_name, q.ticker, q.year, q.period, q.situation,
              q.question, q.note, q.difficulty,
              o.option_letter, o.option_text, o.is_correct
       FROM questions q
       JOIN question_options o ON o.question_id = q.id
       ${where}
       ORDER BY q.year, q.ticker, o.option_letter`
    )
      .bind(...binds)
      .all();
  } catch (error) {
    return json({ error: 'Question bank unavailable' }, 503);
  }

  const byId = new Map();
  for (const row of rows.results || []) {
    let question = byId.get(row.id);
    if (!question) {
      question = {
        id: row.id,
        stock_name: row.stock_name,
        ticker: row.ticker,
        year: row.year,
        period: row.period,
        situation: row.situation,
        question: row.question,
        note: row.note,
        difficulty: row.difficulty,
        options: [],
      };
      byId.set(row.id, question);
    }
    question.options.push({ text: row.option_text, correct: Boolean(row.is_correct) });
  }

  return json({ questions: [...byId.values()] });
}
