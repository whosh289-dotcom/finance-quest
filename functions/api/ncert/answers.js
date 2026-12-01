// POST /api/ncert/answers
// Grades a finished quiz round on the server, records per-user usage, advances
// the cycle when the full class bank has been covered correctly, and returns
// the explanations that the results page is allowed to show.

import {
  currentCycle,
  isSameOrigin,
  isValidUserId,
  json,
  normalizeClass,
  performanceGrade,
} from '../../_lib/ncert';

function shapeStoredResult(row) {
  return {
    round_id: row.round_id,
    user_id: row.user_id,
    class: Number(row.class),
    level: performanceGrade(row.accuracy),
    correct: Number(row.correct),
    total: Number(row.total),
    accuracy: Number(row.accuracy),
    duration_seconds: row.duration_seconds == null ? null : Number(row.duration_seconds),
    cycle: Number(row.cycle),
    cycle_completed: Boolean(row.cycle_completed),
    cycle_reset: Boolean(row.cycle_reset),
    answers: JSON.parse(row.answers_json || '[]'),
  };
}

export async function onRequestPost({ request, env }) {
  if (!isSameOrigin(request)) return json({ error: 'Cross-origin requests are not allowed' }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const userId = body?.user_id || '';
  const roundId = typeof body?.round_id === 'string' ? body.round_id.slice(0, 80) : '';
  const cls = normalizeClass();
  if (!isValidUserId(userId)) return json({ error: 'A valid player id is required' }, 400);
  if (!roundId) return json({ error: 'A round id is required' }, 400);

  const answers = Array.isArray(body?.answers) ? body.answers : [];
  if (!answers.length || answers.length > 200) return json({ error: 'Invalid answers' }, 400);

  const durationValue = Number(body?.duration_seconds);
  const durationSeconds =
    Number.isInteger(durationValue) && durationValue >= 1 && durationValue <= 24 * 60 * 60
      ? durationValue
      : null;

  try {
    const existing = await env.DB.prepare('SELECT * FROM ncert_round_results WHERE round_id = ?')
      .bind(roundId)
      .first();
    if (existing) {
      if (existing.user_id !== userId) return json({ error: 'Round belongs to another player' }, 403);
      return json({ result: shapeStoredResult(existing), reused: true });
    }

    const cycle = await currentCycle(env, userId, cls);
    const ids = [...new Set(answers.map((answer) => String(answer?.id || '')))].filter(Boolean);
    const placeholders = ids.map(() => '?').join(',');
    const questionRows = ids.length
      ? await env.DB.prepare(
          `SELECT * FROM ncert_questions WHERE class = ? AND id IN (${placeholders})`
        )
          .bind(cls, ...ids)
          .all()
      : { results: [] };
    const questionsById = new Map((questionRows.results || []).map((row) => [row.id, row]));

    const graded = [];
    for (const answer of answers) {
      const row = questionsById.get(String(answer?.id || ''));
      if (!row) continue;
      const options = [row.option_a, row.option_b, row.option_c, row.option_d];
      const correctIndex = Number(row.correct_index);
      const correctText = options[correctIndex] || '';
      const selectedText = typeof answer?.selected_text === 'string' ? answer.selected_text : '';
      const isCorrect = selectedText === correctText;
      graded.push({
        id: row.id,
        class: Number(row.class),
        subject_id: Number(row.subject_id),
        subject: row.subject,
        topic: row.topic,
        fundamental: row.topic_slug,
        question: row.question,
        options,
        selectedText,
        selectedCorrect: options.includes(selectedText),
        correctIndex,
        correctText,
        explanation: row.explanation,
        source: {
          name: row.source_name,
          url: row.source_url,
          license: row.source_license || null,
        },
        correct: isCorrect,
      });
    }

    if (!graded.length) return json({ error: 'No valid questions were answered' }, 400);

    const correct = graded.filter((answer) => answer.correct).length;
    const total = graded.length;
    const accuracy = Math.round((correct / total) * 100);
    const level = performanceGrade(accuracy);
    const createdAt = new Date().toISOString();
    const nowIso = createdAt;

    const writes = graded.map((answer) =>
      env.DB.prepare(
        `INSERT INTO ncert_question_usage
           (user_id, class, cycle, question_id, correct, last_answered_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, class, cycle, question_id) DO UPDATE SET
           correct = MAX(ncert_question_usage.correct, excluded.correct),
           last_answered_at = excluded.last_answered_at`
      )
        .bind(userId, cls, cycle, answer.id, answer.correct ? 1 : 0, nowIso)
    );

    const coveredRow = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM ncert_question_usage
       WHERE user_id = ? AND class = ? AND cycle = ? AND correct = 1`
    )
      .bind(userId, cls, cycle)
      .first();
    const bankRow = await env.DB.prepare('SELECT COUNT(*) AS n FROM ncert_questions WHERE class = ?')
      .bind(cls)
      .first();
    const covered = Number(coveredRow?.n) || 0;
    const bankTotal = Number(bankRow?.n) || 0;
    const cycleCompleted = bankTotal > 0 && covered >= bankTotal;
    const nextCycle = cycleCompleted ? cycle + 1 : cycle;

    if (cycleCompleted) {
      writes.push(
        env.DB.prepare(
          'INSERT OR REPLACE INTO ncert_user_cycles (user_id, class, cycle, cycle_started_at) VALUES (?, ?, ?, ?)'
        )
          .bind(userId, cls, nextCycle, nowIso)
      );
    }

    writes.push(
      env.DB.prepare(
        `INSERT INTO ncert_round_results
           (round_id, user_id, class, level, correct, total, accuracy, duration_seconds,
            cycle, cycle_completed, cycle_reset, answers_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          roundId,
          userId,
          cls,
          level,
          correct,
          total,
          accuracy,
          durationSeconds,
          cycle,
          cycleCompleted ? 1 : 0,
          cycleCompleted ? 1 : 0,
          JSON.stringify(graded),
          createdAt
        )
    );

    await env.DB.batch(writes);

    return json({
      result: {
        round_id: roundId,
        user_id: userId,
        class: cls,
        level,
        correct,
        total,
        accuracy,
        duration_seconds: durationSeconds,
        cycle,
        cycle_completed: cycleCompleted,
        cycle_reset: cycleCompleted,
        answers: graded,
      },
      cycle: {
        completed: cycleCompleted,
        current: cycleCompleted ? nextCycle : cycle,
        covered: cycleCompleted ? 0 : covered,
        total: bankTotal,
      },
    }, 201);
  } catch (error) {
    return json({ error: 'Could not save this round' }, 503);
  }
}
