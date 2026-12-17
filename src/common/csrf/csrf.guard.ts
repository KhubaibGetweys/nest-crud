import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { CSRF_COOKIE, CSRF_HEADER, CsrfService, safeEqual } from './csrf.service.js';
import { SKIP_CSRF_KEY } from './skip-csrf.decorator.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF attack: a malicious site makes the victim's browser send a request
 * (usually an auto-submitted HTML <form>) to our API, and the browser
 * attaches the victim's cookies automatically.
 *
 * Defense (global guard, registered via APP_GUARD in CsrfModule):
 *   - Safe methods (GET/HEAD/OPTIONS) pass — they must never change data.
 *   - Requests with `Authorization: Bearer ...` pass — browsers never attach
 *     that header automatically, and a cross-site <form> can't set it, so
 *     these requests can't be forged.
 *   - Everything else must send a valid signed token in `X-CSRF-Token`.
 *     A <form> can't set custom headers, which is what blocks the attack.
 *   - If the browser also has our csrf_token cookie (same-site clients),
 *     header and cookie must match (double-submit cookie pattern).
 *
 * Why a guard, not middleware? It needs Reflector to read @SkipCsrf().
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(
    private readonly csrf: CsrfService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true; // WebSockets etc.

    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_CSRF_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return true;

    const req = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(req.method.toUpperCase())) return true;
    if (/^bearer\s+\S+/i.test(req.headers.authorization ?? '')) return true;

    const headerToken = req.headers[CSRF_HEADER];
    const token = Array.isArray(headerToken) ? headerToken[0] : headerToken;

    if (!this.csrf.verify(token)) {
      throw new ForbiddenException(
        'Invalid or missing CSRF token. GET /csrf/token and send it in the X-CSRF-Token header.',
      );
    }

    const cookieToken = readCookie(req, CSRF_COOKIE);
    if (cookieToken && !safeEqual(cookieToken, token!)) {
      throw new ForbiddenException('CSRF token does not match cookie');
    }

    return true;
  }
}

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return undefined;
}
