// Pages Function: GET /api/human
// Returns the public Cloudflare Turnstile site key so the browser can render
// the widget. The resulting token is verified server-side at issue/recovery.

import { turnstileConfig } from '../_lib/turnstile';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export async function onRequestGet({ env }) {
  return json(turnstileConfig(env));
}
