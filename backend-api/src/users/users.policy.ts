import { Policy } from '@nestjs/authorization';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from './user.entity.js';

@Policy()
export class UsersPolicy {
  /** Melihat daftar user hanya untuk admin (internal). */
  list(user: User | null) {
    return user?.role.name === RoleName.Admin;
  }
}
