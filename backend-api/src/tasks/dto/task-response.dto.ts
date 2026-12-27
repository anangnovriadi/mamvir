import { TaskStatus } from '../task-status.enum.js';
import type { Task } from '../task.entity.js';

export class TaskResponseDto {
  id: string;
  title: string;
  status: TaskStatus;
  dueDate: string | null;
  completedAt: string | null;
  order: { id: string; code: string; serviceName: string };
  customer: { id: string; name: string };
  createdAt: string;

  static from(task: Task): TaskResponseDto {
    return {
      id: task.id,
      title: task.title,
      status: task.status,
      dueDate: task.dueDate,
      completedAt: task.completedAt?.toISOString() ?? null,
      order: {
        id: task.order.id,
        code: task.order.code,
        serviceName: task.order.service.name,
      },
      customer: { id: task.order.user.id, name: task.order.user.name },
      createdAt: task.createdAt.toISOString(),
    };
  }
}
