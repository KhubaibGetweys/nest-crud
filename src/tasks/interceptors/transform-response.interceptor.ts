import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { map, Observable } from 'rxjs';

export interface ApiEnvelope<T> {
  success: true;
  data: T;
  requestId?: string;
  timestamp: string;
}

/**
 * ───────────────────────── INTERCEPTOR (response mapping) ─────────────────────────
 * Takes whatever the handler returned and wraps it in a consistent envelope:
 *   { success, data, requestId, timestamp }
 *
 * Middleware CAN'T do this cleanly — it never sees the handler's return value.
 * Note `requestId` comes from the header our middleware set earlier.
 */
@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, ApiEnvelope<T>>
{
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<ApiEnvelope<T>> {
    const request = context.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        data,
        requestId: request.headers['x-request-id'] as string | undefined,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
