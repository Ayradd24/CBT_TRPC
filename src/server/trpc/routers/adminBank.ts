import { TRPCError } from "@trpc/server";
import { asc, count, eq } from "drizzle-orm";
import { z } from "zod";
import { createPackageSchema, createQuestionSchema } from "@/lib/validators";
import { questionPackages, questions } from "@/server/db/schema";
import { invalidatePackageQuestionsCache } from "@/server/services/examService";
import { adminProcedure, createTRPCRouter } from "../init";

export const adminBankRouter = createTRPCRouter({
  list: adminProcedure.query(async ({ ctx }) => {
    const [packages, allQuestions] = await Promise.all([
      ctx.db
        .select()
        .from(questionPackages)
        .orderBy(asc(questionPackages.id)),
      ctx.db
        .select()
        .from(questions)
        .orderBy(asc(questions.orderNo), asc(questions.id)),
    ]);

    const byPackage = new Map<number, typeof allQuestions>();
    for (const q of allQuestions) {
      const list = byPackage.get(q.packageId) ?? [];
      list.push(q);
      byPackage.set(q.packageId, list);
    }

    return packages.map((pkg) => ({
      ...pkg,
      questions: byPackage.get(pkg.id) ?? [],
      questionCount: (byPackage.get(pkg.id) ?? []).length,
    }));
  }),

  createPackage: adminProcedure
    .input(createPackageSchema)
    .mutation(async ({ ctx, input }) => {
      const [inserted] = await ctx.db
        .insert(questionPackages)
        .values({
          title: input.title.trim(),
          subject: input.subject.trim(),
          status: input.status,
          defaultDurationMinutes: input.defaultDurationMinutes,
          passingScore: input.passingScore,
          instructions: input.instructions?.trim() ?? "",
          shuffleQuestionsDefault: input.shuffleQuestionsDefault,
          createdById: ctx.user.id,
        })
        .$returningId();

      const [created] = await ctx.db
        .select()
        .from(questionPackages)
        .where(eq(questionPackages.id, inserted.id))
        .limit(1);

      return created;
    }),

  getPackageContext: adminProcedure
    .input(z.object({ packageId: z.coerce.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const [[pkg], [cntRow]] = await Promise.all([
        ctx.db
          .select()
          .from(questionPackages)
          .where(eq(questionPackages.id, input.packageId))
          .limit(1),
        ctx.db
          .select({ cnt: count() })
          .from(questions)
          .where(eq(questions.packageId, input.packageId)),
      ]);

      if (!pkg) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Paket soal tidak ditemukan.",
        });
      }

      return {
        packageInfo: pkg,
        questionCount: Number(cntRow?.cnt ?? 0),
        nextOrderNo: Number(cntRow?.cnt ?? 0) + 1,
      };
    }),

  addQuestion: adminProcedure
    .input(createQuestionSchema)
    .mutation(async ({ ctx, input }) => {
      const [pkg] = await ctx.db
        .select()
        .from(questionPackages)
        .where(eq(questionPackages.id, input.packageId))
        .limit(1);

      if (!pkg) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Paket soal tidak ditemukan.",
        });
      }

      const [cntRow] = await ctx.db
        .select({ cnt: count() })
        .from(questions)
        .where(eq(questions.packageId, input.packageId));

      const nextOrder = Number(cntRow?.cnt ?? 0) + 1;

      const options =
        input.type === "true_false"
          ? [
              { key: "A", label: "Benar" },
              { key: "B", label: "Salah" },
            ]
          : input.type === "short_answer"
            ? []
            : input.options;

      const [inserted] = await ctx.db
        .insert(questions)
        .values({
          packageId: input.packageId,
          orderNo: nextOrder,
          type: input.type,
          difficulty: input.difficulty,
          pointsX10: input.pointsX10,
          prompt: input.prompt.trim(),
          optionsJson: options,
          correctKey: input.correctKey.trim(),
          explanation: input.explanation?.trim() ?? "",
        })
        .$returningId();

      const [created] = await ctx.db
        .select()
        .from(questions)
        .where(eq(questions.id, inserted.id))
        .limit(1);

      await invalidatePackageQuestionsCache(input.packageId);
      return created;
    }),

  deleteQuestion: adminProcedure
    .input(z.object({ questionId: z.coerce.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db
        .select({ id: questions.id, packageId: questions.packageId })
        .from(questions)
        .where(eq(questions.id, input.questionId))
        .limit(1);

      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Soal tidak ditemukan.",
        });
      }

      await ctx.db.delete(questions).where(eq(questions.id, input.questionId));
      await invalidatePackageQuestionsCache(existing.packageId);
      return { ok: true };
    }),

  updatePackageStatus: adminProcedure
    .input(
      z.object({
        packageId: z.coerce.number().int().positive(),
        status: z.enum(["siap", "draf"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db
        .update(questionPackages)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(questionPackages.id, input.packageId));

      const [updated] = await ctx.db
        .select()
        .from(questionPackages)
        .where(eq(questionPackages.id, input.packageId))
        .limit(1);
      return updated;
    }),
});
