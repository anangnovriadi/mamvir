import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceItem } from './service-item.entity.js';
import { ServiceItemsController } from './service-items.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([ServiceItem])],
  controllers: [ServiceItemsController],
})
export class ServiceItemsModule {}
