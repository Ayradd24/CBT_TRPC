import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  classAssignments,
  classes,
  examAttempts,
  questionPackages,
  users,
} from "@/server/db/schema";
import { getGradedAttemptDetail } from "@/server/services/examService";
import { adminProcedure, createTRPCRouter } from "../init";

export const adminResultRouter = createTRPCRouter({
  overview: adminProcedure
    .input(
      z
        .object({
          classId: z.coerce.number().int().positive().nullable().optional(),
          packageId: z.coerce.number().int().positive().nullable().optional(),
          search: z.string().optional().default(""),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const classIdFilter = input?.classId ?? null;
      const packageIdFilter = input?.packageId ?? null;
      const searchLower = (input?.search ?? "").trim().toLowerCase();

      const [allClasses, allPackages, allAssignments, allAttempts, allUsers] =
        await Promise.all([
          ctx.db.select().from(classes).orderBy(asc(classes.id)),
          ctx.db.select().from(questionPackages).orderBy(asc(questionPackages.id)),
          ctx.db.select().from(classAssignments),
          ctx.db
            .select()
            .from(examAttempts)
            .where(
              and(
                eq(examAttempts.status, "submitted")
              )
            )
            .orderBy(desc(examAttempts.submittedAt), desc(examAttempts.id)),
          ctx.db.select({ id: users.id, name: users.name, username: users.username, institution: users.institution }).from(users),
        ]);

      // Include force_finished attempts cleanly too
      const finishedAttempts = await ctx.db
        .select()
        .from(examAttempts)
        .orderBy(desc(examAttempts.submittedAt), desc(examAttempts.id));

      const completed = finishedAttempts.filter(
        (a) => a.status === "submitted" || a.status === "force_finished"
      );
      void allAttempts;

      const classMap = new Map(allClasses.map((c) => [c.id, c]));
      const pkgMap = new Map(allPackages.map((p) => [p.id, p]));
      const assignMap = new Map(allAssignments.map((a) => [a.id, a]));
      const userMap = new Map(allUsers.map((u) => [u.id, u]));

      const rows = completed
        .map((att) => {
          const assign = assignMap.get(att.assignmentId);
          if (!assign) return null;
          const cls = classMap.get(assign.classId);
          const pkg = pkgMap.get(assign.packageId);
          const usr = userMap.get(att.userId);
          if (!cls || !pkg || !usr) return null;

          if (classIdFilter && cls.id !== classIdFilter) return null;
          if (packageIdFilter && pkg.id !== packageIdFilter) return null;
          if (
            searchLower &&
            !usr.name.toLowerCase().includes(searchLower) &&
            !usr.username.toLowerCase().includes(searchLower) &&
            !cls.code.toLowerCase().includes(searchLower)
          ) {
            return null;
          }

          const score = att.score ?? 0;
          const passed = score >= assign.passingScore;
          return {
            attemptId: att.id,
            participantName: usr.name,
            participantUsername: usr.username,
            institution: usr.institution,
            classId: cls.id,
            classCode: cls.code,
            className: cls.name,
            packageId: pkg.id,
            packageTitle: pkg.title,
            submittedAt: att.submittedAt ?? att.startedAt,
            score,
            passingScore: assign.passingScore,
            passed,
            correctCount: att.correctCount,
            wrongCount: att.wrongCount,
            unansweredCount: att.unansweredCount,
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      const completedCount = rows.length;
      const averageScore =
        completedCount > 0
          ? Number(
              (
                rows.reduce((sum, r) => sum + r.score, 0) / completedCount
              ).toFixed(1)
            )
          : 0;
      const highestRow =
        completedCount > 0
          ? rows.reduce((best, r) => (r.score > best.score ? r : best), rows[0])
          : null;
      const passedCount = rows.filter((r) => r.passed).length;
      const passRate =
        completedCount > 0 ? Math.round((passedCount / completedCount) * 100) : 0;

      return {
        classes: allClasses,
        packages: allPackages,
        stats: {
          completedCount,
          averageScore,
          highestScore: highestRow?.score ?? 0,
          highestClassCode: highestRow?.classCode ?? "-",
          passedCount,
          passRate,
        },
        rows,
      };
    }),

  attemptDetail: adminProcedure
    .input(z.object({ attemptId: z.coerce.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      return getGradedAttemptDetail(ctx.db, input.attemptId);
    }),
});
