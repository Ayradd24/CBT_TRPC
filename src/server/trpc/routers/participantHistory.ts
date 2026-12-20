import { TRPCError } from "@trpc/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  classAssignments,
  classes,
  classMembers,
  examAttempts,
  questionPackages,
} from "@/server/db/schema";
import { getGradedAttemptDetail } from "@/server/services/examService";
import { createTRPCRouter, pesertaProcedure } from "../init";

export const participantHistoryRouter = createTRPCRouter({
  list: pesertaProcedure
    .input(
      z
        .object({
          classId: z.coerce.number().int().positive().nullable().optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const classIdFilter = input?.classId ?? null;

      const [myMemberships, allClasses, allAssignments, allPackages, myAttempts] =
        await Promise.all([
          ctx.db
            .select()
            .from(classMembers)
            .where(eq(classMembers.userId, ctx.user.id)),
          ctx.db.select().from(classes),
          ctx.db.select().from(classAssignments),
          ctx.db.select().from(questionPackages),
          ctx.db
            .select()
            .from(examAttempts)
            .where(eq(examAttempts.userId, ctx.user.id))
            .orderBy(desc(examAttempts.submittedAt), desc(examAttempts.id)),
        ]);

      const clsMap = new Map(allClasses.map((c) => [c.id, c]));
      const assignMap = new Map(allAssignments.map((a) => [a.id, a]));
      const pkgMap = new Map(allPackages.map((p) => [p.id, p]));

      const joinedClasses = myMemberships
        .map((m) => clsMap.get(m.classId))
        .filter((c): c is NonNullable<typeof c> => Boolean(c));

      const completed = myAttempts
        .filter((a) => a.status === "submitted" || a.status === "force_finished")
        .map((att) => {
          const assign = assignMap.get(att.assignmentId);
          if (!assign) return null;
          const cls = clsMap.get(assign.classId);
          const pkg = pkgMap.get(assign.packageId);
          if (!cls || !pkg) return null;
          if (classIdFilter && cls.id !== classIdFilter) return null;

          const score = att.score ?? 0;
          return {
            attemptId: att.id,
            assignmentId: assign.id,
            classId: cls.id,
            classCode: cls.code,
            className: cls.name,
            packageTitle: pkg.title,
            submittedAt: att.submittedAt ?? att.startedAt,
            score,
            passingScore: assign.passingScore,
            passed: score >= assign.passingScore,
            correctCount: att.correctCount,
            totalQuestions:
              att.correctCount + att.wrongCount + att.unansweredCount,
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      const completedCount = completed.length;
      const averageScore =
        completedCount > 0
          ? Number(
              (
                completed.reduce((sum, r) => sum + r.score, 0) / completedCount
              ).toFixed(1)
            )
          : 0;
      const topRow =
        completedCount > 0
          ? completed.reduce(
              (best, r) => (r.score > best.score ? r : best),
              completed[0]
            )
          : null;

      return {
        joinedClasses,
        stats: {
          completedCount,
          joinedClassCount: joinedClasses.length,
          averageScore,
          highestScore: topRow?.score ?? 0,
          highestPackageTitle: topRow?.packageTitle ?? "-",
        },
        rows: completed,
      };
    }),

  detail: pesertaProcedure
    .input(z.object({ attemptId: z.coerce.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const detail = await getGradedAttemptDetail(ctx.db, input.attemptId);
      if (detail.attempt.userId !== ctx.user.id) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak memiliki akses untuk melihat hasil peserta lain.",
        });
      }
      return detail;
    }),
});
