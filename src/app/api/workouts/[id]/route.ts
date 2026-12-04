import { ServiceError, finishWorkout, getWorkout, updateProgress } from "@/lib/workout-service";
import { isUuid, parsePatchInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isUuid(id)) return Response.json({ error: "Не найдено" }, { status: 404 });

  const workout = await getWorkout(id);
  if (!workout) return Response.json({ error: "Не найдено" }, { status: 404 });
  return Response.json(workout);
}

/** Сохранение прогресса по подходам или завершение тренировки. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isUuid(id)) return Response.json({ error: "Не найдено" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Некорректный JSON" }, { status: 400 });
  }
  const parsed = parsePatchInput(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  try {
    if (parsed.value.type === "finish") {
      await finishWorkout(id, parsed.value.elapsedSeconds);
    } else {
      await updateProgress(id, parsed.value.itemId, parsed.value.completedSets);
    }
    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof ServiceError) return Response.json({ error: err.message }, { status: err.status });
    console.error("patch workout failed", err);
    return Response.json({ error: "Не удалось сохранить" }, { status: 500 });
  }
}
