import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const CSRF_COOKIE = 'csrf_token';
export const CSRF_HEADER = 'x-csrf-token';
const TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

/**
 * Stateless, signed CSRF tokens:  <nonce>.<expiresAt>.<hmac(nonce.expiresAt)>
 * The server stores nothing; it re-computes the HMAC to check a token is
 * genuine (signed with our secret) and not expired.
 */
@Injectable()
export class CsrfService {
  private readonly secret: string;

  constructor(config: ConfigService) {
    this.secret =
      config.get<string>('CSRF_SECRET') ?? `csrf:${config.getOrThrow<string>('JWT_SECRET')}`;
  }

  generate(): { token: string; expiresAt: Date } {
    const nonce = randomBytes(16).toString('base64url');
    const expiresAt = Date.now() + TOKEN_TTL_MS;
    const payload = `${nonce}.${expiresAt}`;
    return { token: `${payload}.${this.sign(payload)}`, expiresAt: new Date(expiresAt) };
  }

  verify(token: string | undefined): boolean {
    if (!token) return false;
    const parts = token.split('.');
    if (parts.length !== 3) return false;

    const [nonce, expiresAt, signature] = parts;
    if (!(Number(expiresAt) > Date.now())) return false;

    return safeEqual(signature, this.sign(`${nonce}.${expiresAt}`));
  }

  get maxAgeMs(): number {
    return TOKEN_TTL_MS;
  }

  private sign(payload: string): string {
    return createHmac('sha256', this.secret).update(payload).digest('base64url');
  }
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
