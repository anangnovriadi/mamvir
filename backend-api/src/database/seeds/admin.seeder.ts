import { PasswordHasher } from '@nestjs/authentication';
import type { DataSource } from 'typeorm';
import { Role } from '../../roles/role.entity.js';
import { RoleName } from '../../roles/role-name.enum.js';
import { User } from '../../users/user.entity.js';

// akun admin internal untuk login pertama ke admin-ui
const ADMIN = {
  name: 'Admin Mamvir',
  email: 'admin@mamvir.com',
  password: 'Admin123@',
};

/** Membuat akun admin internal. Aman dijalankan berulang: jika email sudah ada, tidak ada yang diubah. */
export async function seedAdmin(dataSource: DataSource) {
  const { name, email, password } = ADMIN;
  const role = await dataSource
    .getRepository(Role)
    .findOneByOrFail({ name: RoleName.Admin });
  const passwordHash = await new PasswordHasher().hash(password);

  const result = await dataSource
    .createQueryBuilder()
    .insert()
    .into(User)
    .values({ name, email, passwordHash, roleId: role.id })
    .orIgnore() // INSERT IGNORE
    .execute();

  // MariaDB memakai INSERT ... RETURNING: baris kosong berarti email sudah ada
  const raw = result.raw as unknown[] | { affectedRows?: number };
  const inserted = Array.isArray(raw) ? raw.length : (raw.affectedRows ?? 0);
  return inserted > 0
    ? `Admin ${email} dibuat`
    : `Admin ${email} sudah ada, dilewati`;
}
