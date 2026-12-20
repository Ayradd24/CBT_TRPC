import { TRPCError } from "@trpc/server";
import { count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { generateClassCode } from "@/lib/utils";
import { assignPackageSchema, createClassSchema } from "@/lib/validators";
import {
  classAssignments,
  classes,
  classMembers,
  questionPackages,
  questions,
} from "@/server/db/schema";
import { adminProcedure, createTRPCRouter } from "../init";

export const adminClassRouter = createTRPCRouter({
  list: adminProcedure.query(async ({ ctx }) => {
    const [allClasses, allMembers, allAssignments, allPackages, qCounts] =
      await Promise.all([
        ctx.db.select().from(classes).orderBy(desc(classes.id)),
        ctx.db.select().from(classMembers),
        ctx.db
          .select()
          .from(classAssignments)
          .orderBy(desc(classAssignments.id)),
        ctx.db.select().from(questionPackages),
        ctx.db
          .select({ packageId: questions.packageId, cnt: count() })
          .from(questions)
          .groupBy(questions.packageId),
      ]);

    const pkgMap = new Map(allPackages.map((p) => [p.id, p]));
    const qCountMap = new Map(qCounts.map((q) => [q.packageId, Number(q.cnt)]));

    const membersPerClass = new Map<number, number>();
    for (const m of allMembers) {
      membersPerClass.set(m.classId, (membersPerClass.get(m.classId) ?? 0) + 1);
    }

    const assignmentsPerClass = new Map<number, typeof allAssignments>();
    for (const a of allAssignments) {
      const arr = assignmentsPerClass.get(a.classId) ?? [];
      arr.push(a);
      assignmentsPerClass.set(a.classId, arr);
    }

    return allClasses.map((c) => {
      const clsAssignments = assignmentsPerClass.get(c.id) ?? [];
      return {
        ...c,
        participantsCount: membersPerClass.get(c.id) ?? 0,
        assignmentsCount: clsAssignments.length,
        assignments: clsAssignments.map((a) => {
          const pkg = pkgMap.get(a.packageId);
          return {
            ...a,
            packageTitle: pkg?.title ?? "Paket Soal",
            questionCount: qCountMap.get(a.packageId) ?? 0,
          };
        }),
      };
    });
  }),

  generateUniqueCode: adminProcedure.query(async ({ ctx }) => {
    for (let i = 0; i < 8; i++) {
      const candidate = generateClassCode();
      const [exists] = await ctx.db
        .select({ id: classes.id })
        .from(classes)
        .where(eq(classes.code, candidate))
        .limit(1);
      if (!exists) return { code: candidate };
    }
    return { code: generateClassCode() };
  }),

  listPackagesForForm: adminProcedure.query(async ({ ctx }) => {
    const [pkgs, qCounts] = await Promise.all([
      ctx.db.select().from(questionPackages).orderBy(desc(questionPackages.id)),
      ctx.db
        .select({ packageId: questions.packageId, cnt: count() })
        .from(questions)
        .groupBy(questions.packageId),
    ]);
    const qMap = new Map(qCounts.map((q) => [q.packageId, Number(q.cnt)]));
    return pkgs.map((p) => ({
      ...p,
      questionCount: qMap.get(p.id) ?? 0,
    }));
  }),

  create: adminProcedure
    .input(createClassSchema)
    .mutation(async ({ ctx, input }) => {
      const normalizedCode = input.code.trim().toUpperCase();
      const [dup] = await ctx.db
        .select({ id: classes.id })
        .from(classes)
        .where(eq(classes.code, normalizedCode))
        .limit(1);

      if (dup) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `Kode kelas ${normalizedCode} sudah digunakan. Silakan acak kode baru.`,
        });
      }

      const [insertedClass] = await ctx.db
        .insert(classes)
        .values({
          code: normalizedCode,
          name: input.name.trim(),
          category: input.category.trim(),
          supervisorName: ctx.user.name,
          description: input.description?.trim() ?? "",
          maxParticipants: input.maxParticipants,
          status: input.initialStatus,
          createdById: ctx.user.id,
        })
        .$returningId();

      const [created] = await ctx.db
        .select()
        .from(classes)
        .where(eq(classes.id, insertedClass.id))
        .limit(1);

      if (input.initialPackageId) {
        const [pkg] = await ctx.db
          .select()
          .from(questionPackages)
          .where(eq(questionPackages.id, input.initialPackageId))
          .limit(1);

        if (pkg) {
          const startsAt = input.initialStartsAt
            ? new Date(input.initialStartsAt)
            : new Date();
          const endsAt = new Date(
            startsAt.getTime() + pkg.defaultDurationMinutes * 60 * 1000
          );
          await ctx.db.insert(classAssignments).values({
            classId: created.id,
            packageId: pkg.id,
            status: input.initialStatus === "aktif" ? "berlangsung" : "terjadwal",
            startsAt,
            endsAt,
            durationMinutes: pkg.defaultDurationMinutes,
            passingScore: pkg.passingScore,
            shuffleQuestions: pkg.shuffleQuestionsDefault,
            shuffleOptions: true,
            showScoreImmediately: false,
          });
        }
      }

      return created;
    }),

  getAssignFormContext: adminProcedure
    .input(z.object({ classId: z.coerce.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      const [[cls], [memberRes], pkgs, qCounts, existing] = await Promise.all([
        ctx.db.select().from(classes).where(eq(classes.id, input.classId)).limit(1),
        ctx.db
          .select({ cnt: count() })
          .from(classMembers)
          .where(eq(classMembers.classId, input.classId)),
        ctx.db.select().from(questionPackages).orderBy(desc(questionPackages.id)),
        ctx.db
          .select({ packageId: questions.packageId, cnt: count() })
          .from(questions)
          .groupBy(questions.packageId),
        ctx.db
          .select()
          .from(classAssignments)
          .where(eq(classAssignments.classId, input.classId))
          .orderBy(desc(classAssignments.id)),
      ]);

      if (!cls) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Kelas tidak ditemukan.",
        });
      }

      const qMap = new Map(qCounts.map((q) => [q.packageId, Number(q.cnt)]));
      const pkgMap = new Map(pkgs.map((p) => [p.id, p]));

      return {
        classInfo: {
          ...cls,
          participantsCount: Number(memberRes?.cnt ?? 0),
        },
        packages: pkgs.map((p) => ({
          ...p,
          questionCount: qMap.get(p.id) ?? 0,
        })),
        existingAssignments: existing.map((a) => ({
          ...a,
          packageTitle: pkgMap.get(a.packageId)?.title ?? "Paket Soal",
          questionCount: qMap.get(a.packageId) ?? 0,
        })),
      };
    }),

  assignPackage: adminProcedure
    .input(assignPackageSchema)
    .mutation(async ({ ctx, input }) => {
      const startsAt = new Date(input.startsAt);
      const endsAt = new Date(input.endsAt);

      if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Format tanggal mulai atau batas akhir tidak valid.",
        });
      }

      if (endsAt <= startsAt) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Batas akhir pengumpulan harus setelah waktu mulai.",
        });
      }

      const now = new Date();
      const computedStatus: "berlangsung" | "terjadwal" | "selesai" =
        now >= startsAt && now <= endsAt
          ? "berlangsung"
          : now < startsAt
            ? "terjadwal"
            : "selesai";

      const [insertedAssignment] = await ctx.db
        .insert(classAssignments)
        .values({
          classId: input.classId,
          packageId: input.packageId,
          status: computedStatus,
          startsAt,
          endsAt,
          durationMinutes: input.durationMinutes,
          passingScore: input.passingScore,
          shuffleQuestions: input.shuffleQuestions,
          shuffleOptions: input.shuffleOptions,
          showScoreImmediately: input.showScoreImmediately,
        })
        .$returningId();

      const [created] = await ctx.db
        .select()
        .from(classAssignments)
        .where(eq(classAssignments.id, insertedAssignment.id))
        .limit(1);

      if (computedStatus === "berlangsung") {
        await ctx.db
          .update(classes)
          .set({ status: "aktif", updatedAt: new Date() })
          .where(eq(classes.id, input.classId));
      }

      return created;
    }),
});
