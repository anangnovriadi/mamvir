import { type TaskStatus } from './tasks-api'

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'Belum Dikerjakan',
  in_progress: 'Dikerjakan',
  done: 'Selesai',
}

export const TASK_STATUSES = Object.keys(TASK_STATUS_LABELS) as TaskStatus[]
