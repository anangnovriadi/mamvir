# Deploy Mamvir ke VPS (Docker)

Satu VPS menjalankan tiga container lewat `docker compose`:

| Container | Isi |
|---|---|
| `caddy` | HTTPS otomatis (Let's Encrypt), landing page dan dashboard sebagai file statis, API di `/api` |
| `api` | API NestJS; menjalankan migration dan memastikan akun admin setiap kali menyala |
| `mariadb` | Database, data di volume `mariadb-data` |

| Alamat | Isi |
|---|---|
| `https://<SITE_DOMAIN>` (dan `www`) | Landing page (`frontend/`) |
| `https://<APP_DOMAIN>` | Dashboard (`admin-ui/`) |
| `https://<APP_DOMAIN>/api` | API |

File dokumen disimpan di Cloudflare R2.

## 1. Siapkan VPS (sekali)

Ubuntu 24.04, login sebagai root:

```bash
# Docker
curl -fsSL https://get.docker.com | sh

# firewall: hanya SSH, HTTP, HTTPS
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable

# swap 2 GB, cadangan saat build image
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

## 2. Arahkan DNS

Di pengelola DNS domain (Hostinger atau Cloudflare), buat record **A** ke IP VPS untuk
`@` (domain utama), `www`, dan `app`. Di Cloudflare, set **DNS only** (awan abu-abu) agar
Caddy bisa membuat sertifikat HTTPS sendiri. Record MX email jangan diubah.

## 3. Deploy pertama

```bash
git clone https://github.com/<akun>/mamvir.git /opt/mamvir
cd /opt/mamvir
cp .env.example .env
nano .env        # isi domain, password database, JWT_SECRET, R2, Midtrans
docker compose up -d --build
docker compose ps            # tunggu api "healthy"
docker compose logs -f api   # migration dan pembuatan akun admin terlihat di sini
```

Buka `https://<APP_DOMAIN>`, login dengan akun admin dari seeder, lalu **segera ganti
kata sandinya** di menu Pengaturan.

Di dashboard Midtrans, isi Payment Notification URL dengan
`https://<APP_DOMAIN>/api/payments/midtrans/notification` (juga dikirim otomatis per transaksi).

## 4. Update aplikasi

```bash
cd /opt/mamvir
git pull
docker compose up -d --build
docker image prune -f        # hapus image lama agar disk tidak penuh
```

Migration baru dijalankan otomatis saat container `api` menyala.

## 5. Backup database harian

```bash
mkdir -p /opt/backups
crontab -e
```

Tambahkan baris berikut (setiap hari pukul 03.00, simpan 14 hari terakhir):

```cron
0 3 * * * cd /opt/mamvir && docker compose exec -T mariadb sh -c 'mariadb-dump -u root -p"$MARIADB_ROOT_PASSWORD" --single-transaction "$MARIADB_DATABASE"' | gzip > /opt/backups/mamvir-$(date +\%F).sql.gz && find /opt/backups -name '*.sql.gz' -mtime +14 -delete
```

Salin backup ke tempat lain secara berkala (mis. bucket R2 terpisah), jangan hanya di VPS.

Memulihkan backup:

```bash
gunzip -c /opt/backups/mamvir-2027-01-01.sql.gz | docker compose exec -T mariadb sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE"'
```

## Perintah berguna

```bash
docker compose logs -f api          # log API
docker compose restart api          # nyalakan ulang API
docker compose exec mariadb sh -c 'mariadb -u root -p"$MARIADB_ROOT_PASSWORD" "$MARIADB_DATABASE"'   # konsol database
curl https://<APP_DOMAIN>/api/health # cek API dan database
```

## Catatan

- `.env` berisi rahasia; jangan di-commit.
- Alamat API dibakukan ke dashboard saat build. Setelah mengubah `APP_DOMAIN` atau `SITE_DOMAIN`, jalankan
  `docker compose up -d --build` lagi.
- Bila data lama dari laptop ikut dipindah, salin file dokumen ke R2 sekali dengan
  `docker compose exec api npm run storage:upload-r2` (folder `uploads/` disalin dulu ke volume).
