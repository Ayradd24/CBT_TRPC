#!/usr/bin/env bash
set -euo pipefail

# Skrip deploy hemat RAM untuk Termux (Android) menggunakan MariaDB + mysql2 (pure JS)
cd "$(dirname "$0")/.."

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js belum terpasang di Termux. Jalankan: pkg install nodejs-lts"
  exit 1
fi

MARIADBD_BIN=""
if command -v mariadbd >/dev/null 2>&1; then
  MARIADBD_BIN="mariadbd"
elif command -v mysqld >/dev/null 2>&1; then
  MARIADBD_BIN="mysqld"
else
  echo "Error: MariaDB belum terpasang di Termux. Jalankan: pkg update && pkg install mariadb"
  exit 1
fi

INSTALL_DB_BIN="mariadb-install-db"
if ! command -v "$INSTALL_DB_BIN" >/dev/null 2>&1; then
  INSTALL_DB_BIN="mysql_install_db"
fi

export NODE_OPTIONS="--max-old-space-size=${MAX_RAM_MB:-512}"
export DATABASE_URL="${DATABASE_URL:-mysql://root@127.0.0.1:3306/myapp_quiz}"
export DB_POOL_SIZE="${DB_POOL_SIZE:-15}"
export PORT="${PORT:-3000}"

if [ ! -f ".env.local" ]; then
  cp .env.example .env.local
fi

mkdir -p .data

# Cek apakah MariaDB sudah menerima koneksi TCP pada port 3306
is_mariadb_running() {
  node -e "
    const net = require('node:net');
    const s = net.connect({ host: '127.0.0.1', port: 3306, timeout: 1000 });
    s.on('connect', () => { s.destroy(); process.exit(0); });
    s.on('error', () => process.exit(1));
    s.on('timeout', () => { s.destroy(); process.exit(1); });
  " >/dev/null 2>&1
}

if ! is_mariadb_running; then
  echo "[0/3] Menyalakan MariaDB hemat RAM (buffer pool 32MB)..."
  MARIADB_DATADIR="${MARIADB_DATADIR:-${PREFIX:-$PWD/.data}/var/lib/mysql}"
  mkdir -p "${MARIADB_DATADIR}"

  if [ ! -d "${MARIADB_DATADIR}/mysql" ]; then
    "${INSTALL_DB_BIN}" --datadir="${MARIADB_DATADIR}" --auth-root-authentication-method=normal >/dev/null 2>&1 || \
      "${INSTALL_DB_BIN}" --datadir="${MARIADB_DATADIR}" >/dev/null 2>&1
  fi

  cat > .data/termux-mariadb.cnf <<EOF
[mysqld]
innodb_buffer_pool_size = 32M
innodb_log_buffer_size = 4M
key_buffer_size = 8M
max_connections = 50
performance_schema = OFF
table_open_cache = 64
tmp_table_size = 8M
max_heap_table_size = 8M
skip_name_resolve = ON
bind-address = 127.0.0.1
port = 3306
EOF

  cat > .data/termux-init-root.sql <<'EOF'
CREATE USER IF NOT EXISTS 'root'@'127.0.0.1' IDENTIFIED BY '';
GRANT ALL PRIVILEGES ON *.* TO 'root'@'127.0.0.1' WITH GRANT OPTION;
FLUSH PRIVILEGES;
EOF

  nohup "${MARIADBD_BIN}" \
    --defaults-file="$PWD/.data/termux-mariadb.cnf" \
    --datadir="${MARIADB_DATADIR}" \
    --init-file="$PWD/.data/termux-init-root.sql" \
    --pid-file="$PWD/.data/termux-mariadb.pid" \
    > .data/termux-mariadb.log 2>&1 &

  for _ in $(seq 1 30); do
    if is_mariadb_running; then
      break
    fi
    sleep 0.5
  done

  if ! is_mariadb_running; then
    echo "Error: MariaDB gagal menyala. Periksa log di .data/termux-mariadb.log"
    exit 1
  fi
fi

echo "[1/3] Menyiapkan database & seed MariaDB (${DATABASE_URL})..."
npm run db:seed

if [ ! -d ".next" ]; then
  echo "[2/3] Membangun aplikasi Next.js..."
  npm run build
else
  echo "[2/3] Folder .next sudah tersedia (lewati build)."
fi

echo "[3/3] Menjalankan server pada port ${PORT} (hemat RAM)..."
exec npx next start -H 0.0.0.0 -p "${PORT}"
