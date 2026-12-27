import { CreateDateColumn, UpdateDateColumn } from 'typeorm';

/** Kolom waktu bersama untuk semua tabel, disimpan dalam UTC. */
export abstract class TimestampedEntity {
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;
}
