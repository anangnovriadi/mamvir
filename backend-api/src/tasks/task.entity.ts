import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../database/timestamped.entity.js';
import { Order } from '../orders/order.entity.js';
import { TaskStatus } from './task-status.enum.js';

/** Pekerjaan admin (mentor) untuk pesanan yang sudah dibayar; tampil ke user sebagai progres. */
@Entity('tasks')
@Index('IDX_tasks_order_id', ['orderId'])
@Index('IDX_tasks_status_due_date', ['status', 'dueDate'])
export class Task extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'order_id',
    foreignKeyConstraintName: 'FK_tasks_order_id',
  })
  order: Relation<Order>;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 20, default: TaskStatus.Todo })
  status: TaskStatus;

  /** Tenggat (tanggal saja, tanpa jam). */
  @Column({ name: 'due_date', type: 'date', nullable: true })
  dueDate: string | null;

  @Column({
    name: 'completed_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  completedAt: Date | null;
}
