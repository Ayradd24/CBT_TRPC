import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import * as schema from "./schema";

export type AppDb = MySql2Database<typeof schema>;

interface MariaDbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionKey: string;
}

const DEFAULT_DATABASE_URL = "mysql://root@127.0.0.1:3306/myapp_quiz";

const globalForDb = globalThis as unknown as {
  __mysqlPool?: Pool;
  __mysqlConfigKey?: string;
  __appDb?: AppDb;
  __bootstrapPromise?: Promise<void>;
  __schemaVersion?: string;
};

function parseDatabaseConfig(): MariaDbConfig {
  const rawUrl = (process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL).trim();

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(
      `DATABASE_URL tidak valid (${rawUrl}). Gunakan format mysql://user:pass@host:port/database`
    );
  }

  if (parsed.protocol !== "mysql:" && parsed.protocol !== "mariadb:") {
    throw new Error(
      `Protokol DATABASE_URL harus mysql:// atau mariadb:// (ditemukan ${parsed.protocol}).`
    );
  }

  const host = parsed.hostname || "127.0.0.1";
  const port = parsed.port ? Number(parsed.port) : 3306;
  const user = parsed.username ? decodeURIComponent(parsed.username) : "root";
  const password = parsed.password ? decodeURIComponent(parsed.password) : "";
  const database =
    parsed.pathname.replace(/^\/+/, "").trim() || "myapp_quiz";

  if (!/^[a-zA-Z0-9_$-]+$/.test(database)) {
    throw new Error(
      `Nama database MariaDB tidak valid: "${database}". Gunakan huruf, angka, atau underscore.`
    );
  }

  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 3306,
    user,
    password,
    database,
    connectionKey: `${user}@${host}:${port}/${database}`,
  };
}

function getPoolSize(): number {
  const raw = Number(process.env.DB_POOL_SIZE ?? "25");
  if (!Number.isFinite(raw) || raw < 2) return 25;
  return Math.min(Math.floor(raw), 100);
}

/**
 * Ensures the target MariaDB database exists before opening the pooled client.
 */
export async function ensureDatabaseExists(): Promise<string> {
  const cfg = parseDatabaseConfig();
  const conn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    connectTimeout: 8000,
    timezone: "Z",
  });
  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await conn.end();
  }
  return cfg.database;
}

function openMariaDbPool(): Pool {
  const cfg = parseDatabaseConfig();
  if (
    globalForDb.__mysqlPool &&
    globalForDb.__mysqlConfigKey === cfg.connectionKey
  ) {
    return globalForDb.__mysqlPool;
  }

  if (globalForDb.__mysqlPool) {
    void globalForDb.__mysqlPool.end().catch(() => undefined);
  }

  const pool = mysql.createPool({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    waitForConnections: true,
    connectionLimit: getPoolSize(),
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    connectTimeout: 8000,
    timezone: "Z",
    multipleStatements: false,
  });

  // Align MariaDB session timezone to UTC so CURRENT_TIMESTAMP(3) matches Drizzle's UTC Date mapping
  pool.on("connection", (conn) => {
    conn.query("SET time_zone = '+00:00'");
  });

  globalForDb.__mysqlPool = pool;
  globalForDb.__mysqlConfigKey = cfg.connectionKey;
  globalForDb.__appDb = undefined;
  return pool;
}

export function getMariaDbConfig(): MariaDbConfig {
  return parseDatabaseConfig();
}

export async function queryRawSql<T extends Record<string, unknown>>(
  sqlText: string
): Promise<T[]> {
  const pool = openMariaDbPool();
  const [rows] = await pool.query<RowDataPacket[]>(sqlText);
  return rows as unknown as T[];
}

export async function runRawSchemaSql(sqlText: string): Promise<void> {
  const pool = openMariaDbPool();
  await pool.query(sqlText);
}

export function getDb(): AppDb {
  const pool = openMariaDbPool();
  if (globalForDb.__appDb) {
    return globalForDb.__appDb;
  }

  const db = drizzle(pool, { schema, mode: "default" });
  globalForDb.__appDb = db;
  return db;
}

export async function resetBootstrapForTest(): Promise<void> {
  globalForDb.__bootstrapPromise = undefined;
  globalForDb.__schemaVersion = undefined;
  if (globalForDb.__mysqlPool) {
    await globalForDb.__mysqlPool.end().catch(() => undefined);
    globalForDb.__mysqlPool = undefined;
    globalForDb.__mysqlConfigKey = undefined;
    globalForDb.__appDb = undefined;
  }
}

export function getBootstrapCache() {
  return globalForDb;
}
