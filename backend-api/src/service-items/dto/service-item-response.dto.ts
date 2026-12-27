import { ServiceCategory } from '../service-category.enum.js';
import type { ServiceItem } from '../service-item.entity.js';

export class ServiceItemResponseDto {
  id: number;
  category: ServiceCategory;
  name: string;
  description: string | null;
  price: number;
  unit: string;

  static from(item: ServiceItem): ServiceItemResponseDto {
    return {
      id: item.id,
      category: item.category,
      name: item.name,
      description: item.description,
      price: item.price,
      unit: item.unit,
    };
  }
}
