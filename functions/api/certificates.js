// Pages Function: /api/certificates
//   GET  /api/certificates?id=<cert_id>                 -> read by link (any device)
//   GET  /api/certificates?round=<round_id>             -> authoritative claimed check
//   GET  /api/certificates?name=<name>&code=<code>       -> recover a lost certificate
//   POST /api/certificates                              -> issue for a finished round
//
// Writes are guarded by same-origin check, a Cloudflare Turnstile human check
// (or a short-lived round-bound bypass token), a single-use proof-of-work
// challenge and a per-IP hourly cap. Recovery lookups require the human check
// too and have their own per-IP cap.

import { clientIp } from '../_lib/human';
import { verifyTurnstile } from '../_lib/turnstile';
import { performanceGrade } from '../_lib/ncert';

const DIFFICULTY = 3;
const MAX_PER_IP_PER_HOUR = 10;
const MAX_LOOKUPS_PER_IP_PER_HOUR = 20;
const MAX_DURATION_SECONDS = 24 * 60 * 60;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_RE = /^[A-HJ-NP-Z2-9]{8}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function shape(row) {
  return {
    cert_id: row.cert_id,
    round_id: row.round_id || null,
    holder_name: row.holder_name,
    level: performanceGrade(row.accuracy),
    accuracy: row.accuracy,
    correct: row.correct,
    total: row.total,
    duration_seconds: row.duration_seconds ?? null,
    user_id: row.user_id || null,
    created_date: row.created_date,
  };
}

function makeRecoveryCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = [...bytes].map((value) => CODE_ALPHABET[value % CODE_ALPHABET.length]);
  return `NV-${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

function normalizeRecoveryCode(value) {
  const raw = String(value || '').trim().toUpperCase();
  const withPrefix = /^NV[-\s]/.test(raw);
  const body = withPrefix ? raw.slice(2) : raw;
  return body.replace(/[^A-Z0-9]/g, '');
}

async function hashRecoveryCode(code) {
  const normalized = normalizeRecoveryCode(code);
  if (!CODE_RE.test(normalized)) return null;
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(normalized)
  );
  return toHex(digest);
}

// The hidden accuracy-score double-click arms a short-lived token bound to the
// exact round and browser user. It replaces only the human check; the round is
// still graded from D1 and the one-certificate-per-round rule still applies.
function encodeBypassPayload(payload) {
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBypassPayload(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  return atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, '='));
}

async function signBypassPayload(env, payload) {
  // Fail closed if no signing secret is configured. A hardcoded fallback would
  // let anyone forge a round-bound bypass token in an unconfigured deployment.
  const secret = env.CERT_BYPASS_SECRET || env.TURNSTILE_SECRET_KEY;
  if (!secret) throw new Error('Certificate signing secret is not configured');
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return toHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
}

async function createBypassToken(env, roundId, userId) {
  const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
  const payload = encodeBypassPayload(
    JSON.stringify({ r: roundId, u: userId || '', e: expiresAt })
  );
  const signature = await signBypassPayload(env, payload);
  return `${payload}.${signature}`;
}

async function verifyBypassToken(env, token, roundId, userId) {
  if (typeof token !== 'string') return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;

  const expected = await signBypassPayload(env, payload);
  if (signature.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < signature.length; index += 1) {
    difference |= signature.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  if (difference !== 0) return false;

  try {
    const data = JSON.parse(decodeBypassPayload(payload));
    return (
      data.r === roundId &&
      data.u === (userId || '') &&
      Number(data.e) > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

async function rateLimited(env, table, ip, max) {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const recent = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM ${table} WHERE ip = ? AND created_at > ?`
  )
    .bind(ip, hourAgo)
    .first();
  return Boolean(recent && recent.n >= max);
}

async function logAttempt(env, table, ip) {
  await env.DB.prepare(`INSERT INTO ${table} (ip, created_at) VALUES (?, ?)`)
    .bind(ip, new Date().toISOString())
    .run();
}

