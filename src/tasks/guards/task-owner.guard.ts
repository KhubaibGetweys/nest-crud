import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../auth/guards/auth.guard.js';
import { TasksService } from '../tasks.service.js';

/**
 * ───────────────────────── GUARD ─────────────────────────
 * Runs AFTER middleware and BEFORE interceptors/pipes/handler.
 * Its single job: answer "is this request ALLOWED?" -> true / false (or throw).
 *
 * Unlike middleware, a guard gets an ExecutionContext, so it knows exactly
 * which controller + method will run, and can use DI (services, Reflector).
 *
 * This guard must come after AuthGuard (which sets `request.user`).
 * It allows the action only if the user owns the task or is an admin.
 *
 * Note: `request.params.id` is still a raw string here — pipes have NOT
 * run yet. That's why the service lookup tolerates any string.
 */
@Injectable()
export class TaskOwnerGuard implements CanActivate {
  private readonly logger = new Logger(TaskOwnerGuard.name);

  constructor(private readonly tasksService: TasksService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    const taskId = request.params.id as string;

    this.logger.log(
      `[2. Guard] ${context.getClass().name}.${context.getHandler().name} user=${user?.id} task=${taskId}`,
    );

    if (user?.isAdmin) return true;

    // If the task doesn't exist, let the request through so the handler can
    // return a proper 404 instead of a misleading 403.
    const task = this.tasksService.findRaw(taskId);
    if (!task) return true;

    if (task.ownerId !== user?.id) {
      throw new ForbiddenException('You can only modify your own tasks');
    }
    return true;
  }
}
