import {
  DIFFICULTIES,
  INJURY_SLUGS,
  LOCATION_SLUGS,
  type CreateWorkoutInput,
  type Difficulty,
} from "./types";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLIENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

export const isUuid = (v: string): boolean => UUID_RE.test(v);
export const isClientId = (v: string): boolean => CLIENT_ID_RE.test(v);

export function parseCreateInput(body: unknown): Result<CreateWorkoutInput> {
  if (!body || typeof body !== "object") return { ok: false, error: "Пустой запрос" };
  const b = body as Record<string, unknown>;

  if (typeof b.clientId !== "string" || !isClientId(b.clientId)) {
    return { ok: false, error: "Некорректный clientId" };
  }
  if (typeof b.locationSlug !== "string" || !(LOCATION_SLUGS as readonly string[]).includes(b.locationSlug)) {
    return { ok: false, error: "Выбери локацию" };
  }
  if (typeof b.difficulty !== "string" || !(DIFFICULTIES as readonly string[]).includes(b.difficulty)) {
    return { ok: false, error: "Выбери уровень боли" };
  }
  const duration = Number(b.durationMin);
  if (!Number.isInteger(duration) || duration < 10 || duration > 120) {
    return { ok: false, error: "Время должно быть от 10 до 120 минут" };
  }
  const injuriesRaw = Array.isArray(b.injuries) ? b.injuries : [];
  const injuries = Array.from(
    new Set(injuriesRaw.filter((i): i is string => typeof i === "string" && INJURY_SLUGS.includes(i))),
  );

  return {
    ok: true,
    value: {
      clientId: b.clientId,
      locationSlug: b.locationSlug,
      difficulty: b.difficulty as Difficulty,
      injuries,
      durationMin: duration,
      spicy: b.spicy === true,
    },
  };
}

export type PatchInput =
  | { type: "progress"; itemId: number; completedSets: number }
  | { type: "finish"; elapsedSeconds: number };

export function parsePatchInput(body: unknown): Result<PatchInput> {
  if (!body || typeof body !== "object") return { ok: false, error: "Пустой запрос" };
  const b = body as Record<string, unknown>;

  if (b.finish === true) {
    const secs = Number(b.elapsedSeconds);
    if (!Number.isFinite(secs) || secs < 0) return { ok: false, error: "Некорректное время" };
    return { ok: true, value: { type: "finish", elapsedSeconds: Math.min(Math.round(secs), 86400) } };
  }

  const itemId = Number(b.itemId);
  const completed = Number(b.completedSets);
  if (!Number.isInteger(itemId) || !Number.isInteger(completed) || completed < 0) {
    return { ok: false, error: "Некорректные данные прогресса" };
  }
  return { ok: true, value: { type: "progress", itemId, completedSets: completed } };
}
