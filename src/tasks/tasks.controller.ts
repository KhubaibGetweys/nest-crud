import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/entities/user.entity.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TaskStatus } from './entities/task.entity.js';
import { TaskOwnerGuard } from './guards/task-owner.guard.js';
import { TimingInterceptor } from './interceptors/timing.interceptor.js';
import { TransformResponseInterceptor } from './interceptors/transform-response.interceptor.js';
import { ParseTaskStatusPipe } from './pipes/parse-task-status.pipe.js';
import { TasksService } from './tasks.service.js';

/**
 * Request lifecycle for every route below:
 *
 *   1. Middleware      RequestLoggerMiddleware   (wired in TasksModule.configure)
 *   2. Guards          AuthGuard  -> (+ TaskOwnerGuard on PATCH/DELETE)
 *   3. Interceptors    TimingInterceptor, TransformResponseInterceptor  (before)
 *   4. Pipes           global ValidationPipe (DTOs), ParseUUIDPipe, ParseTaskStatusPipe
 *   5. Handler         the controller method below
 *   6. Interceptors    (after) — timing logged, response wrapped in envelope
 *
 * If any step throws, the rest are skipped and the exception filter
 * turns the error into an HTTP response.
 */
@ApiTags('tasks (lifecycle demo)')
@ApiBearerAuth('access-token')
@Controller('tasks')
@UseGuards(AuthGuard) // controller-level guard: every route needs a valid token
@UseInterceptors(TimingInterceptor, TransformResponseInterceptor)
export class TasksController {
  private readonly logger = new Logger(TasksController.name);

  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: AuthUser) {
    // `dto` was already validated & stripped by the global ValidationPipe
    this.logger.log('[Handler] create');
    return this.tasksService.create(dto, user.id);
  }

  @Get()
  @ApiQuery({ name: 'status', required: false, enum: TaskStatus })
  findAll(@Query('status', ParseTaskStatusPipe) status?: TaskStatus) {
    // `?status=DONE ` arrives here as TaskStatus.DONE thanks to our custom pipe
    this.logger.log(`[Handler] findAll status=${status ?? 'any'}`);
    return this.tasksService.findAll(status);
  }

  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    // built-in pipe: `/tasks/abc` -> 400 before we get here
    this.logger.log('[Handler] findOne');
    return this.tasksService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(TaskOwnerGuard) // method-level guard: runs after AuthGuard
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    this.logger.log('[Handler] update');
    return this.tasksService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(TaskOwnerGuard)
  remove(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    this.logger.log('[Handler] remove');
    return this.tasksService.remove(id);
  }
}
