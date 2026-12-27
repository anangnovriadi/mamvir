import {
  CreateDateColumn,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Document } from '../documents/document.entity.js';
import { User } from '../users/user.entity.js';
import { Order } from './order.entity.js';

/** Pesan diskusi antara mahasiswa dan mentor (admin) dalam satu pesanan. */
@Entity('order_messages')
@Index('IDX_order_messages_order_id_created_at', ['orderId', 'createdAt'])
export class OrderMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'order_id',
    foreignKeyConstraintName: 'FK_order_messages_order_id',
  })
  order: Relation<Order>;

  @Index('IDX_order_messages_sender_id')
  @Column({ name: 'sender_id', type: 'uuid' })
  senderId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'sender_id',
    foreignKeyConstraintName: 'FK_order_messages_sender_id',
  })
  sender: Relation<User>;

  @Column({ type: 'text' })
  body: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  /** File yang dikirim bersama pesan ini. */
  @OneToMany(() => Document, (document) => document.message)
  attachments: Relation<Document[]>;
}
