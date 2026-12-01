// GET /api/ncert/result?round=<id>&user=<id>
// Returns a previously graded round so a refreshed results page stays in sync
// with the database.

import { isValidUserId, json } from '../../_lib/ncert';

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const roundId = params.get('round') || '';
  const userId = params.get('user') || '';
  if (!roundId || !isValidUserId(userId)) return json({ error: 'Invalid request' }, 400);

  try {
    const row = await env.DB.prepare('SELECT * FROM ncert_round_results WHERE round_id = ?')
      .bind(roundId)
      .first();
    if (!row) return json({ error: 'Result not found' }, 404);
    if (row.user_id !== userId) return json({ error: 'Result belongs to another player' }, 403);
    return json({
      result: {
        round_id: row.round_id,
        user_id: row.user_id,
        class: Number(row.class),
        level: row.level,
        correct: Number(row.correct),
        total: Number(row.total),
        accuracy: Number(row.accuracy),
        duration_seconds: row.duration_seconds == null ? null : Number(row.duration_seconds),
        cycle: Number(row.cycle),
        cycle_completed: Boolean(row.cycle_completed),
        cycle_reset: Boolean(row.cycle_reset),
        answers: JSON.parse(row.answers_json || '[]'),
      },
    });
  } catch {
    return json({ error: 'Result unavailable' }, 503);
  }
}
