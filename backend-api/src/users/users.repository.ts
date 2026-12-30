import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isDuplicateEntry } from '../database/db-utils.js';
import { Role } from '../roles/role.entity.js';
import { RoleName } from '../roles/role-name.enum.js';
import type { UserSortField } from './dto/list-users-query.dto.js';
import { User } from './user.entity.js';

/** Semua query tabel users ada di sini. password_hash hanya keluar lewat findCredentials(). */
@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Role) private readonly roles: Repository<Role>,
  ) {}

  /** User beserta role; passwordHash tidak ikut, hanya penanda hasPassword. */
  async findById(id: string) {
    return this.withPasswordFlag(
      await this.users
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .innerJoinAndSelect('user.role', 'role')
        .where('user.id = :id', { id })
        .getOne(),
    );
  }

  /** Akun Google yang sudah pernah tertaut. */
  async findByGoogleId(googleId: string) {
    return this.withPasswordFlag(
      await this.users
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .innerJoinAndSelect('user.role', 'role')
        .where('user.googleId = :googleId', { googleId })
        .getOne(),
    );
  }

  async findByEmail(email: string) {
    return this.withPasswordFlag(
      await this.users
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .innerJoinAndSelect('user.role', 'role')
        .where('user.email = :email', { email })
        .getOne(),
    );
  }

  async linkGoogle(id: string, googleId: string) {
    await this.users.update({ id }, { googleId });
  }

  private withPasswordFlag(user: User | null) {
    if (!user) return null;
    const { passwordHash, ...rest } = user;
    return { ...rest, hasPassword: Boolean(passwordHash) } as User;
  }

  async findCredentials(email: string) {
    const user = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .innerJoinAndSelect('user.role', 'role')
      .where('user.email = :email', { email })
      .getOne();
    if (!user) return null;
    const { passwordHash, ...rest } = user;
    return { user: rest as User, passwordHash };
  }

  async create({
    role: roleName,
    ...data
  }: {
    name: string;
    email: string;
    passwordHash: string | null;
    googleId?: string | null;
    role: RoleName;
  }) {
    const role = await this.roles.findOneByOrFail({ name: roleName });
    try {
      const { id } = await this.users.save(
        this.users.create({ ...data, roleId: role.id }),
      );
      return (await this.findById(id))!;
    } catch (error) {
      // cek lewat constraint unik, bukan lookup dulu: dua request bersamaan tidak bisa lolos dua-duanya
      if (isDuplicateEntry(error)) {
        throw new ConflictException('Email sudah terdaftar. Silakan masuk.');
      }
      throw error;
    }
  }

  /** Ubah data profil (saat ini hanya nama). */
  async updateProfile(
    id: string,
    changes: { name: string; phone?: string | null },
  ) {
    await this.users.update({ id }, changes);
    return this.findById(id);
  }

  async updatePasswordHash(id: string, passwordHash: string) {
    await this.users.update({ id }, { passwordHash });
  }

  /** Daftar user per halaman, dengan pencarian nama atau email dan urutan kolom. */
  findPage(options: {
    role: RoleName;
    page: number;
    limit: number;
    search?: string;
    sortBy: UserSortField;
    order: 'asc' | 'desc';
  }) {
    const query = this.users
      .createQueryBuilder('user')
      .innerJoinAndSelect('user.role', 'role')
      .where('role.name = :role', { role: options.role })
      // sortBy sudah dibatasi DTO ke kolom yang diizinkan; id sebagai penentu urutan yang stabil
      .orderBy(
        `user.${options.sortBy}`,
        options.order === 'asc' ? 'ASC' : 'DESC',
      )
      .addOrderBy('user.id', 'ASC')
      .skip((options.page - 1) * options.limit)
      .take(options.limit);

    if (options.search) {
      query.andWhere('(user.name LIKE :search OR user.email LIKE :search)', {
        search: `%${options.search.replace(/[\\%_]/g, '\\$&')}%`,
      });
    }

    return query.getManyAndCount();
  }
}
