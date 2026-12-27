import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { TimestampedEntity } from '../database/timestamped.entity.js';
import { User } from '../users/user.entity.js';
import { RoleName } from './role-name.enum.js';

@Entity('roles')
export class Role extends TimestampedEntity {
  @PrimaryGeneratedColumn({ type: 'smallint' })
  id: number;

  @Index('UQ_roles_name', { unique: true })
  @Column({ type: 'varchar', length: 50 })
  name: RoleName;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  @OneToMany(() => User, (user) => user.role)
  users: Relation<User[]>;
}
