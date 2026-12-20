#!/usr/bin/env bash
set -euo pipefail

# Skrip deploy hemat RAM untuk Termux (Android) menggunakan SQLite (node:sqlite)
cd "$(dirname "$0")/.."

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js belum terpasang di Termux. Jalankan: pkg install nodejs-lts"
  exit 1
fi

EXTRA_FLAGS=""
if ! node -e "const m = process.getBuiltinModule('node:sqlite'); if (!m || !m.DatabaseSync) process.exit(1);" >/dev/null 2>&1; then
  if node --experimental-sqlite -e "const m = process.getBuiltinModule('node:sqlite'); if (!m || !m.DatabaseSync) process.exit(1);" >/dev/null 2>&1; then
    EXTRA_FLAGS="--experimental-sqlite"
  else
    echo "Error: Versi Node.js Anda ($(node -v)) belum mendukung node:sqlite. Jalankan: pkg upgrade nodejs"
    exit 1
  fi
fi

export NODE_OPTIONS="--max-old-space-size=${MAX_RAM_MB:-512} ${EXTRA_FLAGS}"
export DATABASE_URL="${DATABASE_URL:-sqlite://.data/quiz.db}"
export PORT="${PORT:-3000}"

if [ ! -f ".env.local" ]; then
  cp .env.example .env.local
fi

echo "[1/3] Menyiapkan database SQLite di ${DATABASE_URL}..."
npm run db:seed

if [ ! -d ".next" ]; then
  echo "[2/3] Membangun aplikasi Next.js..."
  npm run build
else
  echo "[2/3] Folder .next sudah tersedia (lewati build)."
fi

echo "[3/3] Menjalankan server pada port ${PORT} (hemat RAM)..."
exec npx next start -H 0.0.0.0 -p "${PORT}"
