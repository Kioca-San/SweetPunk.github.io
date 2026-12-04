import { ServiceError, createWorkout, listHistory } from "@/lib/workout-service";
import { isClientId, parseCreateInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Сгенерировать новую тренировку. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Некорректный JSON" }, { status: 400 });
  }

  const parsed = parseCreateInput(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  try {
    const workout = await createWorkout(parsed.value);
    return Response.json(workout, { status: 201 });
  } catch (err) {
    if (err instanceof ServiceError) return Response.json({ error: err.message }, { status: err.status });
    console.error("createWorkout failed", err);
    return Response.json({ error: "Генератор споткнулся. Попробуй ещё раз." }, { status: 500 });
  }
}

/** История тренировок клиента + суммарная статистика. */
export async function GET(req: Request) {
  const clientId = new URL(req.url).searchParams.get("clientId") ?? "";
  if (!isClientId(clientId)) return Response.json({ error: "Некорректный clientId" }, { status: 400 });

  try {
    return Response.json(await listHistory(clientId));
  } catch (err) {
    console.error("listHistory failed", err);
    return Response.json({ error: "Не удалось загрузить историю" }, { status: 500 });
  }
}
