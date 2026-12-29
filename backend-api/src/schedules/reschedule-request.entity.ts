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
import { User } from '../users/user.entity.js';
import { Schedule } from './schedule.entity.js';

export enum RescheduleStatus {
  Pending = 'pending',
  Approved = 'approved',
  Rejected = 'rejected',
}

/** Permintaan user untuk memindahkan sesi; mentor (admin) menyetujui atau menolak. */
@Entity('reschedule_requests')
@Index('IDX_reschedule_requests_schedule_status', ['scheduleId', 'status'])
export class RescheduleRequest extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'schedule_id', type: 'uuid' })
  scheduleId: string;

  @ManyToOne(() => Schedule, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'schedule_id',
    foreignKeyConstraintName: 'FK_reschedule_requests_schedule_id',
  })
  schedule: Relation<Schedule>;

  @Index('IDX_reschedule_requests_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'user_id',
    foreignKeyConstraintName: 'FK_reschedule_requests_user_id',
  })
  user: Relation<User>;

  /** Waktu mulai yang diusulkan user (UTC). */
  @Column({ name: 'proposed_starts_at', type: 'datetime', precision: 6 })
  proposedStartsAt: Date;

  @Column({ type: 'varchar', length: 500, nullable: true })
  reason: string | null;

  @Column({ type: 'varchar', length: 10, default: RescheduleStatus.Pending })
  status: RescheduleStatus;

  /** Catatan mentor, wajib saat menolak. */
  @Column({
    name: 'response_note',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  responseNote: string | null;

  @Index('IDX_reschedule_requests_reviewed_by_id')
  @Column({ name: 'reviewed_by_id', type: 'uuid', nullable: true })
  reviewedById: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({
    name: 'reviewed_by_id',
    foreignKeyConstraintName: 'FK_reschedule_requests_reviewed_by_id',
  })
  reviewedBy: Relation<User> | null;

  @Column({
    name: 'reviewed_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  reviewedAt: Date | null;
}
