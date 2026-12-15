import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  DONE = 'done',
}

export class Task {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Learn NestJS request lifecycle' })
  title: string;

  @ApiPropertyOptional({ example: 'Middleware -> Guards -> Interceptors -> Pipes' })
  description?: string;

  @ApiProperty({ enum: TaskStatus, example: TaskStatus.TODO })
  status: TaskStatus;

  @ApiProperty({ format: 'uuid', description: 'User who created the task' })
  ownerId: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
