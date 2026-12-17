import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface.js';

/**
 * CORS = which *browser origins* may call this API from JavaScript.
 * (It's enforced by the browser, not the server. curl / Postman / mobile apps ignore it.)
 *
 * CORS_ORIGINS env:
 *   unset or "*"                      -> allow every website (current setting)
 *   "https://a.com,https://b.com"     -> allow only these origins
 *
 * Rule from the CORS spec: `origin: '*'` can NOT be combined with
 * `credentials: true`. So with '*', browsers won't send/receive cookies
 * cross-origin — clients must authenticate with the Authorization header.
 */
export function buildCorsOptions(raw = process.env.CORS_ORIGINS): CorsOptions {
  const origins = (raw ?? '*')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowAll = origins.length === 0 || origins.includes('*');

  return {
    origin: allowAll ? '*' : origins,
    credentials: !allowAll,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 86_400, // cache preflight responses for 24h
  };
}
