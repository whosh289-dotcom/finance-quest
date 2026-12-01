// Live Cloudflare/Turnstile and source-legality audit against production.
// Run with: bun scripts/audit-cf-legal.mjs

import { chromium } from '/Users/bhaviksakarkar/.bun/install/cache/playwright@1.58.2@@@1/index.mjs';

const BASE = 'https://finance-quest.pages.dev';
const PASSING_ROUND = 'd6f8e9ee-b819-40e3-8288-81066d127fed';
const PASSING_USER = 'c3063883-e857-4689-94e6-df1de48909c5';
const FAILED_ROUND = 'c03b5cf8-f54b-4017-becb-cfbeb6cf45a8';
const FAILED_USER = '473f0d6a-0230-40e1-906b-abea288181a6';

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` | ${detail}` : ''}`);
  if (!ok) failures++;
};

const postCert = (body, origin = BASE) =>
  fetch(BASE + '/api/certificates', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify(body),
  });

const solveChallenge = async () => {
  const { challenge } = await (await fetch(BASE + '/api/challenge')).json();
  for (let nonce = 0; nonce < 200000; nonce += 1) {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(`${challenge}:${nonce}`)
    );
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (hex.startsWith('000')) return { challenge, nonce };
  }
  throw new Error('Could not solve proof of work');
};

const bypassToken = async (roundId, userId) => {
  const res = await fetch(
    `${BASE}/api/certificates?bypass=${roundId}&user_id=${userId}`
  );
  const body = await res.json();
  return body.bypass_token || '';
};

// --- Turnstile configuration and fail-closed behaviour ---
const human = await (await fetch(BASE + '/api/human')).json();
check(
  'Turnstile provider and real site key',
  human.provider === 'turnstile' && human.siteKey === '0x4AAAAAAGRO80_hVm5KR57L',
  `${human.provider} ${human.siteKey}`
);

const arbitraryRound = crypto.randomUUID();
const arbitraryUser = crypto.randomUUID();
const noToken = await postCert({
  name: 'CF AUDIT',
  round_id: arbitraryRound,
  user_id: arbitraryUser,
  human_token: null,
});
check('No human token fails closed', noToken.status === 400, String(noToken.status));

const dummyToken = await postCert({
  name: 'CF AUDIT',
  round_id: arbitraryRound,
  user_id: arbitraryUser,
  human_token: 'XXXX.DUMMY.TOKEN.XXXX',
});
check('Dummy Turnstile token rejected', dummyToken.status === 400, String(dummyToken.status));

const crossOrigin = await postCert(
  { name: 'CF AUDIT', round_id: arbitraryRound, user_id: arbitraryUser },
  'https://evil.example'
);
check('Cross-origin certificate POST blocked', crossOrigin.status === 403, String(crossOrigin.status));

const validLooking = await bypassToken(arbitraryRound, arbitraryUser);
check('Bypass token endpoint issues a token', Boolean(validLooking && validLooking.includes('.')));
const tampered = validLooking.slice(0, -1) + (validLooking.at(-1) === 'a' ? 'b' : 'a');
const tamperedRes = await postCert({
  name: 'CF AUDIT',
  round_id: arbitraryRound,
  user_id: arbitraryUser,
  bypass_token: tampered,
});
check('Tampered bypass token rejected', tamperedRes.status === 400, String(tamperedRes.status));

const wrongUser = await postCert({
  name: 'CF AUDIT',
  round_id: arbitraryRound,
  user_id: crypto.randomUUID(),
  bypass_token: validLooking,
});
check('Bypass token bound to user', wrongUser.status === 400, String(wrongUser.status));

const wrongRound = await postCert({
  name: 'CF AUDIT',
  round_id: crypto.randomUUID(),
  user_id: arbitraryUser,
  bypass_token: validLooking,
});
check('Bypass token bound to round', wrongRound.status === 400, String(wrongRound.status));

const failedToken = await bypassToken(FAILED_ROUND, FAILED_USER);
const failedPow = await solveChallenge();
const belowPassRes = await postCert({
  name: 'CF AUDIT',
  round_id: FAILED_ROUND,
  user_id: FAILED_USER,
  bypass_token: failedToken,
  ...failedPow,
});
const belowPassBody = await belowPassRes.json();
check(
  'Below 40% cannot issue certificate',
  belowPassRes.status === 403,
  `${belowPassRes.status} ${JSON.stringify(belowPassBody)}`
);

const passingToken = await bypassToken(PASSING_ROUND, PASSING_USER);
const passingPow = await solveChallenge();
const replayRes = await postCert({
  name: 'CF AUDIT',
  round_id: PASSING_ROUND,
  user_id: PASSING_USER,
  bypass_token: passingToken,
  ...passingPow,
});
const replay = await replayRes.json();
check(
  'One certificate per round',
  replayReused(replayRes, replay),
  `${replayRes.status} ${JSON.stringify(replay)}`
);

function replayReused(res, body) {
  return body.reused === true && body.recovery_code === null && !body.certificate?.recovery_code;
}

// --- Security headers ---
const headers = (await fetch(BASE + '/')).headers;
const csp = headers.get('content-security-policy') || '';
check(
  'CSP restricts scripts',
  csp.includes("script-src 'self' https://challenges.cloudflare.com") && !/unsafe-eval|unsafe-inline'.*script/i.test(csp),
  csp.slice(0, 110)
);
check('CSP frames only Turnstile', csp.includes('frame-src https://challenges.cloudflare.com') && csp.includes("frame-ancestors 'none'"));
check('CSP object-src none', csp.includes("object-src 'none'"));
check('X-Content-Type-Options nosniff', headers.get('x-content-type-options') === 'nosniff');
check('HSTS enabled', (headers.get('strict-transport-security') || '').includes('max-age='));
check('Assets not immutable-cached', (await fetch(BASE + '/assets/' + (await (await fetch(BASE + '/')).text()).match(/src="\/assets\/([^"]+\.js)"/)[1])).headers.get('cache-control') === 'no-cache');

// --- Source legality / attribution ---
const notices = await (await fetch(BASE + '/THIRD_PARTY_NOTICES.txt')).text();
check(
  'Third-party notices published',
  notices.includes('OpenStax') && notices.includes('MIT License') && notices.includes('Excluded sources') && notices.length > 4000,
  `bytes=${notices.length}`
);

const topics = await (await fetch(BASE + `/api/ncert/topics?user=${PASSING_USER}`)).json();
check('Bank total is 732', topics.total === 732, String(topics.total));
check('Exactly five fundamentals', topics.topics?.length === 5, topics.topics?.map((t) => t.slug).join(','));

const round = await (await fetch(BASE + `/api/ncert/round?questions=10&fundamental=MIX&user=${PASSING_USER}`)).json();
const sourceOk = (round.questions || []).every(
  (q) => q.source?.name && /^https:\/\//.test(q.source?.url || '') && q.source?.license
);
check('Per-question source attribution in API', sourceOk);

const graded = await (
  await fetch(BASE + `/api/ncert/result?round=${PASSING_ROUND}&user=${PASSING_USER}`)
).json();
const answerSourceOk = (graded.result?.answers || []).every(
  (a) => a.explanation && a.source?.name && a.source?.url && a.source?.license
);
check('Answer explanations carry source/license', answerSourceOk);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
await page.goto(BASE + '/', { waitUntil: 'load' });
await page.waitForTimeout(700);
const homeText = await page.evaluate(() => document.body.innerText);
check(
  'Home shows source attribution',
  /OpenStax/i.test(homeText) && /licen[cs]e/i.test(homeText),
  homeText.match(/Source[^\n]*/i)?.[0] || ''
);

const certId = '73ddb0af-4b46-4c6d-87cc-cfc4c1abfd08';
await page.goto(`${BASE}/verify/${certId}`, { waitUntil: 'load' });
await page.waitForTimeout(1500);
const verifyText = await page.evaluate(() => document.body.innerText);
const downloadCount = await page.locator('a[download], button').filter({ hasText: /download/i }).count();
check('Verify page says VERIFIED THROUGH DATABASE', /VERIFIED THROUGH DATABASE/i.test(verifyText));
check('Verify page has no download buttons', downloadCount === 0);
await browser.close();

console.log(`CF/LEGAL FAILURES: ${failures}`);
if (failures) process.exit(1);
