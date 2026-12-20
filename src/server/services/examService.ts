import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { AppDb } from "@/server/db";
import {
  attemptAnswers,
  classAssignments,
  classes,
  examAttempts,
  questionPackages,
  questions,
  users,
} from "@/server/db/schema";
import { cacheDelete, cacheGetJson, cacheSetJson } from "@/server/redis";

export type CachedQuestion = typeof questions.$inferSelect;

export async function getPackageQuestionsCached(
  db: AppDb,
  packageId: number
): Promise<CachedQuestion[]> {
  const cacheKey = `pkg:questions:${packageId}`;
  const cached = await cacheGetJson<CachedQuestion[]>(cacheKey);
  if (cached && cached.length > 0) {
    return cached;
  }

  const rows = await db
    .select()
    .from(questions)
    .where(eq(questions.packageId, packageId))
    .orderBy(asc(questions.orderNo), asc(questions.id));

  await cacheSetJson(cacheKey, rows, 300);
  return rows;
}

export async function invalidatePackageQuestionsCache(
  packageId: number
): Promise<void> {
  await cacheDelete(`pkg:questions:${packageId}`);
}

export function normalizeAnswerText(value: string): string {
  return value.trim().toLowerCase();
}

export async function finalizeExamAttempt(
  db: AppDb,
  attemptId: number,
  targetStatus: "submitted" | "force_finished" = "submitted",
  extraAnswers?: { questionId: number; selectedKey: string }[]
) {
  return db.transaction(async (tx) => {
    const [attempt] = await tx
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId))
      .limit(1);

    if (!attempt) {
      throw new Error("Sesi ujian tidak ditemukan.");
    }

    if (attempt.status !== "in_progress") {
      return attempt;
    }

    const [assignment] = await tx
      .select()
      .from(classAssignments)
      .where(eq(classAssignments.id, attempt.assignmentId))
      .limit(1);

    if (!assignment) {
      throw new Error("Penugasan ujian tidak ditemukan.");
    }

    if (extraAnswers && extraAnswers.length > 0) {
      const now = new Date();
      for (const ans of extraAnswers) {
        await tx
          .insert(attemptAnswers)
          .values({
            attemptId,
            questionId: ans.questionId,
            selectedKey: ans.selectedKey,
            updatedAt: now,
          })
          .onDuplicateKeyUpdate({
            set: {
              selectedKey: ans.selectedKey,
              updatedAt: now,
            },
          });
      }
    }

    const pkgQuestions = await tx
      .select()
      .from(questions)
      .where(eq(questions.packageId, assignment.packageId))
      .orderBy(asc(questions.orderNo), asc(questions.id));

    const savedAnswers = await tx
      .select()
      .from(attemptAnswers)
      .where(eq(attemptAnswers.attemptId, attemptId));

    const answerMap = new Map<number, (typeof savedAnswers)[number]>();
    for (const ans of savedAnswers) {
      answerMap.set(ans.questionId, ans);
    }

    let totalPointsX10 = 0;
    let earnedPointsX10 = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    let answeredCount = 0;

    const correctAnswerIds: number[] = [];
    const wrongAnswerIds: number[] = [];

    for (const q of pkgQuestions) {
      totalPointsX10 += q.pointsX10;
      const ans = answerMap.get(q.id);
      const selected = ans?.selectedKey?.trim() ?? "";

      if (!selected) {
        unansweredCount += 1;
        continue;
      }

      answeredCount += 1;
      const isCorrect =
        q.type === "short_answer"
          ? normalizeAnswerText(selected) === normalizeAnswerText(q.correctKey)
          : selected.toUpperCase() === q.correctKey.toUpperCase();

      if (isCorrect) {
        correctCount += 1;
        earnedPointsX10 += q.pointsX10;
        if (ans) correctAnswerIds.push(ans.id);
      } else {
        wrongCount += 1;
        if (ans) wrongAnswerIds.push(ans.id);
      }
    }

    if (correctAnswerIds.length > 0) {
      await tx
        .update(attemptAnswers)
        .set({ isCorrect: true })
        .where(
          and(
            eq(attemptAnswers.attemptId, attemptId),
            inArray(attemptAnswers.id, correctAnswerIds)
          )
        );
    }

    if (wrongAnswerIds.length > 0) {
      await tx
        .update(attemptAnswers)
        .set({ isCorrect: false })
        .where(
          and(
            eq(attemptAnswers.attemptId, attemptId),
            inArray(attemptAnswers.id, wrongAnswerIds)
          )
        );
    }

    const score =
      totalPointsX10 > 0
        ? Math.round((earnedPointsX10 / totalPointsX10) * 100)
        : 0;

    await tx
      .update(examAttempts)
      .set({
        status: targetStatus,
        submittedAt: new Date(),
        score,
        correctCount,
        wrongCount,
        unansweredCount,
        answeredCount,
      })
      .where(eq(examAttempts.id, attemptId));

    const [updated] = await tx
      .select()
      .from(examAttempts)
      .where(eq(examAttempts.id, attemptId))
      .limit(1);

    return updated;
  });
}

