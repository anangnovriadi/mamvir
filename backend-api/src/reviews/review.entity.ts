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
import { User } from '../users/user.entity.js';

/** Ulasan user untuk pesanan yang sudah selesai. Satu pesanan, satu ulasan. */
@Entity('reviews')
@Index('IDX_reviews_rating_created_at', ['rating', 'createdAt'])
export class Review extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('UQ_reviews_order_id', { unique: true })
  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  // ManyToOne + indeks unik di atas: satu ulasan per pesanan tanpa indeks REL_ ganda
  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'order_id',
    foreignKeyConstraintName: 'FK_reviews_order_id',
  })
  order: Relation<Order>;

  @Index('IDX_reviews_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'user_id',
    foreignKeyConstraintName: 'FK_reviews_user_id',
  })
  user: Relation<User>;

  /** 1 sampai 5 bintang. */
  @Column({ type: 'tinyint', unsigned: true })
  rating: number;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  comment: string | null;

  /** Dipilih admin untuk tampil di landing page. */
}
