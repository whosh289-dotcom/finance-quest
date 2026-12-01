// GET /api/ncert/topics?user=<uuid>
// Lists the five core Class 12 commerce fundamentals. Age and other classes
// are not supported; the level is always Class 12.

import {
  CORE_FUNDAMENTALS,
  currentCycle,
  fundamentalForQuestion,
  json,
  normalizeClass,
} from '../../_lib/ncert';

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const cls = normalizeClass();
  const userId = params.get('user');

  let rows;
  try {
    rows = await env.DB.prepare(
      `SELECT topic_slug, topic, subject_id, subject, COUNT(*) AS question_count
       FROM ncert_questions
       WHERE class = ?
       GROUP BY topic_slug, topic, subject_id, subject
       ORDER BY subject_id, topic`
    )
      .bind(cls)
      .all();
  } catch {
    return json({ error: 'Finance question bank unavailable' }, 503);
  }

  const groups = new Map(
    CORE_FUNDAMENTALS.map((item) => [
      item.slug,
      {
        slug: item.slug,
        label: item.label,
        subject: item.subject,
        question_count: 0,
      },
    ])
  );
  for (const row of rows.results || []) {
    const group = groups.get(fundamentalForQuestion(row));
    if (group) group.question_count += Number(row.question_count) || 0;
  }

  let cycle = 1;
  let covered = 0;
  let total = 0;
  if (userId) {
    try {
      cycle = await currentCycle(env, userId, cls);
      const totals = await env.DB.prepare(
        'SELECT COUNT(*) AS n FROM ncert_questions WHERE class = ?'
      )
        .bind(cls)
        .first();
      const used = await env.DB.prepare(
        `SELECT COUNT(*) AS n FROM ncert_question_usage
         WHERE user_id = ? AND class = ? AND cycle = ? AND correct = 1`
      )
        .bind(userId, cls, cycle)
        .first();
      total = Number(totals?.n) || 0;
      covered = Number(used?.n) || 0;
    } catch {
      // Cycle info is supplementary; the topic list still works without it.
    }
  }

  return json({
    class: cls,
    cycle,
    covered,
    total,
    topics: CORE_FUNDAMENTALS.map((item) => groups.get(item.slug)).filter(
      (item) => item.question_count > 0
    ),
  });
}
