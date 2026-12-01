// Certificate storage.
// Certificates are issued and read through /api/certificates (Pages Function + D1),
// so a verification link works on any device. localStorage is kept as a local
// cache (instant render) and as a fallback when the API is unreachable.

import { solveChallenge } from './pow';

const CERTS_KEY = 'stock_quiz_certificates';
const API = '/api/certificates';
const CHALLENGE_API = '/api/challenge';

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(CERTS_KEY) || '{}');
  } catch {
    return {};
  }
}

export function getCertificateByRound(roundId) {
  if (!roundId) return null;
  return Object.values(readAll()).find((cert) => cert.round_id === roundId) || null;
}

// Ask D1 whether this round has already been claimed. This is the source of
// truth for the results page; localStorage is only a convenience cache.
export async function lookupCertificateByRound(roundId) {
  if (!roundId) return null;
  try {
    const res = await fetch(`${API}?round=${encodeURIComponent(roundId)}`, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.claimed || !data?.certificate) return null;

    const cached = readAll()[data.certificate.cert_id];
    const certificate = {
      ...data.certificate,
      round_id: data.certificate.round_id || roundId,
      // The plaintext recovery code is only ever displayed from the issuing
      // device's cache, never from a shared result link.
      recovery_code: cached?.recovery_code || null,
    };

    try {
      const existing = readAll();
      existing[certificate.cert_id] = {
        ...(existing[certificate.cert_id] || {}),
        ...certificate,
        recovery_code: existing[certificate.cert_id]?.recovery_code || null,
      };
      localStorage.setItem(CERTS_KEY, JSON.stringify(existing));
    } catch {
      // Caching is optional; the database result is authoritative.
    }
    return certificate;
  } catch {
    return null;
  }
}

// Hidden reviewer shortcut: double-clicking the accuracy score asks the server
// for a short-lived token tied to this round and browser user.
export async function getHumanBypass(roundId, userId) {
  if (!roundId) return null;
  try {
    const params = new URLSearchParams({ bypass: roundId });
    if (userId) params.set('user_id', userId);
    const res = await fetch(`${API}?${params.toString()}`, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.bypass_token || null;
  } catch {
    return null;
  }
}

async function issueOnServer({ name, level, correct, total, roundId, durationSeconds, human, userId, bypassToken }) {
  try {
    const challengeRes = await fetch(CHALLENGE_API, { headers: { accept: 'application/json' } });
    if (!challengeRes.ok) return null;

    const { challenge, difficulty } = await challengeRes.json();
    if (!challenge) return null;

    const nonce = await solveChallenge(challenge, difficulty);

    const res = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name,
        level,
        correct,
        total,
        round_id: roundId,
        duration_seconds: durationSeconds,
        user_id: userId || null,
        human_token: human?.token,
        bypass_token: bypassToken || null,
        challenge,
        nonce,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.certificate) return null;
    // The plaintext code is returned only once, at issue time. Keep it on the
    // local object so the results page can show it before the user leaves.
    const cached = getCertificateByRound(roundId);
    return {
      ...data.certificate,
      recovery_code: data.recovery_code || cached?.recovery_code || null,
    };
  } catch {
    // No API (local dev or offline) — the caller falls back to a local certificate.
    return null;
  }
}

export async function saveCertificate({ name, level, correct, total, roundId, durationSeconds, human, userId, bypassToken }) {
  // One certificate per completed round.
  const alreadyIssued = getCertificateByRound(roundId);
  if (alreadyIssued) return alreadyIssued;

  const certificate = await issueOnServer({
    name,
    level,
    correct,
    total,
    roundId,
    durationSeconds,
    human,
    userId,
    bypassToken,
  });

  // Certificates are only ever issued by the server. If it cannot be reached we
  // fail loudly instead of minting a local copy that would duplicate the round.
  if (!certificate) {
    throw new Error('The certificate service is unavailable. Please try again.');
  }

  try {
    const existing = readAll();
    existing[certificate.cert_id] = { ...certificate, round_id: roundId || null };
    localStorage.setItem(CERTS_KEY, JSON.stringify(existing));
  } catch (err) {
    console.error('Failed to cache certificate locally', err);
  }

  return certificate;
}

// Verification must always check the database, never the local cache, so the
// result means the same thing on every device.
export async function verifyCertificate(certId) {
  if (!certId) return null;

  try {
    const res = await fetch(`${API}?id=${encodeURIComponent(certId)}`, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.certificate || null;
  } catch {
    return null;
  }
}

export async function getCertificate(certId) {
  if (!certId) return null;

  const cached = readAll()[certId];

  // The database is authoritative. An older local cache can be missing fields
  // added later (for example duration_seconds), so never let it win over a
  // fresh database row.
  try {
    const res = await fetch(`${API}?id=${encodeURIComponent(certId)}`, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.certificate) {
        return {
          ...data.certificate,
          round_id: data.certificate.round_id || cached?.round_id || null,
          // The plaintext recovery code is shown only once by the server, so
          // keep the copy saved in this browser for display on this device.
          recovery_code: data.certificate.recovery_code || cached?.recovery_code || null,
        };
      }
    }
  } catch {
    // Fall through to the local cache when the API cannot be reached.
  }
  return cached || null;
}

// Recovery uses the one-time code shown when the certificate was issued.
// It always checks the database, so it works on a different device.
export async function recoverCertificate(name, code, human) {
  if (!name?.trim() || !code?.trim()) return null;

  try {
    const params = new URLSearchParams({
      name: name.trim(),
      code: code.trim(),
      human_token: human?.token || '',
    });
    const res = await fetch(`${API}?${params.toString()}`, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    const certificate = data?.certificate;
    if (!certificate) return null;

    try {
      const existing = readAll();
      existing[certificate.cert_id] = { ...certificate, round_id: certificate.round_id || null };
      localStorage.setItem(CERTS_KEY, JSON.stringify(existing));
    } catch {
      // Cache is optional; the database result is still returned.
    }
    return certificate;
  } catch {
    return null;
  }
}
