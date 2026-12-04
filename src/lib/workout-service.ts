import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { exercises, locations, workoutItems, workouts } from "@/db/schema";
import { bossModifier, generateWorkout, swapExercise, type CatalogExercise } from "./generator";
import { ensureSeeded } from "./seed";
import type {
  CreateWorkoutInput,
  Difficulty,
  HistoryEntryDTO,
  HistoryResponse,
  Kind,
  LocationDTO,
  Metric,
  Pattern,
  Phase,
  WorkoutDTO,
  WorkoutItemDTO,
} from "./types";

export class ServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

type WorkoutRow = typeof workouts.$inferSelect;
type ItemRow = typeof workoutItems.$inferSelect;
type LocationRow = typeof locations.$inferSelect;
type ExerciseRow = typeof exercises.$inferSelect;

/* ───────────────────────── МАППЕРЫ ───────────────────────── */

function toCatalog(r: ExerciseRow): CatalogExercise {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    emoji: r.emoji,
    kind: r.kind as Kind,
    pattern: r.pattern as Pattern,
    phases: r.phases as Phase[],
    muscles: r.muscles,
    equipment: r.equipment,
    requires: r.requires,
    stress: r.stress,
    level: r.level,
    metric: r.metric as Metric,
    baseReps: r.baseReps,
    baseSeconds: r.baseSeconds,
    intensity: r.intensity,
    cue: r.cue,
  };
}

function toLocationDTO(r: LocationRow): LocationDTO {
  return {
    slug: r.slug,
    name: r.name,
    emoji: r.emoji,
    tagline: r.tagline,
    description: r.description,
    equipment: r.equipment,
    safetyNote: r.safetyNote,
  };
}

function toItemDTO(r: ItemRow): WorkoutItemDTO {
  return {
    id: r.id,
    position: r.position,
    phase: r.phase as Phase,
    exerciseId: r.exerciseId,
    name: r.name,
    emoji: r.emoji,
    kind: r.kind as Kind,
    metric: r.metric as Metric,
    pattern: r.pattern as Pattern,
    muscles: r.muscles,
    cue: r.cue,
    gear: r.gear,
    sets: r.sets,
    reps: r.reps,
    seconds: r.seconds,
    restSeconds: r.restSeconds,
    loadHint: r.loadHint,
    modifier: r.modifier,
    intensity: r.intensity,
    isBoss: r.isBoss,
    completedSets: r.completedSets,
  };
}

function toWorkoutDTO(w: WorkoutRow, items: ItemRow[], loc: LocationRow | undefined): WorkoutDTO {
  return {
    id: w.id,
    title: w.title,
    subtitle: w.subtitle,
    locationSlug: w.locationSlug,
    locationName: loc?.name ?? w.locationSlug,
    locationEmoji: loc?.emoji ?? "📍",
    difficulty: w.difficulty as Difficulty,
    durationMin: w.durationMin,
    estimatedMin: w.estimatedMin,
    injuries: w.injuries,
    spicy: w.spicy,
    seed: w.seed,
    warnings: w.warnings,
    status: w.status === "done" ? "done" : "active",
    elapsedSeconds: w.elapsedSeconds,
    createdAt: w.createdAt.toISOString(),
    completedAt: w.completedAt ? w.completedAt.toISOString() : null,
    items: [...items].sort((a, b) => a.position - b.position).map(toItemDTO),
  };
}

/* ───────────────────────── ЗАПРОСЫ ───────────────────────── */

export async function getLocations(): Promise<LocationDTO[]> {
  await ensureSeeded();
  const rows = await db.select().from(locations).orderBy(locations.sortOrder);
  return rows.map(toLocationDTO);
}

export async function createWorkout(input: CreateWorkoutInput): Promise<WorkoutDTO> {
  await ensureSeeded();

  const [loc] = await db.select().from(locations).where(eq(locations.slug, input.locationSlug)).limit(1);
  if (!loc) throw new ServiceError("Неизвестная локация", 400);

  const catalogRows = await db.select().from(exercises);
  const seed = Math.floor(Math.random() * 2_000_000_000);
  const spicy = input.spicy || input.difficulty === "sonya";

  const generated = generateWorkout(catalogRows.map(toCatalog), {
    locationSlug: loc.slug,
    locationEquipment: loc.equipment,
    difficulty: input.difficulty,
    injuries: input.injuries,
    durationMin: input.durationMin,
    spicy,
    seed,
  });

  if (generated.items.length === 0) {
    throw new ServiceError("Не удалось собрать тренировку под эти условия", 422);
  }

  const { w, rows } = await db.transaction(async (tx) => {
    const [workout] = await tx
      .insert(workouts)
      .values({
        clientId: input.clientId,
        title: generated.title,
        subtitle: generated.subtitle,
        locationSlug: loc.slug,
        difficulty: input.difficulty,
        durationMin: input.durationMin,
        estimatedMin: generated.estimatedMin,
        injuries: input.injuries,
        spicy,
        seed,
        warnings: generated.warnings,
      })
      .returning();

    const itemRows = await tx
      .insert(workoutItems)
      .values(generated.items.map((it) => ({ ...it, workoutId: workout.id })))
      .returning();

    return { w: workout, rows: itemRows };
  });

  return toWorkoutDTO(w, rows, loc);
}

