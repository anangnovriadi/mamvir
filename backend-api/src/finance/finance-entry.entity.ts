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
import {
  type FinanceCategory,
  FinanceEntryType,
} from './finance-entry.enums.js';

/** Pemasukan di luar pesanan dan pengeluaran (server, domain, dan lainnya) yang dicatat admin. */
@Entity('finance_entries')
@Index('IDX_finance_entries_occurred_on', ['occurredOn'])
@Index('IDX_finance_entries_type_occurred_on', ['type', 'occurredOn'])
export class FinanceEntry extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 10 })
  type: FinanceEntryType;

  @Column({ type: 'varchar', length: 30 })
  category: FinanceCategory;

  @Column({ type: 'varchar', length: 150 })
  description: string;

  /** Nominal dalam rupiah, selalu positif; arah ditentukan oleh type. */
  @Column({ type: 'int', unsigned: true })
  amount: number;

  /** Tanggal transaksi (WIB, tanpa jam). */
  @Column({ name: 'occurred_on', type: 'date' })
  occurredOn: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  notes: string | null;

  @Index('IDX_finance_entries_created_by_id')
  @Column({ name: 'created_by_id', type: 'uuid', nullable: true })
  createdById: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({
    name: 'created_by_id',
    foreignKeyConstraintName: 'FK_finance_entries_created_by_id',
  })
  createdBy: Relation<User> | null;
}
