import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  Logger,
  PipeTransform,
} from '@nestjs/common';
import { TaskStatus } from '../entities/task.entity.js';

/**
 * ───────────────────────── PIPE ─────────────────────────
 * Runs right before the handler, ONCE PER ARGUMENT (@Param, @Query, @Body).
 * Two jobs:
 *   - transformation: turn input into the shape you want ("DONE " -> "done")
 *   - validation:     reject bad input with 400
 *
 * A pipe only sees ONE value + metadata about it — not the whole request,
 * not the user. That's why authorization belongs in guards, not pipes.
 *
 * This custom pipe handles an OPTIONAL `?status=` query param.
 */
@Injectable()
export class ParseTaskStatusPipe implements PipeTransform<unknown, TaskStatus | undefined> {
  private readonly logger = new Logger(ParseTaskStatusPipe.name);

  transform(value: unknown, metadata: ArgumentMetadata): TaskStatus | undefined {
    this.logger.log(`[4. Pipe] ${metadata.type}:${metadata.data} = ${JSON.stringify(value)}`);

    if (value === undefined || value === '') return undefined;

    const normalized = String(value).trim().toLowerCase();
    const allowed = Object.values(TaskStatus) as string[];

    if (!allowed.includes(normalized)) {
      throw new BadRequestException(
        `Invalid status "${String(value)}". Allowed: ${allowed.join(', ')}`,
      );
    }
    return normalized as TaskStatus;
  }
}
