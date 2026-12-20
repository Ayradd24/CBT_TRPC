import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import {
  attemptActionSchema,
  auditLogFilterSchema,
  bulkImportUsersSchema,
  createUserBySuperAdminSchema,
  deleteUserSchema,
  extendAttemptSchema,
  resetUserPasswordSchema,
  toggleUserStatusSchema,
  updateUserBySuperAdminSchema,
} from "@/lib/validators";
import { recordAuditLog } from "@/server/audit";
import {
  appSettings,
  auditLogs,
  classAssignments,
  classes,
  classMembers,
  examAttempts,
  questionPackages,
  users,
} from "@/server/db/schema";
import { finalizeExamAttempt } from "@/server/services/examService";
import { createTRPCRouter, superAdminProcedure } from "../init";

const PUBLIC_USER_COLUMNS = {
  id: users.id,
  name: users.name,
  username: users.username,
  role: users.role,
  isActive: users.isActive,
  institution: users.institution,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

const ROLE_ORDER: Record<"super_admin" | "admin" | "peserta", number> = {
  super_admin: 0,
  admin: 1,
  peserta: 2,
};

const SESSION_STATUS_ORDER: Record<
  "berlangsung" | "terjadwal" | "selesai",
  number
> = {
  berlangsung: 0,
  terjadwal: 1,
  selesai: 2,
};

export const superAdminRouter = createTRPCRouter({
  dashboardOverview: superAdminProcedure.query(async ({ ctx }) => {
    const [
      allUsers,
      allClasses,
      allPackages,
      allAssignments,
      allAttempts,
      [brandingRow],
      recentLogs,
    ] = await Promise.all([
      ctx.db
        .select({
          id: users.id,
          role: users.role,
          isActive: users.isActive,
        })
        .from(users),
      ctx.db
        .select({
          id: classes.id,
          name: classes.name,
          code: classes.code,
          status: classes.status,
        })
        .from(classes),
      ctx.db
        .select({
          id: questionPackages.id,
          title: questionPackages.title,
          status: questionPackages.status,
        })
        .from(questionPackages),
      ctx.db
        .select()
        .from(classAssignments)
        .orderBy(desc(classAssignments.id)),
      ctx.db
        .select({
          id: examAttempts.id,
          assignmentId: examAttempts.assignmentId,
          status: examAttempts.status,
        })
        .from(examAttempts),
      ctx.db.select().from(appSettings).limit(1),
      ctx.db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(6),
    ]);

    let activeUsers = 0;
    let inactiveUsers = 0;
    let superAdminCount = 0;
    let adminCount = 0;
    let pesertaCount = 0;
    for (const u of allUsers) {
      if (u.isActive) activeUsers += 1;
      else inactiveUsers += 1;
      if (u.role === "super_admin") superAdminCount += 1;
      else if (u.role === "admin") adminCount += 1;
      else pesertaCount += 1;
    }

    const activeClasses = allClasses.filter((c) => c.status === "aktif").length;
    const readyPackages = allPackages.filter((p) => p.status === "siap").length;
    const liveSessionsCount = allAssignments.filter(
      (a) => a.status === "berlangsung"
    ).length;
    const scheduledSessionsCount = allAssignments.filter(
      (a) => a.status === "terjadwal"
    ).length;

    let inProgressAttempts = 0;
    let finishedAttempts = 0;
    const inProgressByAssignment = new Map<number, number>();
    for (const att of allAttempts) {
      if (att.status === "in_progress") {
        inProgressAttempts += 1;
        inProgressByAssignment.set(
          att.assignmentId,
          (inProgressByAssignment.get(att.assignmentId) ?? 0) + 1
        );
      } else {
        finishedAttempts += 1;
      }
    }

    const classMap = new Map(allClasses.map((c) => [c.id, c]));
    const pkgMap = new Map(allPackages.map((p) => [p.id, p]));

    const highlightedSessions = allAssignments
      .slice()
      .sort((a, b) => {
        const diff =
          SESSION_STATUS_ORDER[a.status] - SESSION_STATUS_ORDER[b.status];
        return diff !== 0 ? diff : b.id - a.id;
      })
      .slice(0, 5)
      .map((a) => ({
        assignmentId: a.id,
        className: classMap.get(a.classId)?.name ?? "-",
        classCode: classMap.get(a.classId)?.code ?? "-",
        packageTitle: pkgMap.get(a.packageId)?.title ?? "-",
        status: a.status,
        endsAt: a.endsAt,
        inProgressCount: inProgressByAssignment.get(a.id) ?? 0,
      }));

    return {
      userStats: {
        total: allUsers.length,
        active: activeUsers,
        inactive: inactiveUsers,
        superAdmin: superAdminCount,
        admin: adminCount,
        peserta: pesertaCount,
      },
      platformStats: {
        totalClasses: allClasses.length,
        activeClasses,
        totalPackages: allPackages.length,
        readyPackages,
        liveSessions: liveSessionsCount,
        scheduledSessions: scheduledSessionsCount,
        inProgressAttempts,
        finishedAttempts,
      },
      branding: {
        brandName: brandingRow?.brandName ?? "(Nama & Logo)",
        hasCustomLogo: Boolean(brandingRow?.logoImageUrl),
      },
      highlightedSessions,
      recentLogs,
    };
  }),

  listUsers: superAdminProcedure
    .input(
      z
        .object({
          role: z
            .enum(["all", "super_admin", "admin", "peserta"])
            .default("all"),
          status: z.enum(["all", "active", "inactive"]).default("all"),
          search: z.string().optional().default(""),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const roleFilter = input?.role ?? "all";
      const statusFilter = input?.status ?? "all";
      const search = input?.search?.trim().toLowerCase() ?? "";

      const allUsers = await ctx.db
        .select(PUBLIC_USER_COLUMNS)
        .from(users)
        .orderBy(desc(users.id));

      let superAdminCount = 0;
      let adminCount = 0;
      let pesertaCount = 0;
      let activeCount = 0;
      let inactiveCount = 0;

      for (const u of allUsers) {
        if (u.role === "super_admin") superAdminCount += 1;
        else if (u.role === "admin") adminCount += 1;
        else pesertaCount += 1;

        if (u.isActive) activeCount += 1;
        else inactiveCount += 1;
      }

      const filtered = allUsers
        .filter((u) => {
          if (roleFilter !== "all" && u.role !== roleFilter) return false;
          if (statusFilter === "active" && !u.isActive) return false;
          if (statusFilter === "inactive" && u.isActive) return false;
          if (!search) return true;
          return (
            u.name.toLowerCase().includes(search) ||
            u.username.toLowerCase().includes(search) ||
            u.institution.toLowerCase().includes(search)
          );
        })
        .sort((a, b) => {
          const rankDiff = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
          if (rankDiff !== 0) return rankDiff;
          return b.id - a.id;
        });

      return {
        users: filtered,
        stats: {
          totalCount: allUsers.length,
          superAdminCount,
          adminCount,
          pesertaCount,
          activeCount,
          inactiveCount,
        },
        currentUserId: ctx.user.id,
      };
    }),

  createUser: superAdminProcedure
    .input(createUserBySuperAdminSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.username, input.username))
        .limit(1);

      if (existing.length > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Username sudah digunakan oleh akun lain.",
        });
      }

      const passwordHash = await bcrypt.hash(input.password, 10);

      const [inserted] = await ctx.db
        .insert(users)
        .values({
          name: input.name,
          username: input.username,
          passwordHash,
          role: input.role,
          isActive: true,
          institution: input.institution,
        })
        .$returningId();

      const [created] = await ctx.db
        .select(PUBLIC_USER_COLUMNS)
        .from(users)
        .where(eq(users.id, inserted.id))
        .limit(1);

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "USER_CREATED",
        targetType: "user",
        targetId: created.id,
        summary: `Menambahkan akun @${created.username} (${created.name}) sebagai ${created.role}`,
        metadata: { username: created.username, role: created.role },
      });

      return { user: created };
    }),

  bulkImportUsers: superAdminProcedure
    .input(bulkImportUsersSchema)
    .mutation(async ({ ctx, input }) => {
      const existingRows = await ctx.db
        .select({ username: users.username })
        .from(users);
      const taken = new Set(existingRows.map((r) => r.username.toLowerCase()));

      const skippedDetails: {
        rowNumber: number;
        username: string;
        reason: string;
      }[] = [];
      const createdUsers: Array<
        Omit<typeof users.$inferSelect, "passwordHash">
      > = [];

      const toInsert: Array<{
        name: string;
        username: string;
        passwordHash: string;
        role: "super_admin" | "admin" | "peserta";
        isActive: boolean;
        institution: string;
      }> = [];

      for (const [idx, row] of input.rows.entries()) {
        const rowNumber = idx + 1;
        const username = row.username.trim().toLowerCase();

        if (taken.has(username)) {
          skippedDetails.push({
            rowNumber,
            username,
            reason: "Username sudah ada di sistem atau duplikat dalam file",
          });
          continue;
        }

        taken.add(username);
        const passwordHash = await bcrypt.hash(row.password, 10);
        toInsert.push({
          name: row.name,
          username,
          passwordHash,
          role: row.role,
          isActive: true,
          institution: row.institution ?? "",
        });
      }

      if (toInsert.length > 0) {
        const insertedIds = await ctx.db
          .insert(users)
          .values(toInsert)
          .$returningId();
        const ids = insertedIds.map((item) => item.id);
        const inserted =
          ids.length > 0
            ? await ctx.db
                .select(PUBLIC_USER_COLUMNS)
                .from(users)
                .where(inArray(users.id, ids))
                .orderBy(asc(users.id))
            : [];
        createdUsers.push(...inserted);
      }

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "USERS_BULK_IMPORTED",
        targetType: "user",
        targetId: null,
        summary: `Impor massal selesai: ${createdUsers.length} akun dibuat, ${skippedDetails.length} baris dilewati`,
        metadata: {
          importedCount: createdUsers.length,
          skippedCount: skippedDetails.length,
        },
      });

      return {
        importedCount: createdUsers.length,
        skippedCount: skippedDetails.length,
        skippedDetails,
        createdUsers,
      };
    }),

  updateUser: superAdminProcedure
    .input(updateUserBySuperAdminSchema)
    .mutation(async ({ ctx, input }) => {
      const [target] = await ctx.db
        .select(PUBLIC_USER_COLUMNS)
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!target) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Akun pengguna tidak ditemukan.",
        });
      }

      if (target.role === "super_admin" && input.role !== "super_admin") {
        if (target.id === ctx.user.id) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              "Tidak dapat mengubah peran akun Super Admin yang sedang aktif digunakan.",
          });
        }
        const remainingSuperAdmins = await ctx.db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.role, "super_admin"));
        if (remainingSuperAdmins.length <= 1) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Minimal harus ada satu akun Super Admin aktif.",
          });
        }
      }

      const conflict = await ctx.db
        .select({ id: users.id })
        .from(users)
        .where(
          and(eq(users.username, input.username), ne(users.id, input.userId))
        )
        .limit(1);

      if (conflict.length > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Username sudah digunakan oleh akun lain.",
        });
      }

      await ctx.db
        .update(users)
        .set({
          name: input.name,
          username: input.username,
          role: input.role,
          institution: input.institution,
          updatedAt: new Date(),
        })
        .where(eq(users.id, input.userId));

      const [updated] = await ctx.db
        .select(PUBLIC_USER_COLUMNS)
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "USER_UPDATED",
        targetType: "user",
        targetId: updated.id,
        summary: `Memperbarui pengaturan akun @${updated.username} (peran: ${updated.role})`,
        metadata: {
          previousUsername: target.username,
          username: updated.username,
          previousRole: target.role,
          role: updated.role,
        },
      });

      return { user: updated };
    }),

  toggleUserStatus: superAdminProcedure
    .input(toggleUserStatusSchema)
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.user.id && !input.isActive) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Anda tidak dapat menonaktifkan akun yang sedang aktif digunakan.",
        });
      }

      const [target] = await ctx.db
        .select(PUBLIC_USER_COLUMNS)
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!target) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Akun pengguna tidak ditemukan.",
        });
      }

      if (target.role === "super_admin" && !input.isActive) {
        const activeSuperAdmins = await ctx.db
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.role, "super_admin"), eq(users.isActive, true)));
        if (activeSuperAdmins.length <= 1) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Minimal harus ada satu akun Super Admin yang aktif.",
          });
        }
      }

      await ctx.db
        .update(users)
        .set({
          isActive: input.isActive,
          updatedAt: new Date(),
        })
        .where(eq(users.id, input.userId));

      const [updated] = await ctx.db
        .select(PUBLIC_USER_COLUMNS)
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "USER_STATUS_CHANGED",
        targetType: "user",
        targetId: updated.id,
        summary: `${updated.isActive ? "Mengaktifkan" : "Menonaktifkan"} akun @${updated.username}`,
        metadata: { username: updated.username, isActive: updated.isActive },
      });

      return { user: updated };
    }),

  resetUserPassword: superAdminProcedure
    .input(resetUserPasswordSchema)
    .mutation(async ({ ctx, input }) => {
      const [target] = await ctx.db
        .select({ id: users.id, name: users.name, username: users.username })
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!target) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Akun pengguna tidak ditemukan.",
        });
      }

      const passwordHash = await bcrypt.hash(input.newPassword, 10);

      await ctx.db
        .update(users)
        .set({
          passwordHash,
          updatedAt: new Date(),
        })
        .where(eq(users.id, input.userId));

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "USER_PASSWORD_RESET",
        targetType: "user",
        targetId: target.id,
        summary: `Mereset password akun @${target.username} (${target.name})`,
        metadata: { username: target.username },
      });

      return {
        success: true,
        userId: target.id,
        name: target.name,
        username: target.username,
      };
    }),

  deleteUser: superAdminProcedure
    .input(deleteUserSchema)
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.user.id) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Anda tidak dapat menghapus akun yang sedang aktif digunakan.",
        });
      }

      const [target] = await ctx.db
        .select({
          id: users.id,
          role: users.role,
          username: users.username,
          name: users.name,
        })
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!target) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Akun pengguna tidak ditemukan.",
        });
      }

      if (target.role === "super_admin") {
        const superAdmins = await ctx.db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.role, "super_admin"));
        if (superAdmins.length <= 1) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Minimal harus ada satu akun Super Admin di dalam sistem.",
          });
        }
      }

      await ctx.db.delete(users).where(eq(users.id, input.userId));

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "USER_DELETED",
        targetType: "user",
        targetId: target.id,
        summary: `Menghapus akun @${target.username} (${target.name}, ${target.role})`,
        metadata: {
          username: target.username,
          role: target.role,
        },
      });

      return { deletedId: input.userId };
    }),

  listAuditLogs: superAdminProcedure
    .input(auditLogFilterSchema)
    .query(async ({ ctx, input }) => {
      const category = input?.category ?? "all";
      const search = input?.search?.trim().toLowerCase() ?? "";
      const limit = input?.limit ?? 80;

      const rows = await ctx.db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.id))
        .limit(400);

      const filtered = rows
        .filter((row) => {
          if (category === "user" && !row.action.startsWith("USER")) {
            return false;
          }
          if (category === "settings" && !row.action.startsWith("BRANDING")) {
            return false;
          }
          if (
            category === "exam" &&
            !row.action.startsWith("ATTEMPT") &&
            !row.action.startsWith("SESSION")
          ) {
            return false;
          }
          if (!search) return true;
          return (
            row.actorName.toLowerCase().includes(search) ||
            row.actorUsername.toLowerCase().includes(search) ||
            row.summary.toLowerCase().includes(search) ||
            row.action.toLowerCase().includes(search)
          );
        })
        .slice(0, limit);

      return {
        logs: filtered,
        totalFetched: rows.length,
      };
    }),

  listExamMonitoring: superAdminProcedure.query(async ({ ctx }) => {
    const [allAssignments, allClasses, allPackages, allMembers, allAttempts] =
      await Promise.all([
        ctx.db.select().from(classAssignments).orderBy(desc(classAssignments.id)),
        ctx.db.select().from(classes),
        ctx.db.select().from(questionPackages),
        ctx.db.select().from(classMembers),
        ctx.db.select().from(examAttempts),
      ]);

    const classMap = new Map(allClasses.map((c) => [c.id, c]));
    const pkgMap = new Map(allPackages.map((p) => [p.id, p]));

    const membersByClass = new Map<number, number>();
    for (const m of allMembers) {
      membersByClass.set(m.classId, (membersByClass.get(m.classId) ?? 0) + 1);
    }

    const statsByAssignment = new Map<
      number,
      { inProgress: number; submitted: number; forceFinished: number }
    >();
    for (const att of allAttempts) {
      const curr = statsByAssignment.get(att.assignmentId) ?? {
        inProgress: 0,
        submitted: 0,
        forceFinished: 0,
      };
      if (att.status === "in_progress") curr.inProgress += 1;
      else if (att.status === "submitted") curr.submitted += 1;
      else curr.forceFinished += 1;
      statsByAssignment.set(att.assignmentId, curr);
    }

    const sessions = allAssignments
      .map((a) => {
        const cls = classMap.get(a.classId);
        const pkg = pkgMap.get(a.packageId);
        const st = statsByAssignment.get(a.id) ?? {
          inProgress: 0,
          submitted: 0,
          forceFinished: 0,
        };
        return {
          assignmentId: a.id,
          classId: a.classId,
          className: cls?.name ?? "-",
          classCode: cls?.code ?? "-",
          packageTitle: pkg?.title ?? "-",
          subject: pkg?.subject ?? "-",
          status: a.status,
          startsAt: a.startsAt,
          endsAt: a.endsAt,
          durationMinutes: a.durationMinutes,
          totalMembers: membersByClass.get(a.classId) ?? 0,
          inProgressCount: st.inProgress,
          submittedCount: st.submitted,
          forceFinishedCount: st.forceFinished,
        };
      })
      .sort((a, b) => {
        const diff =
          SESSION_STATUS_ORDER[a.status] - SESSION_STATUS_ORDER[b.status];
        if (diff !== 0) return diff;
        return b.assignmentId - a.assignmentId;
      });

    return { sessions };
  }),

  getSessionMonitorDetail: superAdminProcedure
    .input(
      z.object({
        assignmentId: z.coerce.number().int().positive(),
        search: z.string().optional().default(""),
      })
    )
    .query(async ({ ctx, input }) => {
      const [assignment] = await ctx.db
        .select()
        .from(classAssignments)
        .where(eq(classAssignments.id, input.assignmentId))
        .limit(1);

      if (!assignment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Sesi ujian tidak ditemukan.",
        });
      }

      const [[cls], [pkg], members, attempts] = await Promise.all([
        ctx.db
          .select()
          .from(classes)
          .where(eq(classes.id, assignment.classId))
          .limit(1),
        ctx.db
          .select()
          .from(questionPackages)
          .where(eq(questionPackages.id, assignment.packageId))
          .limit(1),
        ctx.db
          .select({
            userId: users.id,
            name: users.name,
            username: users.username,
            institution: users.institution,
            isActive: users.isActive,
          })
          .from(classMembers)
          .innerJoin(users, eq(classMembers.userId, users.id))
          .where(eq(classMembers.classId, assignment.classId)),
        ctx.db
          .select()
          .from(examAttempts)
          .where(eq(examAttempts.assignmentId, assignment.id)),
      ]);

      const attemptByUser = new Map(attempts.map((a) => [a.userId, a]));
      const searchLower = input.search.trim().toLowerCase();

      const participants = members
        .map((m) => {
          const att = attemptByUser.get(m.userId);
          return {
            userId: m.userId,
            name: m.name,
            username: m.username,
            institution: m.institution,
            userIsActive: m.isActive,
            attemptId: att?.id ?? null,
            attemptStatus: (att?.status ?? "not_started") as
              | "not_started"
              | "in_progress"
              | "submitted"
              | "force_finished",
            startedAt: att?.startedAt ?? null,
            expiresAt: att?.expiresAt ?? null,
            submittedAt: att?.submittedAt ?? null,
            score: att?.score ?? null,
            answeredCount: att?.answeredCount ?? 0,
            tabSwitchCount: att?.tabSwitchCount ?? 0,
          };
        })
        .filter((p) => {
          if (!searchLower) return true;
          return (
            p.name.toLowerCase().includes(searchLower) ||
            p.username.toLowerCase().includes(searchLower) ||
            p.institution.toLowerCase().includes(searchLower)
          );
        })
        .sort((a, b) => a.name.localeCompare(b.name));

      return {
        assignment,
        classInfo: cls ?? null,
        packageInfo: pkg ?? null,
        participants,
      };
    }),

  extendAttemptTime: superAdminProcedure
    .input(extendAttemptSchema)
    .mutation(async ({ ctx, input }) => {
      const [attempt] = await ctx.db
        .select()
        .from(examAttempts)
        .where(eq(examAttempts.id, input.attemptId))
        .limit(1);

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Data pengerjaan ujian peserta tidak ditemukan.",
        });
      }

      if (attempt.status !== "in_progress") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Waktu hanya bisa ditambah untuk peserta yang masih mengerjakan. Gunakan Reset Ujian jika peserta perlu mengulang.",
        });
      }

      const [participant] = await ctx.db
        .select({ username: users.username, name: users.name })
        .from(users)
        .where(eq(users.id, attempt.userId))
        .limit(1);

      const newExpiresAt = new Date(
        Math.max(Date.now(), attempt.expiresAt.getTime()) +
          input.extraMinutes * 60 * 1000
      );

      await ctx.db
        .update(examAttempts)
        .set({ expiresAt: newExpiresAt })
        .where(eq(examAttempts.id, attempt.id));

      const [assignment] = await ctx.db
        .select()
        .from(classAssignments)
        .where(eq(classAssignments.id, attempt.assignmentId))
        .limit(1);

      if (assignment && newExpiresAt.getTime() > assignment.endsAt.getTime()) {
        await ctx.db
          .update(classAssignments)
          .set({
            endsAt: newExpiresAt,
            status: "berlangsung",
            updatedAt: new Date(),
          })
          .where(eq(classAssignments.id, assignment.id));
      }

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "ATTEMPT_EXTENDED_TIME",
        targetType: "attempt",
        targetId: attempt.id,
        summary: `Menambah waktu +${input.extraMinutes} menit untuk @${participant?.username ?? attempt.userId}`,
        metadata: {
          assignmentId: attempt.assignmentId,
          extraMinutes: input.extraMinutes,
          newExpiresAt: newExpiresAt.toISOString(),
        },
      });

      return { attemptId: attempt.id, expiresAt: newExpiresAt };
    }),

  forceFinishAttempt: superAdminProcedure
    .input(attemptActionSchema)
    .mutation(async ({ ctx, input }) => {
      const [attempt] = await ctx.db
        .select()
        .from(examAttempts)
        .where(eq(examAttempts.id, input.attemptId))
        .limit(1);

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Data pengerjaan ujian tidak ditemukan.",
        });
      }

      const [participant] = await ctx.db
        .select({ username: users.username })
        .from(users)
        .where(eq(users.id, attempt.userId))
        .limit(1);

      const finalized = await finalizeExamAttempt(
        ctx.db,
        attempt.id,
        "force_finished"
      );

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "ATTEMPT_FORCE_FINISHED",
        targetType: "attempt",
        targetId: attempt.id,
        summary: `Mengumpulkan paksa ujian @${participant?.username ?? attempt.userId} (skor: ${finalized.score ?? 0})`,
        metadata: {
          assignmentId: attempt.assignmentId,
          score: finalized.score,
        },
      });

      return finalized;
    }),

  resetParticipantAttempt: superAdminProcedure
    .input(attemptActionSchema)
    .mutation(async ({ ctx, input }) => {
      const [attempt] = await ctx.db
        .select()
        .from(examAttempts)
        .where(eq(examAttempts.id, input.attemptId))
        .limit(1);

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Data pengerjaan ujian peserta tidak ditemukan.",
        });
      }

      const [participant] = await ctx.db
        .select({ username: users.username, name: users.name })
        .from(users)
        .where(eq(users.id, attempt.userId))
        .limit(1);

      await ctx.db
        .delete(examAttempts)
        .where(eq(examAttempts.id, attempt.id));

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "ATTEMPT_RESET",
        targetType: "attempt",
        targetId: attempt.id,
        summary: `Mereset pengerjaan ujian @${participant?.username ?? attempt.userId} agar dapat mengulang`,
        metadata: {
          assignmentId: attempt.assignmentId,
          userId: attempt.userId,
          previousStatus: attempt.status,
          previousScore: attempt.score,
        },
      });

      return { resetAttemptId: attempt.id };
    }),
});
