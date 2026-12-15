import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { TaskOwnerGuard } from './guards/task-owner.guard.js';
import { RequestLoggerMiddleware } from './middleware/request-logger.middleware.js';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';

@Module({
  imports: [AuthModule], // provides AuthService for AuthGuard
  controllers: [TasksController],
  providers: [TasksService, TaskOwnerGuard],
})
export class TasksModule implements NestModule {
  // Middleware is NOT applied with a decorator — it's bound to routes here.
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes(TasksController);
  }
}
