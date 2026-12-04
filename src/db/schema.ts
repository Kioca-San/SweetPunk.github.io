import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Локации: где качаемся. Инвентарь локации — это набор "тегов оборудования".
 * Упражнение доступно, если локация содержит хотя бы один тег из exercises.equipment (any-of)
 * и все теги из exercises.requires (all-of).
 */
export const locations = pgTable("locations", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  emoji: text("emoji").notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  equipment: text("equipment").array().notNull().default(sql`'{}'::text[]`),
  safetyNote: text("safety_note"),
  sortOrder: integer("sort_order").notNull().default(0),
});

/**
 * Каталог упражнений.
 * kind: weighted | bodyweight | cardio | mobility
 * pattern: legs | push | pull | core | cardio | mobility
 * phases: warmup | main | finisher | cooldown
 * stress: зоны тела, которые нагружает упражнение (neck, shoulders, knees, ...) — при травме исключаем.
 * level: 1..3, intensity: 1..5 (влияет на тряску экрана).
 */
export const exercises = pgTable(
  "exercises",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    emoji: text("emoji").notNull(),
    kind: text("kind").notNull(),
    pattern: text("pattern").notNull(),
    phases: text("phases").array().notNull().default(sql`'{}'::text[]`),
    muscles: text("muscles").notNull(),
    equipment: text("equipment").array().notNull().default(sql`'{}'::text[]`),
    requires: text("requires").array().notNull().default(sql`'{}'::text[]`),
    stress: text("stress").array().notNull().default(sql`'{}'::text[]`),
    level: integer("level").notNull().default(1),
    metric: text("metric").notNull().default("reps"),
    baseReps: integer("base_reps"),
    baseSeconds: integer("base_seconds"),
    intensity: integer("intensity").notNull().default(2),
    cue: text("cue").notNull().default(""),
  },
  (t) => [index("exercises_pattern_idx").on(t.pattern)],
);

/** Сгенерированная тренировка. Анонимный пользователь идентифицируется client_id из localStorage. */
export const workouts = pgTable(
  "workouts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: text("client_id").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull().default(""),
    locationSlug: text("location_slug")
      .notNull()
      .references(() => locations.slug),
    difficulty: text("difficulty").notNull(),
    durationMin: integer("duration_min").notNull(),
    estimatedMin: integer("estimated_min").notNull().default(0),
    injuries: text("injuries").array().notNull().default(sql`'{}'::text[]`),
    spicy: boolean("spicy").notNull().default(false),
    seed: integer("seed").notNull().default(0),
    warnings: text("warnings").array().notNull().default(sql`'{}'::text[]`),
    status: text("status").notNull().default("active"),
    elapsedSeconds: integer("elapsed_seconds").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [index("workouts_client_idx").on(t.clientId, t.createdAt)],
);

/** Упражнения конкретной тренировки (со снапшотом данных каталога, чтобы история не ломалась). */
export const workoutItems = pgTable(
  "workout_items",
  {
    id: serial("id").primaryKey(),
    workoutId: uuid("workout_id")
      .notNull()
      .references(() => workouts.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    phase: text("phase").notNull(),
    exerciseId: integer("exercise_id").references(() => exercises.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    emoji: text("emoji").notNull(),
    kind: text("kind").notNull(),
    metric: text("metric").notNull(),
    pattern: text("pattern").notNull(),
    muscles: text("muscles").notNull().default(""),
    cue: text("cue").notNull().default(""),
    gear: text("gear"),
    sets: integer("sets").notNull(),
    reps: integer("reps"),
    seconds: integer("seconds"),
    restSeconds: integer("rest_seconds").notNull().default(0),
    loadHint: text("load_hint"),
    modifier: text("modifier"),
    intensity: integer("intensity").notNull().default(2),
    isBoss: boolean("is_boss").notNull().default(false),
    completedSets: integer("completed_sets").notNull().default(0),
  },
  (t) => [index("workout_items_workout_idx").on(t.workoutId, t.position)],
);
