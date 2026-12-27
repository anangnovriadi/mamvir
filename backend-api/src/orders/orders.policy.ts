import { Policy } from '@nestjs/authorization';
import { RoleName } from '../roles/role-name.enum.js';
import type { User } from '../users/user.entity.js';

@Policy()
export class OrdersPolicy {
  /** Memesan layanan: mahasiswa (role user). */
  create(user: User | null) {
    return user?.role.name === RoleName.User;
  }

  /** Mengubah status pesanan: admin (sekaligus mentor). */
  updateStatus(user: User | null) {
    return user?.role.name === RoleName.Admin;
  }
}
