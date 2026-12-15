import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { Task, TaskStatus } from './entities/task.entity.js';

/**
 * Plain business logic. In-memory storage keeps the example focused on the
 * request lifecycle (data resets on restart). Swap the Map for Prisma later.
 */
@Injectable()
export class TasksService {
  private readonly tasks = new Map<string, Task>();

  create(dto: CreateTaskDto, ownerId: string): Task {
    const now = new Date();
    const task: Task = {
      id: randomUUID(),
      title: dto.title,
      description: dto.description,
      status: dto.status ?? TaskStatus.TODO,
      ownerId,
      createdAt: now,
      updatedAt: now,
    };
    this.tasks.set(task.id, task);
    return task;
  }

  findAll(status?: TaskStatus): Task[] {
    const all = [...this.tasks.values()];
    const filtered = status ? all.filter((t) => t.status === status) : all;
    return filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  /** Used by the guard: returns undefined instead of throwing. */
  findRaw(id: string): Task | undefined {
    return this.tasks.get(id);
  }

  findOne(id: string): Task {
    const task = this.tasks.get(id);
    if (!task) throw new NotFoundException(`Task with id ${id} not found`);
    return task;
  }

  update(id: string, dto: UpdateTaskDto): Task {
    const task = this.findOne(id);
    const updated: Task = {
      ...task,
      ...(dto.title !== undefined && { title: dto.title }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.status !== undefined && { status: dto.status }),
      updatedAt: new Date(),
    };
    this.tasks.set(id, updated);
    return updated;
  }

  remove(id: string): Task {
    const task = this.findOne(id);
    this.tasks.delete(id);
    return task;
  }
}
