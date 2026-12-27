import { Policy } from '@nestjs/authorization';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';

@Policy()
export class DocumentsPolicy {
  /** Melihat dan menghapus semua dokumen: admin. */
  manage(user: User | null) {
    return user?.role.name === RoleName.Admin;
  }
}