export async function recomputeAnsweredCount(
  db: AppDb,
  attemptId: number
): Promise<number> {
  const [res] = await db
    .select({
      cnt: sql<number>`count(*)`,
    })
    .from(attemptAnswers)
    .where(
      and(
        eq(attemptAnswers.attemptId, attemptId),
        sql`length(trim(${attemptAnswers.selectedKey})) > 0`
      )
    );
  const cnt = Number(res?.cnt ?? 0);
  await db
    .update(examAttempts)
    .set({ answeredCount: cnt })
    .where(eq(examAttempts.id, attemptId));
  return cnt;
}

export async function getGradedAttemptDetail(db: AppDb, attemptId: number) {
  const [attempt] = await db
    .select()
    .from(examAttempts)
    .where(eq(examAttempts.id, attemptId))
    .limit(1);

  if (!attempt) {
    throw new Error("Detail hasil ujian tidak ditemukan.");
  }

  const [assignment] = await db
    .select()
    .from(classAssignments)
    .where(eq(classAssignments.id, attempt.assignmentId))
    .limit(1);

  if (!assignment) {
    throw new Error("Penugasan ujian tidak ditemukan.");
  }

  const [[cls], [pkg], [participant], pkgQuestions, savedAnswers] =
    await Promise.all([
      db
        .select()
        .from(classes)
        .where(eq(classes.id, assignment.classId))
        .limit(1),
      db
        .select()
        .from(questionPackages)
        .where(eq(questionPackages.id, assignment.packageId))
        .limit(1),
      db
        .select({
          id: users.id,
          name: users.name,
          username: users.username,
          institution: users.institution,
        })
        .from(users)
        .where(eq(users.id, attempt.userId))
        .limit(1),
      db
        .select()
        .from(questions)
        .where(eq(questions.packageId, assignment.packageId))
        .orderBy(asc(questions.orderNo), asc(questions.id)),
      db
        .select()
        .from(attemptAnswers)
        .where(eq(attemptAnswers.attemptId, attempt.id)),
    ]);

  const answerMap = new Map(savedAnswers.map((a) => [a.questionId, a]));
  const questionById = new Map(pkgQuestions.map((q) => [q.id, q]));
  const orderedQuestions =
    attempt.questionOrderJson.length > 0
      ? attempt.questionOrderJson
          .map((id) => questionById.get(id))
          .filter((q): q is NonNullable<typeof q> => Boolean(q))
      : pkgQuestions;

  const items = orderedQuestions.map((q, index) => {
    const ans = answerMap.get(q.id);
    const selectedKey = ans?.selectedKey ?? "";
    const selectedOption = q.optionsJson.find((o) => o.key === selectedKey);
    const correctOption = q.optionsJson.find((o) => o.key === q.correctKey);

    return {
      questionId: q.id,
      number: index + 1,
      type: q.type,
      prompt: q.prompt,
      pointsX10: q.pointsX10,
      options: q.optionsJson,
      selectedKey,
      selectedLabel: selectedOption
        ? `${selectedOption.key}. ${selectedOption.label}`
        : selectedKey || "-",
      correctKey: q.correctKey,
      correctLabel: correctOption
        ? `${correctOption.key}. ${correctOption.label}`
        : q.correctKey,
      isCorrect: Boolean(ans?.isCorrect),
      isUnanswered: !selectedKey.trim(),
      explanation: q.explanation,
    };
  });

  const durationUsedMinutes =
    attempt.submittedAt && attempt.startedAt
      ? Math.max(
          1,
          Math.round(
            (attempt.submittedAt.getTime() - attempt.startedAt.getTime()) /
              60_000
          )
        )
      : assignment.durationMinutes;

  return {
    attempt,
    assignment,
    classInfo: cls,
    packageInfo: pkg,
    participant,
    durationUsedMinutes,
    totalQuestions: items.length,
    passed: (attempt.score ?? 0) >= assignment.passingScore,
    items,
  };
}
