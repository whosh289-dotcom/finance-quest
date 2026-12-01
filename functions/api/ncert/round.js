// GET /api/ncert/round
// Builds a DB-backed round. Correctly answered questions from the current
// cycle are excluded server-side; the response never contains the answer key.

import {
  currentCycle,
  isValidUserId,
  json,
  normalizeClass,
  normalizeFundamentalSlug,
  normalizeRoundSize,
  parseTopics,
  randomSeed,
  shapeQuestion,
  shuffleWithSeed,
} from '../../_lib/ncert';

function gradeForClass() {
  return 'master';
}

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// Narrow topic filters can have fewer questions than a full round. Cycle the
// pool so a round still honours the 10-question minimum; option order is
// re-shuffled on each repeat so a repeated question does not look identical.
function fillRound(pool, roundSize, seed) {
  const base = shuffleWithSeed(pool, seed);
  const picked = [];
  let pass = 0;
  while (picked.length < roundSize) {
    const order = pass === 0 ? base : shuffleWithSeed(base, seed + pass * 7919);
    for (const question of order) {
      if (picked.length >= roundSize) break;
      picked.push({
        ...question,
        options: shuffleWithSeed(
          question.options,
          seed ^ hashString(`${question.id}:${pass}`)
        ),
      });
    }
    pass += 1;
  }
  return picked;
}

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const userId = params.get('user') || '';
  if (!isValidUserId(userId)) return json({ error: 'A valid player id is required' }, 400);

  const cls = normalizeClass();
  const roundSize = normalizeRoundSize(params.get('questions'));
  const mode = (params.get('fundamental') || 'MIX').toUpperCase();
  const selectedTopics = parseTopics(params.get('topics')).map(normalizeFundamentalSlug);

  try {
    const cycle = await currentCycle(env, userId, cls);
    const result = await env.DB.prepare(
      `SELECT q.* FROM ncert_questions q
       WHERE q.class = ?
         AND q.id NOT IN (
           SELECT u.question_id FROM ncert_question_usage u
           WHERE u.user_id = ? AND u.class = ? AND u.cycle = ? AND u.correct = 1
         )`
    )
      .bind(cls, userId, cls, cycle)
      .all();

    const available = (result.results || []).map(shapeQuestion);
    if (!available.length) {
      return json({
        error: 'You have covered every Class 12 commerce finance question. A new cycle has started.',
        cycle_complete: true,
        cycle,
      }, 409);
    }

    let pool = available;
    let activeTopics = [];
    if (mode === 'RANDOM') {
      const byTopic = new Map();
      for (const question of available) {
        if (!byTopic.has(question.fundamental)) byTopic.set(question.fundamental, []);
        byTopic.get(question.fundamental).push(question);
      }
      const topics = [...byTopic.keys()];
      const picked = topics[randomSeed() % topics.length];
      activeTopics = [picked];
      pool = byTopic.get(picked);
    } else if (mode === 'MIX') {
      if (selectedTopics.length) {
        const wanted = new Set(selectedTopics);
        pool = available.filter((question) => wanted.has(question.fundamental));
        activeTopics = [...wanted].filter((slug) => pool.some((question) => question.fundamental === slug));
      } else {
        activeTopics = [...new Set(available.map((question) => question.fundamental))];
      }
    } else {
      const wanted = normalizeFundamentalSlug(mode.toLowerCase());
      pool = available.filter((question) => question.fundamental === wanted);
      activeTopics = pool.length ? [wanted] : [];
    }

    if (!pool.length) {
      return json({
        error: 'No questions remain for that fundamental in this cycle. Choose another fundamental or a mixed round.',
        cycle_complete: false,
        cycle,
      }, 409);
    }

    const seed = randomSeed();
    const questions = fillRound(pool, roundSize, seed);

    return json({
      round_id: crypto.randomUUID(),
      user_id: userId,
      class: cls,
      grade: gradeForClass(cls),
      cycle,
      fundamental: mode,
      topics: activeTopics,
      round_size: roundSize,
      seed,
      questions,
    });
  } catch (error) {
    return json({ error: 'Could not build this round from the question bank' }, 503);
  }
}
