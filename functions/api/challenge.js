// Pages Function: GET /api/challenge
// Hands out a random challenge. POST /api/certificates refuses requests that do
// not return it solved, so a plain curl loop cannot mint certificates.

export const DIFFICULTY = 3;

function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestGet() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const challenge = toHex(bytes);

  return new Response(JSON.stringify({ challenge, difficulty: DIFFICULTY }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}
