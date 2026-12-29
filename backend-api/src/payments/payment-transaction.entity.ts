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
import { Invoice } from '../invoices/invoice.entity.js';
import type { PaymentStage } from '../invoices/invoice-payments.js';

export enum TransactionStatus {
  Pending = 'pending',
  Paid = 'paid',
  /** Gagal, dibatalkan, atau kedaluwarsa di Midtrans. */
  Failed = 'failed',
}

/** Satu percobaan bayar lewat Midtrans. Tagihan bisa punya beberapa (mis. yang lama kedaluwarsa). */
@Entity('payment_transactions')
@Index('IDX_payment_transactions_invoice_status', ['invoiceId', 'status'])
export class PaymentTransaction extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'invoice_id', type: 'uuid' })
  invoiceId: string;

  @ManyToOne(() => Invoice, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'invoice_id',
    foreignKeyConstraintName: 'FK_payment_transactions_invoice_id',
  })
  invoice: Relation<Invoice>;

  /** order_id yang dikirim ke Midtrans, unik per percobaan. */
  @Index('UQ_payment_transactions_merchant_order_id', { unique: true })
  @Column({ name: 'merchant_order_id', type: 'varchar', length: 50 })
  merchantOrderId: string;

  /** Token Snap dari Midtrans. */
  @Column({ name: 'snap_token', type: 'varchar', length: 50 })
  snapToken: string;

  @Column({ name: 'payment_url', type: 'varchar', length: 255 })
  paymentUrl: string;

  /** Tahap yang dibayar: tunggal, Pembayaran Awal, atau Pembayaran Akhir. */
  @Column({ type: 'varchar', length: 10, default: 'full' })
  stage: PaymentStage;

  /** Nominal yang ditagihkan ke Midtrans pada percobaan ini. */
  @Column({ type: 'int', unsigned: true })
  amount: number;

  @Column({ type: 'varchar', length: 10, default: TransactionStatus.Pending })
  status: TransactionStatus;

  /** Kode metode yang dipakai membayar (mis. bca_va, qris), diisi saat lunas. */
  @Column({
    name: 'payment_code',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  paymentCode: string | null;

  @Column({ name: 'expires_at', type: 'datetime', precision: 6 })
  expiresAt: Date;

  @Column({ name: 'paid_at', type: 'datetime', precision: 6, nullable: true })
  paidAt: Date | null;
}
