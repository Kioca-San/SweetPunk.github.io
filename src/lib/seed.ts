import { sql } from "drizzle-orm";
import { db } from "@/db";
import { bootstrapSchema } from "@/db/bootstrap";
import { exercises, locations } from "@/db/schema";
import { EXERCISE_SEED, LOCATION_SEED } from "./catalog";

const globalForSeed = globalThis as typeof globalThis & {
  __sweatpunkSeed?: Promise<void>;
};

/**
 * Идемпотентный бутстрап: создаёт схему (если её нет) и делает upsert каталога по slug.
 * Выполняется один раз за процесс — при первом обращении к API/странице.
 */
export function ensureSeeded(): Promise<void> {
  if (!globalForSeed.__sweatpunkSeed) {
    globalForSeed.__sweatpunkSeed = runSeed().catch((err) => {
      globalForSeed.__sweatpunkSeed = undefined;
      throw err;
    });
  }
  return globalForSeed.__sweatpunkSeed;
}

async function runSeed(): Promise<void> {
  // Схема создаётся сама, если её ещё нет (пустая БД / свежая песочница).
  await bootstrapSchema();

  await db
    .insert(locations)
    .values(LOCATION_SEED)
    .onConflictDoUpdate({
      target: locations.slug,
      set: {
        name: sql`excluded.name`,
        emoji: sql`excluded.emoji`,
        tagline: sql`excluded.tagline`,
        description: sql`excluded.description`,
        equipment: sql`excluded.equipment`,
        safetyNote: sql`excluded.safety_note`,
        sortOrder: sql`excluded.sort_order`,
      },
    });

  await db
    .insert(exercises)
    .values(EXERCISE_SEED)
    .onConflictDoUpdate({
      target: exercises.slug,
      set: {
        name: sql`excluded.name`,
        emoji: sql`excluded.emoji`,
        kind: sql`excluded.kind`,
        pattern: sql`excluded.pattern`,
        phases: sql`excluded.phases`,
        muscles: sql`excluded.muscles`,
        equipment: sql`excluded.equipment`,
        requires: sql`excluded.requires`,
        stress: sql`excluded.stress`,
        level: sql`excluded.level`,
        metric: sql`excluded.metric`,
        baseReps: sql`excluded.base_reps`,
        baseSeconds: sql`excluded.base_seconds`,
        intensity: sql`excluded.intensity`,
        cue: sql`excluded.cue`,
      },
    });
}
