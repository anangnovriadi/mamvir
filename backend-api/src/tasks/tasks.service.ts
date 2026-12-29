import { Injectable, NotFoundException } from '@nestjs/common';
import { ListTasksQueryDto } from './dto/list-tasks-query.dto.js';
import { TaskResponseDto } from './dto/task-response.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TaskStatus } from './task-status.enum.js';
import { TasksRepository } from './tasks.repository.js';

@Injectable()
export class TasksService {
  constructor(private readonly tasks: TasksRepository) {}

  async list({
    page,
    limit,
    status,
    search,
    sortBy,
    order,
  }: ListTasksQueryDto) {
    const [rows, total] = await this.tasks.findPage({
      page,
      limit,
      status,
      search,
      sortBy,
      order,
    });
    return {
      data: rows.map((task) => TaskResponseDto.from(task)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  summary() {
    return this.tasks.summary();
  }

  async update(id: string, { title, status, dueDate }: UpdateTaskDto) {
    const existing = await this.tasks.findOne(id);
    if (!existing) throw new NotFoundException('Tugas tidak ditemukan');

    const changes: Parameters<TasksRepository['update']>[1] = {};
    if (title !== undefined) changes.title = title;
    if (dueDate !== undefined) changes.dueDate = dueDate;
    if (status !== undefined && status !== existing.status) {
      changes.status = status;
      changes.completedAt = status === TaskStatus.Done ? new Date() : null;
    }
    if (Object.keys(changes).length > 0) await this.tasks.update(id, changes);
    return TaskResponseDto.from((await this.tasks.findOne(id))!);
  }

  async remove(id: string) {
    if (!(await this.tasks.findOne(id)))
      throw new NotFoundException('Tugas tidak ditemukan');
    await this.tasks.delete(id);
  }
}
