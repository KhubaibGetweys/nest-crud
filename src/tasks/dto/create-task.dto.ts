import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { TaskStatus } from '../entities/task.entity.js';

/**
 * DTOs are validated by the global ValidationPipe registered in main.ts
 * (whitelist + forbidNonWhitelisted + transform). That is a PIPE at work:
 * if the body doesn't match these rules, the request is rejected with 400
 * before the controller method ever runs.
 */
export class CreateTaskDto {
  @ApiProperty({ example: 'Learn NestJS request lifecycle' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @ApiPropertyOptional({ example: 'Middleware -> Guards -> Interceptors -> Pipes' })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ enum: TaskStatus, default: TaskStatus.TODO })
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;
}
