import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Jam mulai sesi yang dibuka admin setiap minggu, dalam WIB.
 * Satu baris = satu slot 60 menit, mis. Senin 19:00.
 */
@Entity('schedule_availability')
@Index('UQ_schedule_availability_weekday_time', ['weekday', 'startTime'], {
  unique: true,
})
export class ScheduleAvailability {
  @PrimaryGeneratedColumn({ type: 'smallint', unsigned: true })
  id: number;

  /** 1 Senin sampai 7 Minggu. */
  @Column({ type: 'tinyint', unsigned: true })
  weekday: number;

  /** Jam mulai WIB, format HH:mm. */
  @Column({ name: 'start_time', type: 'char', length: 5 })
  startTime: string;
}
