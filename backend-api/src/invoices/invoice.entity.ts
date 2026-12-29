import {
  Column,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../database/timestamped.entity.js';
import { Order } from '../orders/order.entity.js';
import { InvoiceStatus } from './invoice-status.enum.js';

/**
 * Satu tagihan per pesanan, dibayar lewat Midtrans. Layanan selain Tutoring dibayar dua tahap:
 * Pembayaran Awal 50% sebelum dikerjakan, Pembayaran Akhir untuk membuka file hasil.
 */
@Entity('invoices')
@Index('IDX_invoices_status', ['status'])
export class Invoice extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Kode untuk ditampilkan, mis. INV-7K2Q9D. */
  @Index('UQ_invoices_code', { unique: true })
  @Column({ type: 'varchar', length: 12 })
  code: string;

  // unik lewat relasi one-to-one (index REL_ dibuat TypeORM)
  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @OneToOne(() => Order, (order) => order.invoice, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'order_id',
    foreignKeyConstraintName: 'FK_invoices_order_id',
  })
  order: Relation<Order>;

  /** Nominal dalam rupiah. Awalnya harga mulai layanan, bisa disesuaikan admin. */
  @Column({ type: 'int', unsigned: true })
  amount: number;

  @Column({ type: 'varchar', length: 10, default: InvoiceStatus.Unpaid })
  status: InvoiceStatus;

  /** Dibayar dua tahap (Pembayaran Awal dan Pembayaran Akhir). */
  @Column({ type: 'boolean', default: false })
  installment: boolean;

  /** Nominal Pembayaran Awal yang sudah diterima; 0 selama belum dibayar. */
  @Column({
    name: 'initial_amount',
    type: 'int',
    unsigned: true,
    default: 0,
  })
  initialAmount: number;

  @Column({
    name: 'initial_paid_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  initialPaidAt: Date | null;

  /** Waktu lunas penuh (pembayaran tunggal atau Pembayaran Akhir). */
  @Column({ name: 'paid_at', type: 'datetime', precision: 6, nullable: true })
  paidAt: Date | null;

  /** Kode metode bayar (mis. bca_va, qris); null selama belum lunas. */
  @Column({
    name: 'payment_method',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  paymentMethod: string | null;

  /** Potongan payment gateway (sudah termasuk PPN). Dana bersih = amount - gatewayFee. */
  @Column({
    name: 'gateway_fee',
    type: 'int',
    unsigned: true,
    default: 0,
  })
  gatewayFee: number;
}
