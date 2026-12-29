import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { type SortOrder, sqlDirection } from '../database/sort.js';
import type { DocumentSortField } from './dto/list-documents-query.dto.js';
import { DocumentSource } from './document-source.enum.js';
import { Document } from './document.entity.js';

@Injectable()
export class DocumentsRepository {
  constructor(
    @InjectRepository(Document)
    private readonly documents: Repository<Document>,
  ) {}

  private baseQuery() {
    return this.documents
      .createQueryBuilder('document')
      .innerJoinAndSelect('document.order', 'order')
      .innerJoinAndSelect('order.service', 'service')
      .leftJoinAndSelect('order.invoice', 'invoice')
      .innerJoinAndSelect('document.uploader', 'uploader')
      .innerJoinAndSelect('uploader.role', 'role');
  }

  findOne(id: string) {
    return this.baseQuery().where('document.id = :id', { id }).getOne();
  }

  findPage(options: {
    page: number;
    limit: number;
    source?: DocumentSource;
    search?: string;
    sortBy?: DocumentSortField;
    order?: SortOrder;
    /** Isi untuk user: hanya dokumen di pesanan miliknya. */
    userId?: string;
  }) {
    const direction = sqlDirection(options.order ?? 'desc');
    const column = {
      name: 'document.originalName',
      uploader: 'uploader.name',
      source: 'document.source',
      size: 'document.size',
      createdAt: 'document.createdAt',
    }[options.sortBy ?? 'createdAt'];
    const query = this.baseQuery()
      .orderBy(column, options.sortBy ? direction : 'DESC')
      .addOrderBy('document.createdAt', 'DESC')
      .addOrderBy('document.id', 'ASC')
      .offset((options.page - 1) * options.limit)
      .limit(options.limit);
    if (options.userId)
      query.andWhere('order.userId = :userId', { userId: options.userId });
    if (options.source)
      query.andWhere('document.source = :source', { source: options.source });
    if (options.search) {
      query.andWhere(
        '(document.originalName LIKE :search OR uploader.name LIKE :search OR order.code LIKE :search)',
        { search: `%${options.search.replace(/[\\%_]/g, '\\$&')}%` },
      );
    }
    return query.getManyAndCount();
  }

  /** Jumlah file dan total ukuran; untuk user hanya dari pesanannya. */
  async summary(userId?: string) {
    const query = this.documents
      .createQueryBuilder('document')
      .innerJoin('document.order', 'order')
      .select('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(document.size), 0)', 'totalSize');
    if (userId) query.where('order.userId = :userId', { userId });
    const row = await query.getRawOne<{ count: string; totalSize: string }>();
    return {
      count: Number(row?.count ?? 0),
      totalSize: Number(row?.totalSize ?? 0),
    };
  }

  async create(
    data: Omit<Document, 'id' | 'createdAt' | 'order' | 'uploader' | 'message'>,
  ) {
    const { id } = await this.documents.save(this.documents.create(data));
    return (await this.findOne(id))!;
  }
}
