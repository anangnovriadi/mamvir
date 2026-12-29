import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../database/timestamped.entity.js';
import { Role } from '../roles/role.entity.js';

@Entity('users')
export class User extends TimestampedEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  /** Nomor WhatsApp opsional, format 62xxx tanpa spasi. */
  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  /** Selalu disimpan huruf kecil (lihat DTO), unik di database. */
  @Index('UQ_users_email', { unique: true })
  @Column({ type: 'varchar', length: 255 })
  email: string;

  /** Tidak ikut terbaca kecuali diminta eksplisit, agar tidak bocor ke respons. */
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    select: false,
  })
  passwordHash: string;

  @Index('IDX_users_role_id')
  @Column({ name: 'role_id', type: 'smallint' })
  roleId: number;

  @ManyToOne(() => Role, (role) => role.users, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'role_id', foreignKeyConstraintName: 'FK_users_role_id' })
  // Relation<> mencegah circular import ESM antara User dan Role
  role: Relation<Role>;
}
