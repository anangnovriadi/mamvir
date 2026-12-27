import { IsEnum } from 'class-validator';
import { OrderStatus } from '../order-status.enum.js';

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus, { message: 'Status tidak valid' })
  status: OrderStatus;
}
