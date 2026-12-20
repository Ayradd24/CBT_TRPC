import { count } from "drizzle-orm";
import {
  ensureDatabaseExists,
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

const SCHEMA_VERSION = "2026-12-20-mariadb-v1";

const DDL_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(191) NOT NULL,
    username VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'peserta',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    institution VARCHAR(191) NOT NULL DEFAULT '',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY users_username_idx (username)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS classes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(32) NOT NULL,
    name VARCHAR(191) NOT NULL,
    category VARCHAR(120) NOT NULL DEFAULT 'SMA / Olimpiade',
    supervisor_name VARCHAR(191) NOT NULL DEFAULT 'Admin',
    description TEXT NOT NULL,
    max_participants INT NOT NULL DEFAULT 60,
    status VARCHAR(32) NOT NULL DEFAULT 'terjadwal',
    created_by_id INT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY classes_code_idx (code),
    KEY classes_status_idx (status),
    CONSTRAINT fk_classes_created_by FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS class_members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    class_id INT NOT NULL,
    user_id INT NOT NULL,
    joined_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY class_members_unique_idx (class_id, user_id),
    KEY class_members_user_idx (user_id),
    CONSTRAINT fk_class_members_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_class_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS question_packages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(191) NOT NULL,
    subject VARCHAR(120) NOT NULL DEFAULT 'Matematika',
    status VARCHAR(32) NOT NULL DEFAULT 'siap',
    default_duration_minutes INT NOT NULL DEFAULT 90,
    passing_score INT NOT NULL DEFAULT 75,
    instructions TEXT NOT NULL,
    shuffle_questions_default TINYINT(1) NOT NULL DEFAULT 1,
    created_by_id INT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY question_packages_status_idx (status),
    CONSTRAINT fk_question_packages_created_by FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    package_id INT NOT NULL,
    order_no INT NOT NULL DEFAULT 1,
    type VARCHAR(32) NOT NULL DEFAULT 'multiple_choice',
    difficulty VARCHAR(32) NOT NULL DEFAULT 'sedang',
    points_x10 INT NOT NULL DEFAULT 25,
    prompt TEXT NOT NULL,
    options_json JSON NOT NULL,
    correct_key VARCHAR(255) NOT NULL,
    explanation TEXT NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY questions_package_order_idx (package_id, order_no),
    CONSTRAINT fk_questions_package FOREIGN KEY (package_id) REFERENCES question_packages(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS class_assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    class_id INT NOT NULL,
    package_id INT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'terjadwal',
    starts_at DATETIME(3) NOT NULL,
    ends_at DATETIME(3) NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 90,
    passing_score INT NOT NULL DEFAULT 75,
    shuffle_questions TINYINT(1) NOT NULL DEFAULT 1,
    shuffle_options TINYINT(1) NOT NULL DEFAULT 1,
    show_score_immediately TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY class_assignments_class_status_idx (class_id, status),
    KEY class_assignments_package_idx (package_id),
    CONSTRAINT fk_class_assignments_class FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    CONSTRAINT fk_class_assignments_package FOREIGN KEY (package_id) REFERENCES question_packages(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS exam_attempts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id INT NOT NULL,
    user_id INT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'in_progress',
    started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    expires_at DATETIME(3) NOT NULL,
    submitted_at DATETIME(3) NULL,
    score INT NULL,
    correct_count INT NOT NULL DEFAULT 0,
    wrong_count INT NOT NULL DEFAULT 0,
    unanswered_count INT NOT NULL DEFAULT 0,
    answered_count INT NOT NULL DEFAULT 0,
    tab_switch_count INT NOT NULL DEFAULT 0,
    question_order_json JSON NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY exam_attempts_assignment_user_idx (assignment_id, user_id),
    KEY exam_attempts_assignment_status_idx (assignment_id, status),
    KEY exam_attempts_user_status_idx (user_id, status),
    CONSTRAINT fk_exam_attempts_assignment FOREIGN KEY (assignment_id) REFERENCES class_assignments(id) ON DELETE CASCADE,
    CONSTRAINT fk_exam_attempts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS attempt_answers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    attempt_id INT NOT NULL,
    question_id INT NOT NULL,
    selected_key VARCHAR(255) NOT NULL DEFAULT '',
    is_correct TINYINT(1) NOT NULL DEFAULT 0,
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE KEY attempt_answers_attempt_question_idx (attempt_id, question_id),
    CONSTRAINT fk_attempt_answers_attempt FOREIGN KEY (attempt_id) REFERENCES exam_attempts(id) ON DELETE CASCADE,
    CONSTRAINT fk_attempt_answers_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS app_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    brand_name VARCHAR(120) NOT NULL DEFAULT '(Nama & Logo)',
    logo_text VARCHAR(16) NOT NULL DEFAULT 'N',
    logo_image_url MEDIUMTEXT NOT NULL,
    updated_by_id INT NULL,
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT fk_app_settings_updated_by FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    actor_id INT NULL,
    actor_name VARCHAR(191) NOT NULL,
    actor_username VARCHAR(120) NOT NULL,
    actor_role VARCHAR(32) NOT NULL,
    action VARCHAR(64) NOT NULL,
    target_type VARCHAR(32) NOT NULL,
    target_id INT NULL,
    summary TEXT NOT NULL,
    metadata_json JSON NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    KEY audit_logs_created_idx (created_at),
    KEY audit_logs_action_idx (action),
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

async function migrateUsersSchema(): Promise<void> {
  const emailCol = await queryRawSql<{ Field: string }>(
    "SHOW COLUMNS FROM users LIKE 'email'"
  );
  const usernameCol = await queryRawSql<{ Field: string }>(
    "SHOW COLUMNS FROM users LIKE 'username'"
  );

  if (emailCol.length > 0 && usernameCol.length === 0) {
    await runRawSchemaSql(
      "ALTER TABLE users CHANGE COLUMN email username VARCHAR(120) NOT NULL"
    );
  }

  const activeCol = await queryRawSql<{ Field: string }>(
    "SHOW COLUMNS FROM users LIKE 'is_active'"
  );
  if (activeCol.length === 0) {
    await runRawSchemaSql(
      "ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER role"
    );
  }

  const usernameIdx = await queryRawSql<{ Key_name: string }>(
    "SHOW INDEX FROM users WHERE Key_name = 'users_username_idx'"
  );
  if (usernameIdx.length === 0) {
    await runRawSchemaSql(
      "CREATE UNIQUE INDEX users_username_idx ON users(username)"
    );
  }
}

export async function ensureDbReady(): Promise<void> {
  const cache = getBootstrapCache();

  if (cache.__schemaVersion !== SCHEMA_VERSION) {
    cache.__bootstrapPromise = undefined;
  }

  if (!cache.__bootstrapPromise) {
    cache.__bootstrapPromise = (async () => {
      await ensureDatabaseExists();
      for (const ddl of DDL_STATEMENTS) {
        await runRawSchemaSql(ddl);
      }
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
