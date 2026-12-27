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
import { DocumentSource } from '../document-source.enum.js';

export const DOCUMENT_SORT_FIELDS = [
  'name',
  'uploader',
  'source',
  'size',
  'createdAt',
] as const;
export type DocumentSortField = (typeof DOCUMENT_SORT_FIELDS)[number];

export class ListDocumentsQueryDto extends SortOrderQuery {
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
  @IsEnum(DocumentSource)
  source?: DocumentSource;

  /** Cari nama file, nama user, atau kode pesanan. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;

  /** Kolom urutan tabel dokumen. Tanpa sortBy, urutan bawaan daftar dipakai. */
  @IsOptional()
  @IsIn(DOCUMENT_SORT_FIELDS)
  sortBy?: DocumentSortField;
}
