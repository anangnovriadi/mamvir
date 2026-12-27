# Mamvir backend-api

API untuk Mamvir: NestJS 12, TypeORM, MariaDB (docker).

## Setup pertama kali

```bash
npm install
cp .env.example .env      # isi DATABASE_URL dan JWT_SECRET
# buat database dan user di container MariaDB (sekali saja)
docker exec -it mariadb mariadb -uroot -p -e "CREATE DATABASE mamvir CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE USER 'mamvir'@'%' IDENTIFIED BY 'password'; GRANT ALL ON mamvir.* TO 'mamvir'@'%';"
npm run migration:run     # buat tabel roles dan users (role admin dan user ikut dibuat)
npm run seed              # buat akun admin internal (admin@mamvir.com)
npm run start:dev         # http://localhost:3000/api
```

## Endpoint

Semua di bawah prefix `/api`. Route yang dilindungi butuh header `Authorization: Bearer <accessToken>`.

| Method | Path | Akses | Keterangan |
| --- | --- | --- | --- |
| POST | `/auth/register` | publik | `{ name, email, password }`, selalu role user. 201, atau 409 jika email sudah terdaftar |
| POST | `/auth/login` | publik | `{ email, password }`. 200, atau 401 |
| GET | `/auth/me` | login | profil user yang sedang login |
| GET | `/users?page=1&limit=10&search=` | admin | user dengan role user, terbaru dulu |

Login dan register menjawab:

```json
{
  "accessToken": "eyJ...",
  "tokenType": "Bearer",
  "expiresIn": 43200,
  "expiresAt": "2026-12-27T15:32:41.572Z",
  "user": { "id": "uuid", "name": "Rina", "email": "rina@mail.com", "role": "user", "createdAt": "..." }
}
```

Token berlaku 12 jam (`JWT_TTL`). Setelah itu API menjawab 401 dan klien harus login ulang.

## Perintah

```bash
npm run start:dev                                            # development (watch)
npm run build && npm run start:prod                          # production
npm run migration:generate -- src/database/migrations/Nama   # migrasi dari perubahan entity
npm run migration:create -- src/database/migrations/Nama     # migrasi kosong
npm run migration:run                                        # jalankan migrasi yang belum
npm run migration:revert                                     # batalkan migrasi terakhir
npm run migration:show                                       # status migrasi
npm run seed                                                 # jalankan seeder (aman diulang)
npm test                                                     # unit test
npm run test:e2e                                             # e2e, butuh database yang sudah dimigrasi
npm run lint
```
