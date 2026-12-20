import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export interface QuestionOption {
  key: string;
  label: string;
}

const nowMsDefault = sql`(CAST(strftime('%s', 'now') AS INTEGER) * 1000)`;

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    username: text("username").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role")
      .$type<"super_admin" | "admin" | "peserta">()
      .notNull()
      .default("peserta"),
    isActive: integer("is_active", { mode: "boolean" })
      .notNull()
      .default(true),
    institution: text("institution").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [uniqueIndex("users_username_idx").on(table.username)]
);

export const classes = sqliteTable(
  "classes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    category: text("category").notNull().default("SMA / Olimpiade"),
    supervisorName: text("supervisor_name").notNull().default("Admin"),
    description: text("description").notNull().default(""),
    maxParticipants: integer("max_participants").notNull().default(60),
    status: text("status")
      .$type<"aktif" | "terjadwal" | "selesai">()
      .notNull()
      .default("terjadwal"),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("classes_code_idx").on(table.code),
    index("classes_status_idx").on(table.status),
  ]
);

export const classMembers = sqliteTable(
  "class_members",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    classId: integer("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: integer("joined_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("class_members_unique_idx").on(table.classId, table.userId),
    index("class_members_user_idx").on(table.userId),
  ]
);

export const questionPackages = sqliteTable(
  "question_packages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    subject: text("subject").notNull().default("Matematika"),
    status: text("status").$type<"siap" | "draf">().notNull().default("siap"),
    defaultDurationMinutes: integer("default_duration_minutes")
      .notNull()
      .default(90),
    passingScore: integer("passing_score").notNull().default(75),
    instructions: text("instructions").notNull().default(""),
    shuffleQuestionsDefault: integer("shuffle_questions_default", {
      mode: "boolean",
    })
      .notNull()
      .default(true),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [index("question_packages_status_idx").on(table.status)]
);

export const questions = sqliteTable(
  "questions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    packageId: integer("package_id")
      .notNull()
      .references(() => questionPackages.id, { onDelete: "cascade" }),
    orderNo: integer("order_no").notNull().default(1),
    type: text("type")
      .$type<"multiple_choice" | "true_false" | "short_answer">()
      .notNull()
      .default("multiple_choice"),
    difficulty: text("difficulty")
      .$type<"mudah" | "sedang" | "sulit">()
      .notNull()
      .default("sedang"),
    pointsX10: integer("points_x10").notNull().default(25),
    prompt: text("prompt").notNull(),
    optionsJson: text("options_json", { mode: "json" })
      .$type<QuestionOption[]>()
      .notNull()
      .default([])
      .$defaultFn(() => []),
    correctKey: text("correct_key").notNull(),
    explanation: text("explanation").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("questions_package_order_idx").on(table.packageId, table.orderNo),
  ]
);

export const classAssignments = sqliteTable(
  "class_assignments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    classId: integer("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    packageId: integer("package_id")
      .notNull()
      .references(() => questionPackages.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<"berlangsung" | "terjadwal" | "selesai">()
      .notNull()
      .default("terjadwal"),
    startsAt: integer("starts_at", { mode: "timestamp_ms" }).notNull(),
    endsAt: integer("ends_at", { mode: "timestamp_ms" }).notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(90),
    passingScore: integer("passing_score").notNull().default(75),
    shuffleQuestions: integer("shuffle_questions", { mode: "boolean" })
      .notNull()
      .default(true),
    shuffleOptions: integer("shuffle_options", { mode: "boolean" })
      .notNull()
      .default(true),
    showScoreImmediately: integer("show_score_immediately", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("class_assignments_class_status_idx").on(table.classId, table.status),
    index("class_assignments_package_idx").on(table.packageId),
  ]
);

export const examAttempts = sqliteTable(
  "exam_attempts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    assignmentId: integer("assignment_id")
      .notNull()
      .references(() => classAssignments.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<"in_progress" | "submitted" | "force_finished">()
      .notNull()
      .default("in_progress"),
    startedAt: integer("started_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    submittedAt: integer("submitted_at", { mode: "timestamp_ms" }),
    score: integer("score"),
    correctCount: integer("correct_count").notNull().default(0),
    wrongCount: integer("wrong_count").notNull().default(0),
    unansweredCount: integer("unanswered_count").notNull().default(0),
    answeredCount: integer("answered_count").notNull().default(0),
    tabSwitchCount: integer("tab_switch_count").notNull().default(0),
    questionOrderJson: text("question_order_json", { mode: "json" })
      .$type<number[]>()
      .notNull()
      .default([])
      .$defaultFn(() => []),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("exam_attempts_assignment_user_idx").on(
      table.assignmentId,
      table.userId
    ),
    index("exam_attempts_assignment_status_idx").on(
      table.assignmentId,
      table.status
    ),
    index("exam_attempts_user_status_idx").on(table.userId, table.status),
  ]
);

export const attemptAnswers = sqliteTable(
  "attempt_answers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    attemptId: integer("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    selectedKey: text("selected_key").notNull().default(""),
    isCorrect: integer("is_correct", { mode: "boolean" })
      .notNull()
      .default(false),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("attempt_answers_attempt_question_idx").on(
      table.attemptId,
      table.questionId
    ),
  ]
);

export const appSettings = sqliteTable("app_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  brandName: text("brand_name").notNull().default("(Nama & Logo)"),
  logoText: text("logo_text").notNull().default("N"),
  logoImageUrl: text("logo_image_url").notNull().default(""),
  updatedById: integer("updated_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(nowMsDefault)
    .$defaultFn(() => new Date()),
});

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actorId: integer("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    actorName: text("actor_name").notNull(),
    actorUsername: text("actor_username").notNull(),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: integer("target_id"),
    summary: text("summary").notNull(),
    metadataJson: text("metadata_json", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default({})
      .$defaultFn(() => ({})),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(nowMsDefault)
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index("audit_logs_created_idx").on(table.createdAt),
    index("audit_logs_action_idx").on(table.action),
  ]
);
