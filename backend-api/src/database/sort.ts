import { IsIn, IsOptional } from 'class-validator';

export const SORT_ORDERS = ['asc', 'desc'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

/** Arah urutan untuk query builder. */
export const sqlDirection = (order: SortOrder) =>
  order === 'asc' ? ('ASC' as const) : ('DESC' as const);

/** Arah urutan bersama; dipakai bersama sortBy di DTO daftar. */
export class SortOrderQuery {
  @IsOptional()
  @IsIn(SORT_ORDERS)
  order: SortOrder = 'desc';
}
