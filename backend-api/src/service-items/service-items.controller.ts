import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServiceItemResponseDto } from './dto/service-item-response.dto.js';
import { ServiceItem } from './service-item.entity.js';

@Controller('services')
export class ServiceItemsController {
  constructor(
    @InjectRepository(ServiceItem)
    private readonly items: Repository<ServiceItem>,
  ) {}

  /** Daftar layanan aktif untuk form pemesanan. */
  @Get()
  @Can.Anyone()
  async list() {
    const items = await this.items.find({
      where: { isActive: true },
      order: { category: 'ASC', id: 'ASC' },
    });
    return items.map((item) => ServiceItemResponseDto.from(item));
  }
}