export async function getWorkout(id: string): Promise<WorkoutDTO | null> {
  await ensureSeeded();
  const [w] = await db.select().from(workouts).where(eq(workouts.id, id)).limit(1);
  if (!w) return null;
  const [items, [loc]] = await Promise.all([
    db.select().from(workoutItems).where(eq(workoutItems.workoutId, id)),
    db.select().from(locations).where(eq(locations.slug, w.locationSlug)).limit(1),
  ]);
  return toWorkoutDTO(w, items, loc);
}

export async function listHistory(clientId: string): Promise<HistoryResponse> {
  await ensureSeeded();
  const rows = await db
    .select({ workout: workouts, location: locations })
    .from(workouts)
    .leftJoin(locations, eq(locations.slug, workouts.locationSlug))
    .where(eq(workouts.clientId, clientId))
    .orderBy(desc(workouts.createdAt))
    .limit(8);

  const ids = rows.map((r) => r.workout.id);
  const sums = ids.length
    ? await db
        .select({
          workoutId: workoutItems.workoutId,
          totalSets: sql<number>`coalesce(sum(${workoutItems.sets}), 0)::int`,
          doneSets: sql<number>`coalesce(sum(${workoutItems.completedSets}), 0)::int`,
        })
        .from(workoutItems)
        .where(inArray(workoutItems.workoutId, ids))
        .groupBy(workoutItems.workoutId)
    : [];
  const sumMap = new Map(sums.map((s) => [s.workoutId, s]));

  const [totals] = await db
    .select({
      completed: sql<number>`count(*) filter (where ${workouts.status} = 'done')::int`,
      seconds: sql<number>`coalesce(sum(${workouts.elapsedSeconds}) filter (where ${workouts.status} = 'done'), 0)::int`,
    })
    .from(workouts)
    .where(eq(workouts.clientId, clientId));

  const entries: HistoryEntryDTO[] = rows.map(({ workout: w, location: l }) => ({
    id: w.id,
    title: w.title,
    locationSlug: w.locationSlug,
    locationName: l?.name ?? w.locationSlug,
    locationEmoji: l?.emoji ?? "📍",
    difficulty: w.difficulty as Difficulty,
    durationMin: w.durationMin,
    injuries: w.injuries,
    spicy: w.spicy,
    status: w.status === "done" ? "done" : "active",
    elapsedSeconds: w.elapsedSeconds,
    totalSets: sumMap.get(w.id)?.totalSets ?? 0,
    doneSets: sumMap.get(w.id)?.doneSets ?? 0,
    createdAt: w.createdAt.toISOString(),
    completedAt: w.completedAt ? w.completedAt.toISOString() : null,
  }));

  return {
    entries,
    totals: { completed: totals?.completed ?? 0, minutes: Math.round((totals?.seconds ?? 0) / 60) },
  };
}

export async function updateProgress(workoutId: string, itemId: number, completedSets: number): Promise<void> {
  await ensureSeeded();
  const [item] = await db
    .select()
    .from(workoutItems)
    .where(and(eq(workoutItems.id, itemId), eq(workoutItems.workoutId, workoutId)))
    .limit(1);
  if (!item) throw new ServiceError("Упражнение не найдено", 404);

  const value = Math.max(0, Math.min(item.sets, completedSets));
  await db.update(workoutItems).set({ completedSets: value }).where(eq(workoutItems.id, itemId));
}

export async function finishWorkout(workoutId: string, elapsedSeconds: number): Promise<void> {
  await ensureSeeded();
  const updated = await db
    .update(workouts)
    .set({ status: "done", completedAt: new Date(), elapsedSeconds })
    .where(eq(workouts.id, workoutId))
    .returning({ id: workouts.id });
  if (updated.length === 0) throw new ServiceError("Тренировка не найдена", 404);
}

/** Заменяет ещё не начатое упражнение на альтернативу того же паттерна. */
export async function swapItem(workoutId: string, itemId: number): Promise<WorkoutItemDTO> {
  await ensureSeeded();
  const [w] = await db.select().from(workouts).where(eq(workouts.id, workoutId)).limit(1);
  if (!w) throw new ServiceError("Тренировка не найдена", 404);

  const items = await db.select().from(workoutItems).where(eq(workoutItems.workoutId, workoutId));
  const item = items.find((i) => i.id === itemId);
  if (!item) throw new ServiceError("Упражнение не найдено", 404);
  if (item.completedSets > 0) throw new ServiceError("Нельзя заменить упражнение, которое уже начато", 409);

  const [loc] = await db.select().from(locations).where(eq(locations.slug, w.locationSlug)).limit(1);
  if (!loc) throw new ServiceError("Локация не найдена", 404);

  const catalogRows = await db.select().from(exercises);
  const draft = swapExercise(catalogRows.map(toCatalog), {
    locationEquipment: loc.equipment,
    injuries: w.injuries,
    difficulty: w.difficulty as Difficulty,
    spicy: w.spicy,
    seed: Math.floor(Math.random() * 2_000_000_000),
    current: {
      phase: item.phase as Phase,
      pattern: item.pattern as Pattern,
      kind: item.kind as Kind,
      sets: item.sets,
      restSeconds: item.restSeconds,
    },
    usedExerciseIds: items.map((i) => i.exerciseId).filter((v): v is number => v !== null),
  });
  if (!draft) throw new ServiceError("Подходящей замены не нашлось", 422);

  // Босс-статус остаётся за слотом.
  const modifier = item.isBoss ? bossModifier(draft.metric) : draft.modifier;
  const [row] = await db
    .update(workoutItems)
    .set({ ...draft, isBoss: item.isBoss, modifier, completedSets: 0 })
    .where(eq(workoutItems.id, itemId))
    .returning();

  return toItemDTO(row);
}
