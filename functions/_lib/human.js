// Shared request helpers for the certificate write guards.

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown';
}
