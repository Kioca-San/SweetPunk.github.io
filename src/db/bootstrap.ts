import { pool } from "./index";

/**
 * Идемпотентное создание схемы (зеркало src/db/schema.ts).
 * Нужно, чтобы приложение само поднималось на пустой БД без ручного `drizzle-kit push`.
 * Если меняешь schema.ts — обнови и этот DDL (получить актуальный: `npx drizzle-kit export`).
 */
const DDL = `
CREATE TABLE IF NOT EXISTS "locations" (
  "slug" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "emoji" text NOT NULL,
  "tagline" text NOT NULL,
  "description" text NOT NULL,
  "equipment" text[] DEFAULT '{}'::text[] NOT NULL,
  "safety_note" text,
  "sort_order" integer DEFAULT 0 NOT NULL
);

CREATE TABLE IF NOT EXISTS "exercises" (
  "id" serial PRIMARY KEY NOT NULL,
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "emoji" text NOT NULL,
  "kind" text NOT NULL,
  "pattern" text NOT NULL,
  "phases" text[] DEFAULT '{}'::text[] NOT NULL,
  "muscles" text NOT NULL,
  "equipment" text[] DEFAULT '{}'::text[] NOT NULL,
  "requires" text[] DEFAULT '{}'::text[] NOT NULL,
  "stress" text[] DEFAULT '{}'::text[] NOT NULL,
  "level" integer DEFAULT 1 NOT NULL,
  "metric" text DEFAULT 'reps' NOT NULL,
  "base_reps" integer,
  "base_seconds" integer,
  "intensity" integer DEFAULT 2 NOT NULL,
  "cue" text DEFAULT '' NOT NULL,
  CONSTRAINT "exercises_slug_unique" UNIQUE("slug")
);

CREATE TABLE IF NOT EXISTS "workouts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "client_id" text NOT NULL,
  "title" text NOT NULL,
  "subtitle" text DEFAULT '' NOT NULL,
  "location_slug" text NOT NULL,
  "difficulty" text NOT NULL,
  "duration_min" integer NOT NULL,
  "estimated_min" integer DEFAULT 0 NOT NULL,
  "injuries" text[] DEFAULT '{}'::text[] NOT NULL,
  "spicy" boolean DEFAULT false NOT NULL,
  "seed" integer DEFAULT 0 NOT NULL,
  "warnings" text[] DEFAULT '{}'::text[] NOT NULL,
  "status" text DEFAULT 'active' NOT NULL,
  "elapsed_seconds" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "completed_at" timestamp with time zone
);

CREATE TABLE IF NOT EXISTS "workout_items" (
  "id" serial PRIMARY KEY NOT NULL,
  "workout_id" uuid NOT NULL,
  "position" integer NOT NULL,
  "phase" text NOT NULL,
  "exercise_id" integer,
  "name" text NOT NULL,
  "emoji" text NOT NULL,
  "kind" text NOT NULL,
  "metric" text NOT NULL,
  "pattern" text NOT NULL,
  "muscles" text DEFAULT '' NOT NULL,
  "cue" text DEFAULT '' NOT NULL,
  "gear" text,
  "sets" integer NOT NULL,
  "reps" integer,
  "seconds" integer,
  "rest_seconds" integer DEFAULT 0 NOT NULL,
  "load_hint" text,
  "modifier" text,
  "intensity" integer DEFAULT 2 NOT NULL,
  "is_boss" boolean DEFAULT false NOT NULL,
  "completed_sets" integer DEFAULT 0 NOT NULL
);

DO $$ BEGIN
  ALTER TABLE "workouts" ADD CONSTRAINT "workouts_location_slug_locations_slug_fk"
    FOREIGN KEY ("location_slug") REFERENCES "public"."locations"("slug") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "workout_items" ADD CONSTRAINT "workout_items_workout_id_workouts_id_fk"
    FOREIGN KEY ("workout_id") REFERENCES "public"."workouts"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "workout_items" ADD CONSTRAINT "workout_items_exercise_id_exercises_id_fk"
    FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS "exercises_pattern_idx" ON "exercises" USING btree ("pattern");
CREATE INDEX IF NOT EXISTS "workout_items_workout_idx" ON "workout_items" USING btree ("workout_id","position");
CREATE INDEX IF NOT EXISTS "workouts_client_idx" ON "workouts" USING btree ("client_id","created_at");
`;

/** Создаёт недостающие таблицы под advisory-локом, чтобы параллельные процессы не конфликтовали. */
export async function bootstrapSchema(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(727274)");
    await client.query(DDL);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
