import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { SubjectLink, TaskSubtask } from "@/lib/types/academic";

export const semesters = pgTable("semesters", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull(),
  name: text("name").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  isActive: boolean("is_active").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const subjects = pgTable("subjects", {
  id: uuid("id").defaultRandom().primaryKey(),
  semesterId: uuid("semester_id")
    .notNull()
    .references(() => semesters.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  code: text("code").notNull(),
  professor: text("professor").notNull().default(""),
  room: text("room").notNull().default(""),
  totalClasses: integer("total_classes").notNull().default(80),
  color: text("color").notNull().default("#6366f1"),
  formulaType: text("formula_type").notNull().default("weighted"),
  hasP3: boolean("has_p3").notNull().default(true),
  passingGrade: doublePrecision("passing_grade").notNull().default(6.0),
  notes: text("notes").notNull().default(""),
  links: jsonb("links").$type<SubjectLink[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const classSchedules = pgTable("class_schedules", {
  id: uuid("id").defaultRandom().primaryKey(),
  subjectId: uuid("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week").notNull(), // 1 = Seg ... 6 = Sáb
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  room: text("room"),
});

export const gradeComponents = pgTable("grade_components", {
  id: uuid("id").defaultRandom().primaryKey(),
  subjectId: uuid("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role").notNull().default("work"), // p1 | p2 | p3 | work
  weight: doublePrecision("weight").notNull().default(0),
  score: doublePrecision("score"),
  maxScore: doublePrecision("max_score").notNull().default(10),
  orderIndex: integer("order_index").notNull().default(0),
});

export const absences = pgTable("absences", {
  id: uuid("id").defaultRandom().primaryKey(),
  subjectId: uuid("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  classesMissed: integer("classes_missed").notNull().default(2),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  subjectId: uuid("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  semesterId: uuid("semester_id")
    .notNull()
    .references(() => semesters.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  type: text("type").notNull().default("trabalho"),
  status: text("status").notNull().default("todo"),
  dueDate: text("due_date").notNull(),
  weight: doublePrecision("weight").notNull().default(0),
  priority: text("priority").notNull().default("medium"),
  description: text("description").notNull().default(""),
  subtasks: jsonb("subtasks").$type<TaskSubtask[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
