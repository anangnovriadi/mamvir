#!/bin/sh
# Sebelum API jalan: terapkan migration yang belum dijalankan, lalu pastikan akun admin ada.
# Keduanya aman diulang setiap container dinyalakan.
set -e

echo "[mamvir] menjalankan migration database"
node node_modules/typeorm/cli.js -d dist/database/data-source.js migration:run

echo "[mamvir] memastikan akun admin"
node dist/database/seeds/run-seeds.js

exec "$@"
