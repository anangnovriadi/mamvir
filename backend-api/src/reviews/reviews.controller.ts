import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';
import { ListReviewsQueryDto, SaveReviewDto } from './dto/review-input.dto.js';
import { ReviewsPolicy } from './reviews.policy.js';
import { ReviewsService } from './reviews.service.js';

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('reviews')
  @Can(ReviewsPolicy, 'manage')
  list(@Query() query: ListReviewsQueryDto) {
    return this.reviews.list(query);
  }

  @Get('reviews/summary')
  @Can(ReviewsPolicy, 'manage')
  summary() {
    return this.reviews.summary();
  }

  /** Ulasan satu pesanan (pemesan atau admin); null jika belum ada. */
  @Get('orders/:orderId/review')
  @Can.Anyone()
  forOrder(
    @CurrentUser() user: User,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.reviews.forOrder(user, orderId);
  }

  /** Buat atau ubah ulasan untuk pesanan yang sudah selesai. */
  @Put('orders/:orderId/review')
  @Can.Anyone()
  save(
    @CurrentUser() user: User,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() body: SaveReviewDto,
  ) {
    return this.reviews.save(user, orderId, body);
  }
}
