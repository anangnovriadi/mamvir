import {
  CreateDateColumn,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { OrderMessage } from '../orders/order-message.entity.js';
import { Order } from '../orders/order.entity.js';
import { User } from '../users/user.entity.js';
import { DocumentSource } from './document-source.enum.js';

/** File yang diunggah ke sebuah pesanan. Isinya disimpan di disk, bukan di database. */
@Entity('documents')
@Index('IDX_documents_order_id', ['orderId'])
@Index('IDX_documents_created_at', ['createdAt'])
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'order_id',
    foreignKeyConstraintName: 'FK_documents_order_id',
  })
  order: Relation<Order>;

  @Index('IDX_documents_uploader_id')
  @Column({ name: 'uploader_id', type: 'uuid' })
  uploaderId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'uploader_id',
    foreignKeyConstraintName: 'FK_documents_uploader_id',
  })
  uploader: Relation<User>;

  /** Pesan diskusi yang membawa file ini (jika dikirim lewat diskusi). */
  @Index('IDX_documents_message_id')
  @Column({ name: 'message_id', type: 'uuid', nullable: true })
  messageId: string | null;

  @ManyToOne(() => OrderMessage, (message) => message.attachments, {
    onDelete: 'SET NULL',
  })
  @JoinColumn({
    name: 'message_id',
    foreignKeyConstraintName: 'FK_documents_message_id',
  })
  message: Relation<OrderMessage> | null;

  @Column({ type: 'varchar', length: 30 })
  source: DocumentSource;

  /** Nama file asli dari pengunggah. */
  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  originalName: string;

  /** Nama file di disk (acak, tanpa input user). */
  @Column({ name: 'stored_name', type: 'varchar', length: 100 })
  storedName: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 150 })
  mimeType: string;

  /** Ukuran dalam byte. */
  @Column({ type: 'int', unsigned: true })
  size: number;

  /** Batas simpan isi file; null untuk file hasil yang masih terkunci (belum mulai dihitung). */
  @Index('IDX_documents_expires_at')
  @Column({
    name: 'expires_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  expiresAt: Date | null;

  /** Isi file dihapus otomatis setelah masa simpan berakhir; datanya tetap ada. */
  @Column({
    name: 'file_deleted_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  fileDeletedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;
}
