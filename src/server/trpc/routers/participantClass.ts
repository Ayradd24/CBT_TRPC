import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { joinClassSchema } from "@/lib/validators";
import {
  computeEffectiveRemainingMinutes,
  resolveEffectiveScheduleStatus,
} from "@/lib/exam-timing";
import {
  classAssignments,
  classes,
  classMembers,
  examAttempts,
  questionPackages,
  questions,
} from "@/server/db/schema";
import { createTRPCRouter, pesertaProcedure } from "../init";

export const participantClassRouter = createTRPCRouter({
  myClasses: pesertaProcedure.query(async ({ ctx }) => {
    const memberships = await ctx.db
      .select()
      .from(classMembers)
      .where(eq(classMembers.userId, ctx.user.id))
      .orderBy(desc(classMembers.joinedAt));

    if (memberships.length === 0) {
      return [];
    }

    const classIds = memberships.map((m) => m.classId);
    const [joinedClasses, allAssignments, allPackages, qCounts, myAttempts] =
      await Promise.all([
        ctx.db.select().from(classes).where(inArray(classes.id, classIds)),
        ctx.db
          .select()
          .from(classAssignments)
          .where(inArray(classAssignments.classId, classIds))
          .orderBy(desc(classAssignments.id)),
        ctx.db.select().from(questionPackages),
        ctx.db
          .select({ packageId: questions.packageId, cnt: count() })
          .from(questions)
          .groupBy(questions.packageId),
        ctx.db
          .select()
          .from(examAttempts)
          .where(eq(examAttempts.userId, ctx.user.id)),
      ]);

    const pkgMap = new Map(allPackages.map((p) => [p.id, p]));
    const qMap = new Map(qCounts.map((q) => [q.packageId, Number(q.cnt)]));
    const attemptByAssign = new Map(
      myAttempts.map((a) => [a.assignmentId, a])
    );

    const assignmentsByClass = new Map<number, typeof allAssignments>();
    for (const a of allAssignments) {
      const list = assignmentsByClass.get(a.classId) ?? [];
      list.push(a);
      assignmentsByClass.set(a.classId, list);
    }

    const nowMs = Date.now();
    return joinedClasses.map((cls) => {
      const clsAssigns = assignmentsByClass.get(cls.id) ?? [];

      const exams = clsAssigns.map((a) => {
        const pkg = pkgMap.get(a.packageId);
        const att = attemptByAssign.get(a.id);
        const effectiveStatus = resolveEffectiveScheduleStatus(
          a.status,
          a.startsAt,
          a.endsAt,
          nowMs
        );
        const remainingMinutes = computeEffectiveRemainingMinutes(
          a.durationMinutes,
          a.endsAt.getTime(),
          att?.status === "in_progress" ? att.expiresAt.getTime() : null,
          nowMs
        );
        return {
          assignmentId: a.id,
          packageId: a.packageId,
          packageTitle: pkg?.title ?? "Paket Soal",
          questionCount: qMap.get(a.packageId) ?? 0,
          durationMinutes: a.durationMinutes,
          passingScore: a.passingScore,
          status: effectiveStatus,
          startsAt: a.startsAt,
          endsAt: a.endsAt,
          remainingMinutes,
          attemptId: att?.id ?? null,
          attemptStatus: att?.status ?? null,
          attemptScore: att?.score ?? null,
          showScoreImmediately: a.showScoreImmediately,
        };
      });

      const activeCount = exams.filter(
        (e) =>
          e.status === "berlangsung" &&
          e.attemptStatus !== "submitted" &&
          e.attemptStatus !== "force_finished"
      ).length;

      return {
        ...cls,
        activeExamCount: activeCount,
        assignedCount: exams.length,
        exams,
      };
    });
  }),

  previewByCode: pesertaProcedure
    .input(joinClassSchema)
    .query(async ({ ctx, input }) => {
      const code = input.code.trim().toUpperCase();
      const [cls] = await ctx.db
        .select()
        .from(classes)
        .where(eq(classes.code, code))
        .limit(1);

      if (!cls) {
        return { found: false as const };
      }

      const [[memberCntRow], [existingMember], clsAssignments, allPkgs, qCounts, myMemberships] =
        await Promise.all([
          ctx.db
            .select({ cnt: count() })
            .from(classMembers)
            .where(eq(classMembers.classId, cls.id)),
          ctx.db
            .select({ id: classMembers.id })
            .from(classMembers)
            .where(
              and(
                eq(classMembers.classId, cls.id),
                eq(classMembers.userId, ctx.user.id)
              )
            )
            .limit(1),
          ctx.db
            .select()
            .from(classAssignments)
            .where(eq(classAssignments.classId, cls.id))
            .orderBy(desc(classAssignments.id)),
          ctx.db.select().from(questionPackages),
          ctx.db
            .select({ packageId: questions.packageId, cnt: count() })
            .from(questions)
            .groupBy(questions.packageId),
          ctx.db
            .select({ classId: classMembers.classId })
            .from(classMembers)
            .where(eq(classMembers.userId, ctx.user.id)),
        ]);

      const pkgMap = new Map(allPkgs.map((p) => [p.id, p]));
      const qMap = new Map(qCounts.map((q) => [q.packageId, Number(q.cnt)]));

      return {
        found: true as const,
        classInfo: {
          ...cls,
          memberCount: Number(memberCntRow?.cnt ?? 0),
          alreadyJoined: Boolean(existingMember),
          myTotalClassesCount: myMemberships.length,
          assignments: clsAssignments.map((a) => ({
            ...a,
            packageTitle: pkgMap.get(a.packageId)?.title ?? "Paket Soal",
            questionCount: qMap.get(a.packageId) ?? 0,
          })),
        },
      };
    }),

  joinByCode: pesertaProcedure
    .input(joinClassSchema)
    .mutation(async ({ ctx, input }) => {
      const code = input.code.trim().toUpperCase();
      const [cls] = await ctx.db
        .select()
        .from(classes)
        .where(eq(classes.code, code))
        .limit(1);

      if (!cls) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: `Kelas dengan kode "${code}" tidak ditemukan.`,
        });
      }

      const [already] = await ctx.db
        .select({ id: classMembers.id })
        .from(classMembers)
        .where(
          and(
            eq(classMembers.classId, cls.id),
            eq(classMembers.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (already) {
        return { classId: cls.id, className: cls.name, alreadyJoined: true };
      }

      const [memberCnt] = await ctx.db
        .select({ cnt: count() })
        .from(classMembers)
        .where(eq(classMembers.classId, cls.id));

      if (Number(memberCnt?.cnt ?? 0) >= cls.maxParticipants) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Kuota peserta untuk kelas ini sudah penuh.",
        });
      }

      await ctx.db
        .insert(classMembers)
        .values({ classId: cls.id, userId: ctx.user.id })
        .onConflictDoNothing();

      return { classId: cls.id, className: cls.name, alreadyJoined: false };
    }),
});
