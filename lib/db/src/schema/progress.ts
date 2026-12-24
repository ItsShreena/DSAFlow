import { date, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

// -----------------------------------------------------------------------
// Per-user, per-problem progress. A row only exists once a user has run
// code against a problem at least once — "not attempted" is simply the
// absence of a row, so it never needs writing or updating.
//
// Shape deliberately mirrors the `ProgressState.problems` map the frontend
// already used for its localStorage-backed prototype (see
// artifacts/dsaflow/src/lib/progress-store.ts), so the same derived-stats
// logic (progress-selectors.ts) works unchanged against either source.
// -----------------------------------------------------------------------
export const problemProgressTable = pgTable(
  "problem_progress",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    problemId: text("problem_id").notNull(),
    status: text("status")
      .$type<"not-attempted" | "attempted" | "solved">()
      .notNull()
      .default("not-attempted"),
    attempts: integer("attempts").notNull().default(0),
    firstAttemptedAt: timestamp("first_attempted_at", { withTimezone: true }),
    solvedAt: timestamp("solved_at", { withTimezone: true }),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.problemId] }),
  ],
);
export const activityDaysTable = pgTable(
  "activity_days",
  {
    userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    problemsAttempted: integer("problems_attempted").notNull().default(0),
    problemsSolved: integer("problems_solved").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

export const insertActivityDaySchema = createInsertSchema(activityDaysTable);
export type InsertActivityDay = z.infer<typeof insertActivityDaySchema>;
export type ActivityDayRow = typeof activityDaysTable.$inferSelect;
// -----------------------------------------------------------------------
// One row per user per completed lesson.
// A lesson is complete only after the user explicitly marks it complete.
// -----------------------------------------------------------------------
export const lessonProgressTable = pgTable(
  "lesson_progress",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    topicId: text("topic_id").notNull(),
    lessonId: text("lesson_id").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.topicId, table.lessonId],
    }),
  ],
);

export const insertLessonProgressSchema = createInsertSchema(lessonProgressTable);
export type InsertLessonProgress = z.infer<typeof insertLessonProgressSchema>;
export type LessonProgressRow = typeof lessonProgressTable.$inferSelect;