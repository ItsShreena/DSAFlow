
import { and, eq, sql } from "drizzle-orm";
import {
  db,
  problemProgressTable,
  activityDaysTable,
  lessonProgressTable,
} from "@workspace/db";

export type ProblemStatus = "not-attempted" | "attempted" | "solved";

export type ProblemProgressRecord = {
  problemId: string;
  status: ProblemStatus;
  attempts: number;
  firstAttemptedAt: string | null;
  solvedAt: string | null;
};

export type ActivityDay = {
  date: string;
  problemsAttempted: number;
  problemsSolved: number;
};

export type ProgressState = {
  problems: Record<string, ProblemProgressRecord>;
  activity: Record<string, ActivityDay>;
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function dateOnly(value: Date | string | null): string | null {
  if (!value) return null;
  return value instanceof Date
    ? value.toISOString().slice(0, 10)
    : value.slice(0, 10);
}

export async function getProgressState(
  userId: string,
): Promise<ProgressState> {
  const [problemRows, activityRows] = await Promise.all([
    db
      .select()
      .from(problemProgressTable)
      .where(eq(problemProgressTable.userId, userId)),

    db
      .select()
      .from(activityDaysTable)
      .where(eq(activityDaysTable.userId, userId)),
  ]);

  const problems: Record<string, ProblemProgressRecord> = {};
  for (const row of problemRows) {
    problems[row.problemId] = {
      problemId: row.problemId,
      status: row.status,
      attempts: row.attempts,
      firstAttemptedAt: dateOnly(row.firstAttemptedAt),
      solvedAt: dateOnly(row.solvedAt),
    };
  }

  const activity: Record<string, ActivityDay> = {};
  for (const row of activityRows) {
    activity[row.date] = {
      date: row.date,
      problemsAttempted: row.problemsAttempted,
      problemsSolved: row.problemsSolved,
    };
  }

  return { problems, activity };
}

export async function recordProblemRun(
  userId: string,
  problemId: string,
  passed: boolean,
): Promise<ProgressState> {
  const today = todayKey();
  const now = new Date();

  const [existing] = await db
    .select()
    .from(problemProgressTable)
    .where(
      and(
        eq(problemProgressTable.userId, userId),
        eq(problemProgressTable.problemId, problemId),
      ),
    );

  const nextStatus: ProblemStatus = passed
    ? "solved"
    : existing?.status === "solved"
      ? "solved"
      : "attempted";

  await db
    .insert(problemProgressTable)
    .values({
      userId,
      problemId,
      status: nextStatus,
      attempts: 1,
      firstAttemptedAt: now,
      solvedAt: passed ? now : null,
    })
    .onConflictDoUpdate({
      target: [
        problemProgressTable.userId,
        problemProgressTable.problemId,
      ],
      set: {
        status: nextStatus,
        attempts: sql`${problemProgressTable.attempts} + 1`,
        firstAttemptedAt: sql`COALESCE(${problemProgressTable.firstAttemptedAt}, ${now})`,
        solvedAt: passed
          ? sql`COALESCE(${problemProgressTable.solvedAt}, ${now})`
          : sql`${problemProgressTable.solvedAt}`,
      },
    });

  await db
    .insert(activityDaysTable)
    .values({
      userId,
      date: today,
      problemsAttempted: 1,
      problemsSolved: passed ? 1 : 0,
    })
    .onConflictDoUpdate({
      target: [
        activityDaysTable.userId,
        activityDaysTable.date,
      ],
      set: {
        problemsAttempted: sql`${activityDaysTable.problemsAttempted} + 1`,
        problemsSolved: sql`${activityDaysTable.problemsSolved} + ${passed ? 1 : 0}`,
      },
    });

  return getProgressState(userId);
}

// -----------------------------------------------------------------------
// Lesson progress — tracks explicitly completed lessons per user.
// -----------------------------------------------------------------------

export type CompletedLesson = {
  topicId: string;
  lessonId: string;
  completedAt: string;
};

export async function getCompletedLessons(
  userId: string,
): Promise<CompletedLesson[]> {
  const rows = await db
    .select()
    .from(lessonProgressTable)
    .where(eq(lessonProgressTable.userId, userId));

  return rows.map((row) => ({
    topicId: row.topicId,
    lessonId: row.lessonId,
    completedAt: row.completedAt.toISOString(),
  }));
}

export async function markLessonCompleted(
  userId: string,
  topicId: string,
  lessonId: string,
): Promise<CompletedLesson[]> {
  await db
    .insert(lessonProgressTable)
    .values({ userId, topicId, lessonId })
    .onConflictDoNothing();

  return getCompletedLessons(userId);
}
