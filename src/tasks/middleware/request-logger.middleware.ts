import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/**
 * ───────────────────────── MIDDLEWARE ─────────────────────────
 * Runs FIRST, before Nest has decided which controller/handler will run.
 * It only sees the raw Express `req`, `res`, `next` — no ExecutionContext,
 * no knowledge of decorators, DTOs, or the handler's return value.
 *
 * Good for: request IDs, raw logging, CORS, body parsing, cookies.
 * Must call `next()` or the request hangs.
 *
 * Here: attach a request ID and log method/url/status/duration when the
 * response finishes.
 */
@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = (req.headers['x-request-id'] as string) ?? randomUUID();
    req.headers['x-request-id'] = requestId;
    res.setHeader('x-request-id', requestId);

    const start = Date.now();
    this.logger.log(`[1. Middleware] --> ${req.method} ${req.originalUrl} (id=${requestId})`);

    res.on('finish', () => {
      this.logger.log(
        `[Middleware] <-- ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms (id=${requestId})`,
      );
    });

    next();
  }
}
