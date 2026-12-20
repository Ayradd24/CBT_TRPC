import { TRPCError } from "@trpc/server";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { saveAnswerSchema, submitAttemptSchema } from "@/lib/validators";
import {
  computeAttemptExpiresAtMs,
  computeEffectiveRemainingMinutes,
  resolveEffectiveScheduleStatus,
} from "@/lib/exam-timing";
import {
  attemptAnswers,
  classAssignments,
  classes,
  classMembers,
  examAttempts,
  questionPackages,
  questions,
} from "@/server/db/schema";
import { recordAttemptHeartbeat } from "@/server/redis";
import {
  finalizeExamAttempt,
  getPackageQuestionsCached,
  recomputeAnsweredCount,
} from "@/server/services/examService";
import { createTRPCRouter, pesertaProcedure } from "../init";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const participantExamRouter = createTRPCRouter({
  getPreparation: pesertaProcedure
    .input(z.object({ assignmentId: z.coerce.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const [assignment] = await ctx.db
        .select()
        .from(classAssignments)
        .where(eq(classAssignments.id, input.assignmentId))
        .limit(1);

      if (!assignment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Ujian tidak ditemukan.",
        });
      }

      const [[member], [cls], [pkg], [qCntRow], [existingAttempt]] =
        await Promise.all([
          ctx.db
            .select({ id: classMembers.id })
            .from(classMembers)
            .where(
              and(
                eq(classMembers.classId, assignment.classId),
                eq(classMembers.userId, ctx.user.id)
              )
            )
            .limit(1),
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
            .select({ cnt: count() })
            .from(questions)
            .where(eq(questions.packageId, assignment.packageId)),
          ctx.db
            .select()
            .from(examAttempts)
            .where(
              and(
                eq(examAttempts.assignmentId, assignment.id),
                eq(examAttempts.userId, ctx.user.id)
              )
            )
            .limit(1),
        ]);

      if (!member) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda belum tergabung di kelas untuk ujian ini.",
        });
      }

      const nowMs = Date.now();
      const scheduleStatus = resolveEffectiveScheduleStatus(
        assignment.status,
        assignment.startsAt,
        assignment.endsAt,
        nowMs
      );
      const effectiveMinutes = computeEffectiveRemainingMinutes(
        assignment.durationMinutes,
        assignment.endsAt.getTime(),
        existingAttempt?.expiresAt?.getTime() ?? null,
        nowMs
      );

      return {
        assignment,
        scheduleStatus,
        effectiveMinutes,
        classInfo: cls,
        packageInfo: pkg,
        questionCount: Number(qCntRow?.cnt ?? 0),
        existingAttempt: existingAttempt ?? null,
      };
    }),

  startOrResume: pesertaProcedure
    .input(z.object({ assignmentId: z.coerce.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const [assignment] = await ctx.db
        .select()
        .from(classAssignments)
        .where(eq(classAssignments.id, input.assignmentId))
        .limit(1);

      if (!assignment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Penugasan ujian tidak ditemukan.",
        });
      }

      const [member] = await ctx.db
        .select({ id: classMembers.id })
        .from(classMembers)
        .where(
          and(
            eq(classMembers.classId, assignment.classId),
            eq(classMembers.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (!member) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Anda tidak terdaftar pada kelas ini.",
        });
      }

      const [[cls], [pkg], pkgQuestions] = await Promise.all([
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
        getPackageQuestionsCached(ctx.db, assignment.packageId),
      ]);

      let [attempt] = await ctx.db
        .select()
        .from(examAttempts)
        .where(
          and(
            eq(examAttempts.assignmentId, assignment.id),
            eq(examAttempts.userId, ctx.user.id)
          )
        )
        .limit(1);

      const now = new Date();
      const nowMs = now.getTime();
      const effectiveScheduleStatus = resolveEffectiveScheduleStatus(
        assignment.status,
        assignment.startsAt,
        assignment.endsAt,
        nowMs
      );

      if (!attempt) {
        if (effectiveScheduleStatus === "terjadwal") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Sesi ujian belum dibuka sesuai jadwal yang ditentukan.",
          });
        }
        if (effectiveScheduleStatus === "selesai") {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Batas akhir pengerjaan sesi ujian ini telah berakhir.",
          });
        }

        if (assignment.status === "terjadwal") {
          await ctx.db
            .update(classAssignments)
            .set({ status: "berlangsung", updatedAt: now })
            .where(eq(classAssignments.id, assignment.id));
        }

        const expiresAt = new Date(
          computeAttemptExpiresAtMs(
            nowMs,
            assignment.endsAt.getTime(),
            assignment.durationMinutes
          )
        );

        const orderedIds = assignment.shuffleQuestions
          ? shuffleArray(pkgQuestions.map((q) => q.id))
          : pkgQuestions.map((q) => q.id);

        await ctx.db
          .insert(examAttempts)
          .values({
            assignmentId: assignment.id,
            userId: ctx.user.id,
            status: "in_progress",
            startedAt: now,
            expiresAt,
            questionOrderJson: orderedIds,
          })
          .onConflictDoNothing();

        const [fetched] = await ctx.db
          .select()
          .from(examAttempts)
          .where(
            and(
              eq(examAttempts.assignmentId, assignment.id),
              eq(examAttempts.userId, ctx.user.id)
            )
          )
          .limit(1);
        attempt = fetched;
      }

      if (!attempt) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Gagal memulai sesi ujian.",
        });
      }

      // Check expiration
      if (
        attempt.status === "in_progress" &&
        Date.now() > attempt.expiresAt.getTime()
      ) {
        attempt = await finalizeExamAttempt(ctx.db, attempt.id, "submitted");
      }

      if (attempt.status !== "in_progress") {
        return {
          alreadySubmitted: true as const,
          attemptId: attempt.id,
          assignmentId: assignment.id,
        };
      }

      const savedRows = await ctx.db
        .select()
        .from(attemptAnswers)
        .where(eq(attemptAnswers.attemptId, attempt.id));

      const qById = new Map(pkgQuestions.map((q) => [q.id, q]));
      const orderedList =
        attempt.questionOrderJson.length > 0
          ? attempt.questionOrderJson
              .map((id) => qById.get(id))
              .filter((q): q is NonNullable<typeof q> => Boolean(q))
          : pkgQuestions;

      // Never leak correctKey or explanation during active attempt
      const safeQuestions = orderedList.map((q, index) => ({
        id: q.id,
        number: index + 1,
        type: q.type,
        difficulty: q.difficulty,
        pointsX10: q.pointsX10,
        prompt: q.prompt,
        options: q.optionsJson,
      }));

      const answersMap: Record<number, string> = {};
      for (const ans of savedRows) {
        if (ans.selectedKey) {
          answersMap[ans.questionId] = ans.selectedKey;
        }
      }

      const remainingSeconds = Math.max(
        0,
        Math.floor((attempt.expiresAt.getTime() - Date.now()) / 1000)
      );

      return {
        alreadySubmitted: false as const,
        attemptId: attempt.id,
        assignmentId: assignment.id,
        className: cls?.name ?? "-",
        classCode: cls?.code ?? "-",
        packageTitle: pkg?.title ?? "-",
        remainingSeconds,
        expiresAt: attempt.expiresAt.toISOString(),
        questions: safeQuestions,
        savedAnswers: answersMap,
      };
    }),

  saveAnswer: pesertaProcedure
    .input(saveAnswerSchema)
    .mutation(async ({ ctx, input }) => {
      const [attempt] = await ctx.db
        .select()
        .from(examAttempts)
        .where(
          and(
            eq(examAttempts.id, input.attemptId),
            eq(examAttempts.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Sesi ujian tidak ditemukan.",
        });
      }

      if (attempt.status !== "in_progress") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Ujian sudah dikumpulkan dan tidak dapat diubah.",
        });
      }

      if (Date.now() > attempt.expiresAt.getTime() + 5_000) {
        await finalizeExamAttempt(ctx.db, attempt.id, "submitted");
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Waktu pengerjaan ujian telah habis dan jawaban telah dikumpulkan otomatis.",
        });
      }

      const now = new Date();
      await ctx.db
        .insert(attemptAnswers)
        .values({
          attemptId: attempt.id,
          questionId: input.questionId,
          selectedKey: input.selectedKey,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [attemptAnswers.attemptId, attemptAnswers.questionId],
          set: {
            selectedKey: input.selectedKey,
            updatedAt: now,
          },
        });

      const answeredCount = await recomputeAnsweredCount(ctx.db, attempt.id);
      await recordAttemptHeartbeat(
        attempt.assignmentId,
        ctx.user.id,
        answeredCount
      );

      return { ok: true, answeredCount, savedAt: now.toISOString() };
    }),

  submitAttempt: pesertaProcedure
    .input(submitAttemptSchema)
    .mutation(async ({ ctx, input }) => {
      const [attempt] = await ctx.db
        .select()
        .from(examAttempts)
        .where(
          and(
            eq(examAttempts.id, input.attemptId),
            eq(examAttempts.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Sesi ujian tidak ditemukan.",
        });
      }

      const finalized = await finalizeExamAttempt(
        ctx.db,
        attempt.id,
        "submitted",
        input.answers
      );

      return {
        attemptId: finalized.id,
        assignmentId: finalized.assignmentId,
        status: finalized.status,
      };
    }),

  getSubmittedSummary: pesertaProcedure
    .input(z.object({ assignmentId: z.coerce.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const [attempt] = await ctx.db
        .select()
        .from(examAttempts)
        .where(
          and(
            eq(examAttempts.assignmentId, input.assignmentId),
            eq(examAttempts.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (!attempt) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Hasil pengumpulan ujian tidak ditemukan.",
        });
      }

      const [assignment] = await ctx.db
        .select()
        .from(classAssignments)
        .where(eq(classAssignments.id, attempt.assignmentId))
        .limit(1);

      if (!assignment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Penugasan ujian tidak ditemukan.",
        });
      }

      const [[cls], [pkg], [qCntRow]] = await Promise.all([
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
          .select({ cnt: count() })
          .from(questions)
          .where(eq(questions.packageId, assignment.packageId)),
      ]);

      return {
        attemptId: attempt.id,
        assignmentId: assignment.id,
        className: cls?.name ?? "-",
        classCode: cls?.code ?? "-",
        packageTitle: pkg?.title ?? "-",
        submittedAt: attempt.submittedAt ?? attempt.startedAt,
        answeredCount: attempt.answeredCount,
        totalQuestions: Number(qCntRow?.cnt ?? 0),
        showScoreImmediately: assignment.showScoreImmediately,
        score: assignment.showScoreImmediately ? attempt.score : null,
        passingScore: assignment.passingScore,
      };
    }),
});