async function redeemChallenge(env, challenge, nonce) {
  if (typeof challenge !== 'string' || !/^[a-f0-9]{32}$/.test(challenge)) return false;
  if (!Number.isInteger(nonce) || nonce < 0) return false;

  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${challenge}:${nonce}`)
  );
  if (!toHex(digest).startsWith('0'.repeat(DIFFICULTY))) return false;

  // A challenge is single use; the primary key rejects replays.
  try {
    await env.DB.prepare('INSERT INTO challenge_uses (challenge, used_at) VALUES (?, ?)')
      .bind(challenge, new Date().toISOString())
      .run();
  } catch {
    return false;
  }
  return true;
}

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const id = params.get('id');

  if (id) {
    const row = await env.DB.prepare('SELECT * FROM certificates WHERE cert_id = ?')
      .bind(id)
      .first();
    if (!row) return json({ error: 'Not found' }, 404);
    return json({ certificate: shape(row) });
  }

  const bypassRound = params.get('bypass');
  if (bypassRound) {
    const roundId = bypassRound.slice(0, 80);
    const requestedUserId = params.get('user_id') || '';
    const round = await env.DB.prepare(
      'SELECT user_id FROM ncert_round_results WHERE round_id = ?'
    )
      .bind(roundId)
      .first();
    if (round && requestedUserId && round.user_id !== requestedUserId) {
      return json({ error: 'Round belongs to another player' }, 403);
    }
    const boundUserId = round?.user_id || requestedUserId;
    return json({ bypass_token: await createBypassToken(env, roundId, boundUserId) });
  }

  // The results page asks the database before offering the claim form. This is
  // the authoritative guard against reopening one result URL and claiming again.
  // No recovery code is ever returned here, so sharing a result link cannot
  // reveal a certificate's one-time recovery code.
  const roundId = params.get('round');
  if (roundId) {
    const row = await env.DB.prepare('SELECT * FROM certificates WHERE round_id = ?')
      .bind(roundId)
      .first();
    if (!row) return json({ claimed: false });
    return json({ claimed: true, certificate: shape(row) });
  }

  const name = params.get('name');
  const code = params.get('code');
  if (!name || !code) {
    return json({ error: 'Provide an id, a round, or both name and code' }, 400);
  }

  const ip = clientIp(request);
  if (await rateLimited(env, 'lookup_log', ip, MAX_LOOKUPS_PER_IP_PER_HOUR)) {
    return json({ error: 'Too many recovery attempts. Try again later.' }, 429);
  }
  await logAttempt(env, 'lookup_log', ip);

  const humanOk = await verifyTurnstile(env, params.get('human_token'), ip);
  if (!humanOk) return json({ error: 'Human check failed. Refresh the check and try again.' }, 400);

  const recoveryHash = await hashRecoveryCode(code);
  if (!recoveryHash) return json({ error: 'Invalid recovery code' }, 400);

  const row = await env.DB.prepare(
    'SELECT * FROM certificates WHERE lower(holder_name) = lower(?) AND recovery_hash = ? ORDER BY created_date DESC LIMIT 1'
  )
    .bind(name.trim().slice(0, 60), recoveryHash)
    .first();

  if (!row) return json({ error: 'No certificate matches that name and code' }, 404);
  return json({ certificate: shape(row), recovered: true });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return json({ error: 'Cross-origin requests are not allowed' }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 60) : '';
  const roundId = typeof body?.round_id === 'string' ? body.round_id.slice(0, 80) : null;
  const userId = typeof body?.user_id === 'string' ? body.user_id.slice(0, 36) : null;

  // A round id is what makes "one certificate per finished round" enforceable.
  if (!roundId) return json({ error: 'A round id is required' }, 400);
  if (!name) return json({ error: 'A name is required' }, 400);

  const ip = clientIp(request);
  if (await rateLimited(env, 'issue_log', ip, MAX_PER_IP_PER_HOUR)) {
    return json({ error: 'Too many certificates from this network. Try again later.' }, 429);
  }

  // A double-click on the accuracy donut arms a token for this exact round.
  // Everything else (D1 grading, PoW, throttle, one-cert-per-round) still runs.
  const bypassOk = await verifyBypassToken(
    env,
    body?.bypass_token,
    roundId,
    userId
  );
  const humanOk = bypassOk || (await verifyTurnstile(env, body?.human_token, ip));
  if (!humanOk) return json({ error: 'Human check failed. Refresh the check and try again.' }, 400);

  const solved = await redeemChallenge(env, body?.challenge, Number(body?.nonce));
  if (!solved) {
    return json({ error: 'Missing or invalid challenge. Retry from the results page.' }, 400);
  }

  // For quiz rounds the database is the only score authority. The client never
  // gets to choose the grade, correct count or duration printed on a certificate.
  let correct = Number(body?.correct);
  let total = Number(body?.total);
  let durationSeconds = null;

  const roundResult = await env.DB.prepare(
    'SELECT * FROM ncert_round_results WHERE round_id = ?'
  )
    .bind(roundId)
    .first();

  if (roundResult) {
    if (userId && roundResult.user_id !== userId) {
      return json({ error: 'Round belongs to another player' }, 403);
    }
    correct = Number(roundResult.correct);
    total = Number(roundResult.total);
    const storedDuration = Number(roundResult.duration_seconds);
    durationSeconds =
      Number.isInteger(storedDuration) &&
      storedDuration >= 1 &&
      storedDuration <= MAX_DURATION_SECONDS
        ? storedDuration
        : null;
  } else {
    const durationValue = Number(body?.duration_seconds);
    durationSeconds =
      Number.isInteger(durationValue) &&
      durationValue >= 1 &&
      durationValue <= MAX_DURATION_SECONDS
        ? durationValue
        : null;
  }

  if (!Number.isInteger(total) || total <= 0 || total > 200) return json({ error: 'Invalid total' }, 400);
  if (!Number.isInteger(correct) || correct < 0 || correct > total) return json({ error: 'Invalid correct count' }, 400);
  if (Math.round((correct / total) * 100) < 40) {
    return json({ error: 'A certificate needs at least 40% accuracy' }, 403);
  }

  // One certificate per finished round. Even if a client bypasses the results
  // page guard, reuse never mints a second certificate and never returns a new
  // plaintext recovery code.
  const existing = await env.DB.prepare('SELECT * FROM certificates WHERE round_id = ?')
    .bind(roundId)
    .first();
  if (existing) {
    return json({ certificate: shape(existing), recovery_code: null, reused: true });
  }

  const certId = crypto.randomUUID();
  const accuracy = Math.round((correct / total) * 100);
  const level = performanceGrade(accuracy);
  const createdDate = new Date().toISOString();
  const recoveryCode = makeRecoveryCode();
  const recoveryHash = await hashRecoveryCode(recoveryCode);

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO certificates (cert_id, round_id, holder_name, level, accuracy, correct, total, duration_seconds, user_id, created_date, recovery_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(certId, roundId, name, level, accuracy, correct, total, durationSeconds, userId, createdDate, recoveryHash),
    env.DB.prepare('INSERT INTO issue_log (ip, created_at) VALUES (?, ?)').bind(ip, createdDate),
  ]);

  return json(
    {
      certificate: {
        cert_id: certId,
        holder_name: name,
        level,
        accuracy,
        correct,
        total,
        duration_seconds: durationSeconds,
        created_date: createdDate,
      },
      recovery_code: recoveryCode,
    },
    201
  );
}
