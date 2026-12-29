import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../database/timestamped.entity.js';
import { Invoice } from '../invoices/invoice.entity.js';
import { ServiceItem } from '../service-items/service-item.entity.js';
import { User } from '../users/user.entity.js';
import { OrderStatus } from './order-status.enum.js';

@Entity('orders')
@Index('IDX_orders_user_id_created_at', ['userId', 'createdAt'])
@Index('IDX_orders_status', ['status'])
export class Order extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Kode pendek untuk ditampilkan, mis. MV-7K2Q9D. */
  @Index('UQ_orders_code', { unique: true })
  @Column({ type: 'varchar', length: 12 })
  code: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'user_id',
    foreignKeyConstraintName: 'FK_orders_user_id',
  })
  user: Relation<User>;

  @Index('IDX_orders_service_id')
  @Column({ name: 'service_id', type: 'smallint' })
  serviceId: number;

  @ManyToOne(() => ServiceItem, { onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'service_id',
    foreignKeyConstraintName: 'FK_orders_service_id',
  })
  service: Relation<ServiceItem>;

  @Column({ type: 'varchar', length: 20, default: OrderStatus.Pending })
  status: OrderStatus;

  /** Catatan dari mahasiswa saat memesan (topik, kebutuhan). */
  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /** Pertama kali admin mengirim file hasil pengerjaan. */
  @Column({
    name: 'delivered_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  deliveredAt: Date | null;

  /** Saat pesanan selesai atau dibatalkan; dasar masa simpan file. */
  @Column({ name: 'closed_at', type: 'datetime', precision: 6, nullable: true })
  closedAt: Date | null;

  /** Pengingat file akan dihapus sudah dikirim ke user. */
  @Column({
    name: 'files_reminded_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  filesRemindedAt: Date | null;

  @OneToOne(() => Invoice, (invoice) => invoice.order)
  invoice: Relation<Invoice> | null;
}
