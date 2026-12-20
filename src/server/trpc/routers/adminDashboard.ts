import { TRPCError } from "@trpc/server";
import { count, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  classAssignments,
  classes,
  classMembers,
  examAttempts,
  questionPackages,
  questions,
  users,
} from "@/server/db/schema";
import { recordAuditLog } from "@/server/audit";
import { finalizeExamAttempt } from "@/server/services/examService";
import { adminProcedure, createTRPCRouter } from "../init";

export const adminDashboardRouter = createTRPCRouter({
  overview: adminProcedure
    .input(
      z
        .object({
          classStatus: z
            .enum(["semua", "aktif", "terjadwal", "selesai"])
            .default("semua"),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const filterStatus = input?.classStatus ?? "semua";

      const [
        allClasses,
        memberRows,
        allPackages,
        questionCounts,
        allAssignments,
        allAttempts,
      ] = await Promise.all([
        ctx.db.select().from(classes).orderBy(desc(classes.id)),
        ctx.db.select().from(classMembers),
        ctx.db.select().from(questionPackages),
        ctx.db
          .select({
            packageId: questions.packageId,
            cnt: count(),
          })
          .from(questions)
          .groupBy(questions.packageId),
        ctx.db
          .select()
          .from(classAssignments)
          .orderBy(desc(classAssignments.id)),
        ctx.db.select().from(examAttempts),
      ]);

      const classMap = new Map(allClasses.map((c) => [c.id, c]));
      const packageMap = new Map(allPackages.map((p) => [p.id, p]));
      const qCountMap = new Map(
        questionCounts.map((q) => [q.packageId, Number(q.cnt)])
      );

      const memberCountByClass = new Map<number, number>();
      const uniqueParticipants = new Set<number>();
      for (const m of memberRows) {
        memberCountByClass.set(
          m.classId,
          (memberCountByClass.get(m.classId) ?? 0) + 1
        );
        uniqueParticipants.add(m.userId);
      }

      const activeAttemptsByAssignment = new Map<number, number>();
      for (const att of allAttempts) {
        if (att.status === "in_progress") {
          activeAttemptsByAssignment.set(
            att.assignmentId,
            (activeAttemptsByAssignment.get(att.assignmentId) ?? 0) + 1
          );
        }
      }

      const runningSessions = allAssignments
        .filter((a) => a.status === "berlangsung")
        .map((a) => {
          const cls = classMap.get(a.classId);
          const pkg = packageMap.get(a.packageId);
          return {
            assignmentId: a.id,
            classId: a.classId,
            className: cls?.name ?? "-",
            classCode: cls?.code ?? "-",
            packageTitle: pkg?.title ?? "-",
            startsAt: a.startsAt,
            endsAt: a.endsAt,
            activeParticipants:
              activeAttemptsByAssignment.get(a.id) ??
              memberCountByClass.get(a.classId) ??
              0,
          };
        });

      const assignmentsByClass = new Map<number, typeof allAssignments>();
      for (const a of allAssignments) {
        const list = assignmentsByClass.get(a.classId) ?? [];
        list.push(a);
        assignmentsByClass.set(a.classId, list);
      }

      const statusCounts = {
        semua: allClasses.length,
        aktif: allClasses.filter((c) => c.status === "aktif").length,
        terjadwal: allClasses.filter((c) => c.status === "terjadwal").length,
        selesai: allClasses.filter((c) => c.status === "selesai").length,
      };

      const filteredClasses = allClasses
        .filter((c) => filterStatus === "semua" || c.status === filterStatus)
        .map((c) => {
          const clsAssignments = assignmentsByClass.get(c.id) ?? [];
          const primaryAssign = clsAssignments[0];
          const primaryPkg = primaryAssign
            ? packageMap.get(primaryAssign.packageId)
            : undefined;
          const qCnt = primaryPkg ? qCountMap.get(primaryPkg.id) ?? 0 : 0;
          return {
            id: c.id,
            name: c.name,
            code: c.code,
            status: c.status,
            participantsCount: memberCountByClass.get(c.id) ?? 0,
            assignedPackageLabel: primaryPkg
              ? `${primaryPkg.title} (${qCnt} soal)`
              : "Belum ada paket ditugaskan",
            assignmentCount: clsAssignments.length,
          };
        });

      const totalQuestionsCount = Array.from(qCountMap.values()).reduce(
        (sum, v) => sum + v,
        0
      );
      const runningParticipantsCount = allAttempts.filter(
        (a) => a.status === "in_progress"
      ).length;

      return {
        stats: {
          activeClassesCount: allClasses.filter((c) => c.status !== "selesai")
            .length,
          totalClassesCount: allClasses.length,
          totalParticipantsCount: uniqueParticipants.size,
          totalPackagesCount: allPackages.length,
          totalQuestionsCount,
          runningSessionsCount: runningSessions.length,
          runningParticipantsCount,
        },
        runningSessions,
        statusCounts,
        classes: filteredClasses,
      };
    }),

  sessionMonitor: adminProcedure
    .input(
      z.object({
        assignmentId: z.coerce.number().int().positive(),
        search: z.string().optional().default(""),
        statusFilter: z
          .enum(["semua", "mengerjakan", "selesai"])
          .default("semua"),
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

      const [[cls], [pkg], qRows, members, attempts] = await Promise.all([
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
          .select({ id: questions.id })
          .from(questions)
          .where(eq(questions.packageId, assignment.packageId)),
        ctx.db
          .select({
            userId: users.id,
            name: users.name,
            username: users.username,
            institution: users.institution,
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
      const totalQuestions = qRows.length;
      const nowMs = Date.now();
      const remainingSeconds =
        assignment.status === "selesai"
          ? 0
          : Math.max(0, Math.floor((assignment.endsAt.getTime() - nowMs) / 1000));

      const allParticipants = members.map((m) => {
        const att = attemptByUser.get(m.userId);
        const state: "mengerjakan" | "selesai" | "belum_mulai" = !att
          ? "belum_mulai"
          : att.status === "in_progress"
            ? "mengerjakan"
            : "selesai";
        const answeredCount = att?.answeredCount ?? 0;
        const progressPercent =
          totalQuestions > 0
            ? Math.min(100, Math.round((answeredCount / totalQuestions) * 100))
            : 0;
        return {
          userId: m.userId,
          attemptId: att?.id ?? null,
          name: m.name,
          institution: m.institution,
          state,
          answeredCount,
          totalQuestions,
          progressPercent,
          startedAt: att?.startedAt ?? null,
          submittedAt: att?.submittedAt ?? null,
          score: att?.score ?? null,
        };
      });

      const searchLower = input.search.trim().toLowerCase();
      const filteredParticipants = allParticipants.filter((p) => {
        if (searchLower && !p.name.toLowerCase().includes(searchLower)) {
          return false;
        }
        if (input.statusFilter === "mengerjakan") {
          return p.state === "mengerjakan";
        }
        if (input.statusFilter === "selesai") {
          return p.state === "selesai";
        }
        return true;
      });

      const activeCount = allParticipants.filter(
        (p) => p.state === "mengerjakan"
      ).length;
      const submittedCount = allParticipants.filter(
        (p) => p.state === "selesai"
      ).length;

      return {
        assignment,
        classInfo: cls,
        packageInfo: pkg,
        totalQuestions,
        remainingSeconds,
        summary: {
          totalMembers: members.length,
          activeOrJoinedCount: activeCount + submittedCount,
          inProgressCount: activeCount,
          submittedCount,
        },
        participants: filteredParticipants,
      };
    }),

  extendSession: adminProcedure
    .input(
      z.object({
        assignmentId: z.coerce.number().int().positive(),
        extraMinutes: z.coerce.number().int().min(1).max(240).default(15),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [assignment] = await ctx.db
        .select()
        .from(classAssignments)
        .where(eq(classAssignments.id, input.assignmentId))
        .limit(1);

      if (!assignment) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Sesi tidak ditemukan." });
      }

      const newEndsAt = new Date(
        Math.max(Date.now(), assignment.endsAt.getTime()) +
          input.extraMinutes * 60 * 1000
      );

      await ctx.db
        .update(classAssignments)
        .set({
          endsAt: newEndsAt,
          durationMinutes: assignment.durationMinutes + input.extraMinutes,
          status: "berlangsung",
          updatedAt: new Date(),
        })
        .where(eq(classAssignments.id, assignment.id));

      const liveAttempts = await ctx.db
        .select()
        .from(examAttempts)
        .where(eq(examAttempts.assignmentId, assignment.id));

      for (const att of liveAttempts) {
        if (att.status === "in_progress") {
          await ctx.db
            .update(examAttempts)
            .set({
              expiresAt: new Date(
                Math.max(Date.now(), att.expiresAt.getTime()) +
                  input.extraMinutes * 60 * 1000
              ),
            })
            .where(eq(examAttempts.id, att.id));
        }
      }

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "SESSION_EXTENDED",
        targetType: "assignment",
        targetId: assignment.id,
        summary: `Menambah waktu sesi ujian #${assignment.id} selama +${input.extraMinutes} menit`,
        metadata: { extraMinutes: input.extraMinutes, endsAt: newEndsAt.toISOString() },
      });

      return { endsAt: newEndsAt };
    }),

  endSession: adminProcedure
    .input(z.object({ assignmentId: z.coerce.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(classAssignments)
        .set({
          status: "selesai",
          endsAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(classAssignments.id, input.assignmentId));

      const liveAttempts = await ctx.db
        .select({ id: examAttempts.id })
        .from(examAttempts)
        .where(eq(examAttempts.assignmentId, input.assignmentId));

      if (liveAttempts.length > 0) {
        const pendingRows = await ctx.db
          .select({ id: examAttempts.id })
          .from(examAttempts)
          .where(inArray(examAttempts.id, liveAttempts.map((a) => a.id)));

        for (const row of pendingRows) {
          await finalizeExamAttempt(ctx.db, row.id, "force_finished");
        }
      }

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "SESSION_FORCE_CLOSED",
        targetType: "assignment",
        targetId: input.assignmentId,
        summary: `Menutup sesi ujian #${input.assignmentId} secara paksa`,
      });

      return { ok: true };
    }),

  forceFinishAttempt: adminProcedure
    .input(z.object({ attemptId: z.coerce.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const updated = await finalizeExamAttempt(
        ctx.db,
        input.attemptId,
        "force_finished"
      );

      await recordAuditLog(ctx.db, {
        actor: ctx.user,
        action: "ATTEMPT_FORCE_FINISHED",
        targetType: "attempt",
        targetId: input.attemptId,
        summary: `Mengumpulkan paksa pengerjaan ujian #${input.attemptId} (skor: ${updated.score ?? 0})`,
      });

      return updated;
    }),
});
