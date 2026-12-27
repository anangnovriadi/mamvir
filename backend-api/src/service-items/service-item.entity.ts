import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';
import { TimestampedEntity } from '../database/timestamped.entity.js';
import { ServiceCategory } from './service-category.enum.js';

/** Satu layanan yang bisa dipesan (mis. Bimbingan 1-on-1). */
@Entity('services')
@Index('IDX_services_category', ['category'])
export class ServiceItem extends TimestampedEntity {
  @PrimaryGeneratedColumn({ type: 'smallint' })
  id: number;

  @Column({ type: 'varchar', length: 30 })
  category: ServiceCategory;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  /** Harga mulai dalam rupiah (bilangan bulat). */
  @Column({ type: 'int', unsigned: true })
  price: number;

  /** Satuan harga: sesi, item, halaman. */
  @Column({ type: 'varchar', length: 20 })
  unit: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
}
