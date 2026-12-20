import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  datetime,
  index,
  int,
  mediumtext,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export interface QuestionOption {
  key: string;
  label: string;
}

/**
 * Handles JSON columns uniformly across MariaDB versions (where drivers may
 * return a JSON string or an already-parsed object/array).
 */
function mariadbJson<T>(name: string) {
  return customType<{ data: T; driverData: string | T }>({
    dataType() {
      return "json";
    },
    toDriver(value: T): string {
      return JSON.stringify(value);
    },
    fromDriver(value: string | T): T {
      if (typeof value === "string") {
        return JSON.parse(value) as T;
      }
      return value;
    },
  })(name);
}

export const users = mysqlTable(
  "users",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 191 }).notNull(),
    username: varchar("username", { length: 120 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: varchar("role", { length: 32 })
      .$type<"super_admin" | "admin" | "peserta">()
      .notNull()
      .default("peserta"),
    isActive: boolean("is_active").notNull().default(true),
    institution: varchar("institution", { length: 191 }).notNull().default(""),
    createdAt: datetime("created_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
    updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("users_username_idx").on(t.username)]
);

export const classes = mysqlTable(
  "classes",
  {
    id: int("id").autoincrement().primaryKey(),
    code: varchar("code", { length: 32 }).notNull(),
    name: varchar("name", { length: 191 }).notNull(),
    category: varchar("category", { length: 120 })
      .notNull()
      .default("SMA / Olimpiade"),
    supervisorName: varchar("supervisor_name", { length: 191 })
      .notNull()
      .default("Admin"),
    description: text("description")
      .notNull()
      .$defaultFn(() => ""),
    maxParticipants: int("max_participants").notNull().default(60),
    status: varchar("status", { length: 32 })
      .$type<"aktif" | "terjadwal" | "selesai">()
      .notNull()
      .default("terjadwal"),
    createdById: int("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: datetime("created_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
    updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("classes_code_idx").on(t.code),
    index("classes_status_idx").on(t.status),
  ]
);

export const classMembers = mysqlTable(
  "class_members",
  {
    id: int("id").autoincrement().primaryKey(),
    classId: int("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: datetime("joined_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("class_members_unique_idx").on(t.classId, t.userId),
    index("class_members_user_idx").on(t.userId),
  ]
);

export const questionPackages = mysqlTable(
  "question_packages",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 191 }).notNull(),
    subject: varchar("subject", { length: 120 })
      .notNull()
      .default("Matematika"),
    status: varchar("status", { length: 32 })
      .$type<"siap" | "draf">()
      .notNull()
      .default("siap"),
    defaultDurationMinutes: int("default_duration_minutes")
      .notNull()
      .default(90),
    passingScore: int("passing_score").notNull().default(75),
    instructions: text("instructions")
      .notNull()
      .$defaultFn(() => ""),
    shuffleQuestionsDefault: boolean("shuffle_questions_default")
      .notNull()
      .default(true),
    createdById: int("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: datetime("created_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
    updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [index("question_packages_status_idx").on(t.status)]
);

export const questions = mysqlTable(
  "questions",
  {
    id: int("id").autoincrement().primaryKey(),
    packageId: int("package_id")
      .notNull()
      .references(() => questionPackages.id, { onDelete: "cascade" }),
    orderNo: int("order_no").notNull().default(1),
    type: varchar("type", { length: 32 })
      .$type<"multiple_choice" | "true_false" | "short_answer">()
      .notNull()
      .default("multiple_choice"),
    difficulty: varchar("difficulty", { length: 32 })
      .$type<"mudah" | "sedang" | "sulit">()
      .notNull()
      .default("sedang"),
    pointsX10: int("points_x10").notNull().default(25),
    prompt: text("prompt").notNull(),
    optionsJson: mariadbJson<QuestionOption[]>("options_json")
      .notNull()
      .$defaultFn(() => []),
    correctKey: varchar("correct_key", { length: 255 }).notNull(),
    explanation: text("explanation")
      .notNull()
      .$defaultFn(() => ""),
    createdAt: datetime("created_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [index("questions_package_order_idx").on(t.packageId, t.orderNo)]
);

export const classAssignments = mysqlTable(
  "class_assignments",
  {
    id: int("id").autoincrement().primaryKey(),
    classId: int("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    packageId: int("package_id")
      .notNull()
      .references(() => questionPackages.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 32 })
      .$type<"terjadwal" | "berlangsung" | "selesai">()
      .notNull()
      .default("terjadwal"),
    startsAt: datetime("starts_at", { mode: "date", fsp: 3 }).notNull(),
    endsAt: datetime("ends_at", { mode: "date", fsp: 3 }).notNull(),
    durationMinutes: int("duration_minutes").notNull().default(90),
    passingScore: int("passing_score").notNull().default(75),
    shuffleQuestions: boolean("shuffle_questions").notNull().default(true),
    shuffleOptions: boolean("shuffle_options").notNull().default(true),
    showScoreImmediately: boolean("show_score_immediately")
      .notNull()
      .default(false),
    createdAt: datetime("created_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
    updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("class_assignments_class_status_idx").on(t.classId, t.status),
    index("class_assignments_package_idx").on(t.packageId),
  ]
);

export const examAttempts = mysqlTable(
  "exam_attempts",
  {
    id: int("id").autoincrement().primaryKey(),
    assignmentId: int("assignment_id")
      .notNull()
      .references(() => classAssignments.id, { onDelete: "cascade" }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 32 })
      .$type<"in_progress" | "submitted" | "force_finished">()
      .notNull()
      .default("in_progress"),
    startedAt: datetime("started_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
    expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
    submittedAt: datetime("submitted_at", { mode: "date", fsp: 3 }),
    score: int("score"),
    correctCount: int("correct_count").notNull().default(0),
    wrongCount: int("wrong_count").notNull().default(0),
    unansweredCount: int("unanswered_count").notNull().default(0),
    answeredCount: int("answered_count").notNull().default(0),
    tabSwitchCount: int("tab_switch_count").notNull().default(0),
    questionOrderJson: mariadbJson<number[]>("question_order_json")
      .notNull()
      .$defaultFn(() => []),
    createdAt: datetime("created_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("exam_attempts_assignment_user_idx").on(
      t.assignmentId,
      t.userId
    ),
    index("exam_attempts_assignment_status_idx").on(t.assignmentId, t.status),
    index("exam_attempts_user_status_idx").on(t.userId, t.status),
  ]
);

export const attemptAnswers = mysqlTable(
  "attempt_answers",
  {
    id: int("id").autoincrement().primaryKey(),
    attemptId: int("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    questionId: int("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    selectedKey: varchar("selected_key", { length: 255 })
      .notNull()
      .default(""),
    isCorrect: boolean("is_correct").notNull().default(false),
    updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("attempt_answers_attempt_question_idx").on(
      t.attemptId,
      t.questionId
    ),
  ]
);

export const appSettings = mysqlTable("app_settings", {
  id: int("id").autoincrement().primaryKey(),
  brandName: varchar("brand_name", { length: 120 })
    .notNull()
    .default("(Nama & Logo)"),
  logoText: varchar("logo_text", { length: 16 }).notNull().default("N"),
  logoImageUrl: mediumtext("logo_image_url")
    .notNull()
    .$defaultFn(() => ""),
  updatedById: int("updated_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP(3)`)
    .$defaultFn(() => new Date()),
});

export const auditLogs = mysqlTable(
  "audit_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    actorId: int("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    actorName: varchar("actor_name", { length: 191 }).notNull(),
    actorUsername: varchar("actor_username", { length: 120 }).notNull(),
    actorRole: varchar("actor_role", { length: 32 }).notNull(),
    action: varchar("action", { length: 64 }).notNull(),
    targetType: varchar("target_type", { length: 32 }).notNull(),
    targetId: int("target_id"),
    summary: text("summary").notNull(),
    metadataJson: mariadbJson<Record<string, unknown>>("metadata_json")
      .notNull()
      .$defaultFn(() => ({})),
    createdAt: datetime("created_at", { mode: "date", fsp: 3 })
      .notNull()
      .default(sql`CURRENT_TIMESTAMP(3)`)
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("audit_logs_created_idx").on(t.createdAt),
    index("audit_logs_action_idx").on(t.action),
  ]
);
