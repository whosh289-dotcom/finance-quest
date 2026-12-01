// Live grading audit against production using known answer keys.
// Run with: bun scripts/audit-grading.mjs

const BASE = 'https://finance-quest.pages.dev';
const data = await Bun.file(new URL('../db/seed-ncert.json', import.meta.url)).json();
const keyById = new Map(
  data.questions.map((q) => [
    q.id,
    {
      options: [q.option_a, q.option_b, q.option_c, q.option_d],
      correctText: [q.option_a, q.option_b, q.option_c, q.option_d][q.correct_index],
      correctIndex: q.correct_index,
    },
  ])
);

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` | ${detail}` : ''}`);
  if (!ok) failures++;
};

const post = (path, body) =>
  fetch(BASE + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify(body),
  });

async function runScenario(name, chooser, expectation) {
  const userId = crypto.randomUUID();
  const roundId = crypto.randomUUID();
  const round = await (
    await fetch(`${BASE}/api/ncert/round?questions=10&fundamental=MIX&user=${userId}`)
  ).json();
  if (!round.questions?.length) {
    check(name, false, round.error || 'no round');
    return;
  }
  const answers = round.questions.map((q, index) => {
    const key = keyById.get(q.id);
    return { id: q.id, selected_text: chooser(key, index) };
  });
  const expectedCorrect = answers.filter((a) => keyById.get(a.id).correctText === a.selected_text).length;
  const expectedAccuracy = Math.round((expectedCorrect / answers.length) * 100);

  const response = await post('/api/ncert/answers', {
    user_id: userId,
    round_id: roundId,
    class: 12,
    answers,
    duration_seconds: 42,
  });
  const body = await response.json();
  const result = body.result || {};
  check(
    `${name} status`,
    response.status === 201,
    String(response.status) + (body.error ? ' ' + body.error : '')
  );
  check(
    `${name} accuracy`,
    result.accuracy === expectedAccuracy && result.accuracy === expectation.accuracy,
    `got ${result.accuracy}, expected ${expectation.accuracy}`
  );
  check(
    `${name} correct count`,
    result.correct === expectedCorrect && result.correct === expectation.correct,
    `got ${result.correct}/${result.total}, expected ${expectation.correct}/10`
  );
  check(
    `${name} grade`,
    result.level === expectation.level,
    `got ${result.level}, expected ${expectation.level}`
  );
  const keysMatch = (result.answers || []).every((a) => {
    const key = keyById.get(a.id);
    return (
      key &&
      a.correctIndex === key.correctIndex &&
      a.correctText === key.correctText &&
      a.correct === (a.selectedText === key.correctText)
    );
  });
  check(`${name} per-answer keys`, keysMatch);

  const reused = await (
    await post('/api/ncert/answers', {
      user_id: userId,
      round_id: roundId,
      class: 12,
      answers: answers.slice(0, 1),
      duration_seconds: 9,
    })
  ).json();
  check(
    `${name} round replay locked`,
    reused.reused === true && reused.result?.correct === result.correct,
    JSON.stringify({ reused: reused.reused, correct: reused.result?.correct })
  );

  return { userId, roundId, answers, result };
}

const allCorrect = await runScenario(
  'All correct',
  (key) => key.correctText,
  { accuracy: 100, correct: 10, level: 'master' }
);
const allWrong = await runScenario(
  'All wrong',
  (key) => key.options[(key.correctIndex + 1) % 4],
  { accuracy: 0, correct: 0, level: 'not-passed' }
);
const fourCorrect = await runScenario(
  '4/10 correct',
  (key, index) => (index < 4 ? key.correctText : key.options[(key.correctIndex + 1) % 4]),
  { accuracy: 40, correct: 4, level: 'beginner' }
);
const sevenCorrect = await runScenario(
  '7/10 correct',
  (key, index) => (index < 7 ? key.correctText : key.options[(key.correctIndex + 1) % 4]),
  { accuracy: 70, correct: 7, level: 'expert' }
);

if (allCorrect) {
  const badId = await (
    await post('/api/ncert/answers', {
      user_id: crypto.randomUUID(),
      round_id: crypto.randomUUID(),
      class: 12,
      answers: [{ id: 'not-a-question', selected_text: 'x' }, ...allCorrect.answers.slice(0, 1)],
      duration_seconds: 12,
    })
  ).json();
  check(
    'Unknown question id ignored',
    badId.result?.total === 1 && badId.result?.correct === 1,
    JSON.stringify({ total: badId.result?.total, correct: badId.result?.correct })
  );
}

const { performanceGrade } = await import('../functions/_lib/ncert.js');
const thresholds = [
  [100, 'master'], [90, 'master'], [89, 'expert'], [70, 'expert'], [69, 'intermediate'],
  [55, 'intermediate'], [54, 'beginner'], [40, 'beginner'], [39, 'not-passed'], [0, 'not-passed'],
];
check(
  'Grade thresholds',
  thresholds.every(([accuracy, level]) => performanceGrade(accuracy) === level),
  thresholds.map(([a, l]) => `${a}:${performanceGrade(a)}`).join(' ')
);

console.log(`GRADING FAILURES: ${failures}`);
if (failures) process.exit(1);
