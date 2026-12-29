import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isDuplicateEntry } from '../database/db-utils.js';
import { NotificationType } from '../notifications/notification-type.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { Order } from '../orders/order.entity.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';
import { ListReviewsQueryDto, SaveReviewDto } from './dto/review-input.dto.js';
import { Review } from './review.entity.js';

const isAdmin = (user: User) => user.role.name === RoleName.Admin;

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly notifications: NotificationsService,
  ) {}

  private dto(review: Review) {
    return {
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString(),
      updatedAt: review.updatedAt.toISOString(),
      order: {
        id: review.order.id,
        code: review.order.code,
        serviceName: review.order.service.name,
      },
      customer: { id: review.user.id, name: review.user.name },
    };
  }

  private findByOrder(orderId: string) {
    return this.reviews.findOne({
      where: { orderId },
      relations: { order: { service: true }, user: true },
    });
  }

  /** Pesanan yang boleh diakses: admin semua, user hanya miliknya (selain itu 404). */
  private async visibleOrder(user: User, orderId: string) {
    const order = await this.orders.findOne({
      where: isAdmin(user) ? { id: orderId } : { id: orderId, userId: user.id },
      relations: { service: true },
    });
    if (!order) throw new NotFoundException('Pesanan tidak ditemukan');
    return order;
  }

  async forOrder(user: User, orderId: string) {
    await this.visibleOrder(user, orderId);
    const review = await this.findByOrder(orderId);
    return review ? this.dto(review) : null;
  }

  /** Buat atau ubah ulasan. Hanya pemesan, dan hanya setelah pesanan selesai. */
  async save(user: User, orderId: string, dto: SaveReviewDto) {
    const order = await this.visibleOrder(user, orderId);
    if (order.userId !== user.id) {
      throw new BadRequestException('Ulasan diberikan oleh user pemesan');
    }
    if (order.status !== OrderStatus.Completed) {
      throw new BadRequestException(
        'Ulasan bisa diberikan setelah pesanan selesai',
      );
    }
    const comment = dto.comment || null;
    const existing = await this.reviews.findOneBy({ orderId });
    if (existing) {
      await this.reviews.update(
        { id: existing.id },
        { rating: dto.rating, comment },
      );
    } else {
      try {
        await this.reviews.insert({
          orderId,
          userId: user.id,
          rating: dto.rating,
          comment,
        });
      } catch (error) {
        // dua kiriman bersamaan: constraint unik order_id yang menjaga
        if (isDuplicateEntry(error)) {
          throw new ConflictException('Pesanan ini sudah punya ulasan');
        }
        throw error;
      }
      await this.notifications.notifyAdmins({
        type: NotificationType.Review,
        title: `Ulasan ${dto.rating} bintang dari ${user.name}`,
        body: comment ?? `Untuk ${order.service.name}, tanpa komentar.`,
        orderId,
      });
    }
    return this.dto((await this.findByOrder(orderId))!);
  }

  async list({ page, limit, rating }: ListReviewsQueryDto) {
    const query = this.reviews
      .createQueryBuilder('review')
      .innerJoinAndSelect('review.order', 'order')
      .innerJoinAndSelect('order.service', 'service')
      .innerJoinAndSelect('review.user', 'user')
      .orderBy('review.createdAt', 'DESC')
      .addOrderBy('review.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);
    if (rating) query.andWhere('review.rating = :rating', { rating });
    const [rows, total] = await query.getManyAndCount();
    return {
      data: rows.map((review) => this.dto(review)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Rata-rata rating, jumlah ulasan, dan jumlah per bintang. */
  async summary() {
    const rows = await this.reviews
      .createQueryBuilder('review')
      .select('review.rating', 'rating')
      .addSelect('COUNT(*)', 'count')
      .groupBy('review.rating')
      .getRawMany<{ rating: number; count: string }>();
    const byRating = [5, 4, 3, 2, 1].map((star) => ({
      rating: star,
      count: Number(
        rows.find((row) => Number(row.rating) === star)?.count ?? 0,
      ),
    }));
    const total = byRating.reduce((sum, row) => sum + row.count, 0);
    const average = total
      ? Math.round(
          (byRating.reduce((sum, row) => sum + row.rating * row.count, 0) /
            total) *
            10,
        ) / 10
      : null;
    return { total, average, byRating };
  }
}
