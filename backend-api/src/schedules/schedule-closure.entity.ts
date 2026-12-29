import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Tanggal mentor libur (WIB); tidak ada slot yang bisa dipilih di tanggal ini. */
@Entity('schedule_closures')
@Index('UQ_schedule_closures_date', ['date'], { unique: true })
export class ScheduleClosure {
  @PrimaryGeneratedColumn({ type: 'smallint', unsigned: true })
  id: number;

  /** Tanggal WIB, format yyyy-MM-dd. */
  @Column({ type: 'char', length: 10 })
  date: string;

  /** Keterangan untuk admin, mis. Tahun Baru. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  note: string | null;
}
