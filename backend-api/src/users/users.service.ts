import { Injectable } from '@nestjs/common';
import { RoleName } from '../roles/role-name.enum.js';
import { ListUsersQueryDto } from './dto/list-users-query.dto.js';
import { PaginatedUsersDto, UserResponseDto } from './dto/user-response.dto.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  /** User yang mendaftar sendiri (role user); admin internal tidak ikut. */
  async listRegistered({
    page,
    limit,
    search,
    sortBy,
    order,
  }: ListUsersQueryDto): Promise<PaginatedUsersDto> {
    const [rows, total] = await this.users.findPage({
      role: RoleName.User,
      page,
      limit,
      search,
      sortBy,
      order,
    });
    return {
      data: rows.map((user) => UserResponseDto.from(user)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
