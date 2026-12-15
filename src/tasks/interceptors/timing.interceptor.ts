import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';

/**
 * ───────────────────────── INTERCEPTOR (before + after) ─────────────────────────
 * Interceptors wrap the handler. Code BEFORE `next.handle()` runs before
 * the pipes + handler; code inside `.pipe(...)` runs AFTER the handler returns.
 *
 * Good for: timing, caching, response mapping, timeouts, logging results.
 */
@Injectable()
export class TimingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(TimingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const handler = `${context.getClass().name}.${context.getHandler().name}`;
    const start = Date.now();
    this.logger.log(`[3. Interceptor - before] ${handler}`);

    return next.handle().pipe(
      tap(() =>
        this.logger.log(`[5. Interceptor - after] ${handler} took ${Date.now() - start}ms`),
      ),
    );
  }
}
