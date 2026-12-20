import { count } from "drizzle-orm";
import {
  getBootstrapCache,
  getDb,
  queryRawSql,
  runRawSchemaSql,
} from "./index";
import { users } from "./schema";
import {
  ensureDefaultAppSettings,
  ensureSeededSuperAdmin,
  seedDatabase,
} from "./seed";

const SCHEMA_VERSION = "2026-12-20-sqlite-v1";

const DDL_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'peserta',
  is_active INTEGER NOT NULL DEFAULT 1,
  institution TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  updated_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_idx ON users(username);

CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'SMA / Olimpiade',
  supervisor_name TEXT NOT NULL DEFAULT 'Admin',
  description TEXT NOT NULL DEFAULT '',
  max_participants INTEGER NOT NULL DEFAULT 60,
  status TEXT NOT NULL DEFAULT 'terjadwal',
  created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  updated_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS classes_code_idx ON classes(code);
CREATE INDEX IF NOT EXISTS classes_status_idx ON classes(status);

CREATE TABLE IF NOT EXISTS class_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS class_members_unique_idx ON class_members(class_id, user_id);
CREATE INDEX IF NOT EXISTS class_members_user_idx ON class_members(user_id);

CREATE TABLE IF NOT EXISTS question_packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'Matematika',
  status TEXT NOT NULL DEFAULT 'siap',
  default_duration_minutes INTEGER NOT NULL DEFAULT 90,
  passing_score INTEGER NOT NULL DEFAULT 75,
  instructions TEXT NOT NULL DEFAULT '',
  shuffle_questions_default INTEGER NOT NULL DEFAULT 1,
  created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  updated_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE INDEX IF NOT EXISTS question_packages_status_idx ON question_packages(status);

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  package_id INTEGER NOT NULL REFERENCES question_packages(id) ON DELETE CASCADE,
  order_no INTEGER NOT NULL DEFAULT 1,
  type TEXT NOT NULL DEFAULT 'multiple_choice',
  difficulty TEXT NOT NULL DEFAULT 'sedang',
  points_x10 INTEGER NOT NULL DEFAULT 25,
  prompt TEXT NOT NULL,
  options_json TEXT NOT NULL DEFAULT '[]',
  correct_key TEXT NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE INDEX IF NOT EXISTS questions_package_order_idx ON questions(package_id, order_no);

CREATE TABLE IF NOT EXISTS class_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  package_id INTEGER NOT NULL REFERENCES question_packages(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'terjadwal',
  starts_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 90,
  passing_score INTEGER NOT NULL DEFAULT 75,
  shuffle_questions INTEGER NOT NULL DEFAULT 1,
  shuffle_options INTEGER NOT NULL DEFAULT 1,
  show_score_immediately INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  updated_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE INDEX IF NOT EXISTS class_assignments_class_status_idx ON class_assignments(class_id, status);
CREATE INDEX IF NOT EXISTS class_assignments_package_idx ON class_assignments(package_id);

CREATE TABLE IF NOT EXISTS exam_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assignment_id INTEGER NOT NULL REFERENCES class_assignments(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress',
  started_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  expires_at INTEGER NOT NULL,
  submitted_at INTEGER,
  score INTEGER,
  correct_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  unanswered_count INTEGER NOT NULL DEFAULT 0,
  answered_count INTEGER NOT NULL DEFAULT 0,
  tab_switch_count INTEGER NOT NULL DEFAULT 0,
  question_order_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS exam_attempts_assignment_user_idx ON exam_attempts(assignment_id, user_id);
CREATE INDEX IF NOT EXISTS exam_attempts_assignment_status_idx ON exam_attempts(assignment_id, status);
CREATE INDEX IF NOT EXISTS exam_attempts_user_status_idx ON exam_attempts(user_id, status);

CREATE TABLE IF NOT EXISTS attempt_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_key TEXT NOT NULL DEFAULT '',
  is_correct INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE UNIQUE INDEX IF NOT EXISTS attempt_answers_attempt_question_idx ON attempt_answers(attempt_id, question_id);

CREATE TABLE IF NOT EXISTS app_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_name TEXT NOT NULL DEFAULT '(Nama & Logo)',
  logo_text TEXT NOT NULL DEFAULT 'N',
  logo_image_url TEXT NOT NULL DEFAULT '',
  updated_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  actor_username TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id INTEGER,
  summary TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL DEFAULT (CAST(strftime('%s', 'now') AS INTEGER) * 1000)
);
CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS audit_logs_action_idx ON audit_logs(action);
`;

async function migrateUsersSchema(): Promise<void> {
  const cols = await queryRawSql<{ name: string }>(
    "PRAGMA table_info('users');"
  );
  const colSet = new Set(cols.map((c) => c.name));

  if (colSet.has("email") && !colSet.has("username")) {
    await runRawSchemaSql(`
      ALTER TABLE users RENAME COLUMN email TO username;
      DROP INDEX IF EXISTS users_email_idx;
    `);
  }

  if (!colSet.has("is_active")) {
    await runRawSchemaSql(
      "ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;"
    );
  }

  await runRawSchemaSql(
    "CREATE UNIQUE INDEX IF NOT EXISTS users_username_idx ON users(username);"
  );
}

export async function ensureDbReady(): Promise<void> {
  const cache = getBootstrapCache();

  if (cache.__schemaVersion !== SCHEMA_VERSION) {
    cache.__bootstrapPromise = undefined;
  }

  if (!cache.__bootstrapPromise) {
    cache.__bootstrapPromise = (async () => {
      await runRawSchemaSql(DDL_SQL);
      await migrateUsersSchema();
      const db = getDb();
      const [row] = await db.select({ value: count() }).from(users);
      if (!row || Number(row.value) === 0) {
        await seedDatabase(db);
      } else {
        await ensureSeededSuperAdmin(db);
        await ensureDefaultAppSettings(db);
      }
      cache.__schemaVersion = SCHEMA_VERSION;
    })().catch((err) => {
      cache.__bootstrapPromise = undefined;
      cache.__schemaVersion = undefined;
      throw err;
    });
  }
  await cache.__bootstrapPromise;
}
