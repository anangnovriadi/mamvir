import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SortOrderQuery } from '../../database/sort.js';
import { OrderStatus } from '../order-status.enum.js';

export const ORDER_SORT_FIELDS = [
  'service',
  'customer',
  'createdAt',
  'amount',
  'status',
] as const;
export type OrderSortField = (typeof ORDER_SORT_FIELDS)[number];

export class ListOrdersQueryDto extends SortOrderQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  /** Cari kode pesanan, nama layanan, atau nama mahasiswa (khusus admin). */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;

  /** Kolom urutan tabel pesanan. Tanpa sortBy, urutan bawaan daftar dipakai. */
  @IsOptional()
  @IsIn(ORDER_SORT_FIELDS)
  sortBy?: OrderSortField;
}
