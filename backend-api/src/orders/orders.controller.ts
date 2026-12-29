import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import type { User } from '../users/user.entity.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { ListOrdersQueryDto } from './dto/list-orders-query.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import { OrdersPolicy } from './orders.policy.js';
import { OrdersService } from './orders.service.js';

/**
 * Pesanan layanan. Mahasiswa hanya melihat pesanannya sendiri (pesanan orang lain = 404),
 * admin (sekaligus mentor) melihat semua.
 */
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Can(OrdersPolicy, 'create')
  create(@CurrentUser() user: User, @Body() body: CreateOrderDto) {
    return this.ordersService.create(user, body);
  }

  @Get()
  @Can.Anyone()
  list(@CurrentUser() user: User, @Query() query: ListOrdersQueryDto) {
    return this.ordersService.list(user, query);
  }

  /** Layanan dengan pesanan yang belum dibayar milik user yang login. */
  @Get('unpaid-services')
  @Can.Anyone()
  unpaidServices(@CurrentUser() user: User) {
    return this.ordersService.unpaidServices(user);
  }

  @Get(':id')
  @Can.Anyone()
  get(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.get(user, id);
  }

  @Patch(':id/status')
  @Can(OrdersPolicy, 'updateStatus')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, body.status);
  }

  /** Progres pengerjaan pesanan (langkah kerja dari menu Tugas). */
  @Get(':id/progress')
  @Can.Anyone()
  progress(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.progress(user, id);
  }

  @Get(':id/messages')
  @Can.Anyone()
  listMessages(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ordersService.listMessages(user, id);
  }

  @Post(':id/messages')
  @Can.Anyone()
  addMessage(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CreateMessageDto,
  ) {
    return this.ordersService.addMessage(user, id, body);
  }
}
