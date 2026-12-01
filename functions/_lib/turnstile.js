// Cloudflare Turnstile — real third-party human verification.
//
// The public site key is handed to the browser by /api/human. The token the
// widget produces is verified here, on the server, against Cloudflare's
// siteverify endpoint. Tokens are single-use, so a script cannot replay them.
//
// Both keys are configured as Pages secrets. There is deliberately no dummy or
// always-pass fallback: if a key is missing, verification fails closed.

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export function turnstileConfig(env) {
  const siteKey = env.TURNSTILE_SITE_KEY;
  if (!siteKey) throw new Error('TURNSTILE_SITE_KEY is not configured');
  return { provider: 'turnstile', siteKey };
}

export async function verifyTurnstile(env, token, ip) {
  if (typeof token !== 'string' || !token || token.length > 4096) return false;

  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (ip && ip !== 'unknown') body.set('remoteip', ip);

  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data && data.success === true);
  } catch {
    return false;
  }
}
