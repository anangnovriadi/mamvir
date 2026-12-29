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
import { ScheduleMode, ScheduleStatus } from './schedule.enums.js';

/** Sesi terjadwal untuk sebuah pesanan (mis. bimbingan atau simulasi sidang). */
@Entity('schedules')
@Index('IDX_schedules_starts_at', ['startsAt'])
@Index('IDX_schedules_order_id', ['orderId'])
export class Schedule extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'order_id',
    foreignKeyConstraintName: 'FK_schedules_order_id',
  })
  order: Relation<Order>;

  @Column({ type: 'varchar', length: 150 })
  title: string;

  /** Waktu mulai, disimpan dalam UTC. */
  @Column({ name: 'starts_at', type: 'datetime', precision: 0 })
  startsAt: Date;

  @Column({ name: 'duration_minutes', type: 'smallint', unsigned: true })
  durationMinutes: number;

  @Column({ type: 'varchar', length: 10 })
  mode: ScheduleMode;

  /** Link meeting (online) atau alamat tempat (tatap muka). */
  @Column({ type: 'varchar', length: 500, nullable: true })
  location: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /** Acara Google Calendar yang membawa link Meet otomatis; null jika link diisi manual. */
  @Column({
    name: 'google_event_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  googleEventId: string | null;

  @Column({ type: 'varchar', length: 20, default: ScheduleStatus.Scheduled })
  status: ScheduleStatus;
}
