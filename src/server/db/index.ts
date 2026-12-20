import fs from "node:fs";
import path from "node:path";
import type {
  DatabaseSync as SqliteDatabaseSync,
  SQLInputValue,
} from "node:sqlite";
import { drizzle, type SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy";
import * as schema from "./schema";

export type AppDb = SqliteRemoteDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __sqliteClient?: SqliteDatabaseSync;
  __sqlitePath?: string;
  __appDb?: AppDb;
  __bootstrapPromise?: Promise<void>;
  __schemaVersion?: string;
};

function getSqliteModule(): typeof import("node:sqlite") {
  const mod = process.getBuiltinModule("node:sqlite") as
    | typeof import("node:sqlite")
    | undefined;
  if (!mod || typeof mod.DatabaseSync !== "function") {
    throw new Error(
      "Modul bawaan 'node:sqlite' tidak tersedia. Gunakan Node.js >= 22.13 (atau jalankan dengan NODE_OPTIONS='--experimental-sqlite' di Termux)."
    );
  }
  return mod;
}

function resolveSqlitePath(): string {
  const rawUrl = (process.env.DATABASE_URL ?? "sqlite://.data/quiz.db").trim();
  if (rawUrl === ":memory:") {
    return ":memory:";
  }

  let cleaned = rawUrl;
  if (cleaned.startsWith("sqlite://")) {
    cleaned = cleaned.slice("sqlite://".length);
  } else if (cleaned.startsWith("file:")) {
    cleaned = cleaned.slice("file:".length);
  }

  cleaned = cleaned.replace(/^\.[\\/]/, "");
  if (!cleaned) {
    cleaned = path.join(".data", "quiz.db");
  } else if (
    !path.isAbsolute(cleaned) &&
    !cleaned.startsWith(".data") &&
    !cleaned.includes("/") &&
    !cleaned.includes("\\")
  ) {
    cleaned = path.join(".data", cleaned);
  }

  const resolved = path.isAbsolute(cleaned)
    ? cleaned
    : path.join(/*turbopackIgnore: true*/ process.cwd(), cleaned);

  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  return resolved;
}

function normalizeSqlParam(value: unknown): SQLInputValue {
  if (value === undefined || value === null) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return value.getTime();
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "bigint" ||
    value instanceof Uint8Array
  ) {
    return value;
  }
  return JSON.stringify(value);
}

function openSqliteClient(): SqliteDatabaseSync {
  const targetPath = resolveSqlitePath();
  if (globalForDb.__sqliteClient && globalForDb.__sqlitePath === targetPath) {
    return globalForDb.__sqliteClient;
  }

  if (globalForDb.__sqliteClient) {
    try {
      globalForDb.__sqliteClient.close();
    } catch {
      // ignore close failure on reload
    }
  }

  const { DatabaseSync } = getSqliteModule();
  const sqlite = new DatabaseSync(targetPath);

  // Tuned for minimal RAM (<15 MB) + WAL concurrent reads on Termux/Android & Windows
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    PRAGMA cache_size = -4000;
    PRAGMA temp_store = MEMORY;
  `);

  globalForDb.__sqliteClient = sqlite;
  globalForDb.__sqlitePath = targetPath;
  globalForDb.__appDb = undefined;
  return sqlite;
}

export function getSqliteFilePath(): string {
  openSqliteClient();
  return globalForDb.__sqlitePath ?? resolveSqlitePath();
}

export async function queryRawSql<T extends Record<string, unknown>>(
  sqlText: string
): Promise<T[]> {
  const sqlite = openSqliteClient();
  const stmt = sqlite.prepare(sqlText);
  return stmt.all() as unknown as T[];
}

export async function runRawSchemaSql(sqlText: string): Promise<void> {
  const sqlite = openSqliteClient();
  sqlite.exec(sqlText);
}

export function getDb(): AppDb {
  const sqlite = openSqliteClient();
  if (globalForDb.__appDb) {
    return globalForDb.__appDb;
  }

  const db = drizzle(
    async (sqlText, params, method) => {
      const stmt = sqlite.prepare(sqlText);
      const cleanParams = (params ?? []).map(normalizeSqlParam);

      if (method === "run") {
        stmt.run(...cleanParams);
        return { rows: [] };
      }

      if (typeof stmt.setReturnArrays === "function") {
        stmt.setReturnArrays(true);
        if (method === "get") {
          const row = stmt.get(...cleanParams) as unknown as
            | unknown[]
            | undefined;
          return { rows: row as unknown as unknown[] };
        }
        const rows = stmt.all(...cleanParams) as unknown as unknown[][];
        return { rows };
      }

      if (method === "get") {
        const objRow = stmt.get(...cleanParams) as
          | Record<string, unknown>
          | undefined;
        return {
          rows: (objRow ? Object.values(objRow) : undefined) as unknown as unknown[],
        };
      }

      const objRows = stmt.all(...cleanParams) as Array<
        Record<string, unknown>
      >;
      return {
        rows: objRows.map((r) => Object.values(r)),
      };
    },
    { schema }
  );

  // Serialize async transactions on single DatabaseSync handle so concurrent requests never overlap BEGIN
  const origTransaction = db.transaction.bind(db);
  let txQueue: Promise<unknown> = Promise.resolve();
  db.transaction = ((fn, config) => {
    const nextRun = txQueue.then(() => origTransaction(fn, config));
    txQueue = nextRun.then(
      () => undefined,
      () => undefined
    );
    return nextRun;
  }) as typeof db.transaction;

  globalForDb.__appDb = db;
  return db;
}

export async function resetBootstrapForTest(): Promise<void> {
  globalForDb.__bootstrapPromise = undefined;
  globalForDb.__schemaVersion = undefined;
}

export function getBootstrapCache() {
  return globalForDb;
}
