import { RoleName } from '../../roles/role-name.enum.js';
import type { User } from '../user.entity.js';

/** Bentuk user yang dikirim ke klien. Tidak pernah berisi password_hash. */
export class UserResponseDto {
  id: string;
  name: string;
  email: string;
  /** Nomor WhatsApp (62xxx), null bila belum diisi. */
  phone: string | null;
  role: RoleName;
  createdAt: string;

  static from(user: User): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? null,
      role: user.role.name,
      createdAt: user.createdAt.toISOString(),
    };
  }
}

export class PaginatedUsersDto {
  data: UserResponseDto[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}
