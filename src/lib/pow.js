// Proof-of-work solver for the certificate endpoint.
// The server hands out a random challenge; a valid submission must include a
// nonce whose SHA-256 hash of "<challenge>:<nonce>" starts with N zero hex digits.

function toHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function solveChallenge(challenge, difficulty = 3) {
  const target = '0'.repeat(difficulty);
  const encoder = new TextEncoder();

  for (let nonce = 0; nonce < 5_000_000; nonce += 1) {
    const digest = await crypto.subtle.digest(
      'SHA-256',
      encoder.encode(`${challenge}:${nonce}`)
    );
    if (toHex(digest).startsWith(target)) return nonce;
  }

  throw new Error('Could not solve the challenge');
}
