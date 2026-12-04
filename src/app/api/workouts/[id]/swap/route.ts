import { ServiceError, swapItem } from "@/lib/workout-service";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Заменить упражнение на другое того же паттерна (с учётом инвентаря и травм). */
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isUuid(id)) return Response.json({ error: "Не найдено" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Некорректный JSON" }, { status: 400 });
  }
  const itemId = Number((body as { itemId?: unknown } | null)?.itemId);
  if (!Number.isInteger(itemId)) return Response.json({ error: "Нужен itemId" }, { status: 400 });

  try {
    const item = await swapItem(id, itemId);
    return Response.json(item);
  } catch (err) {
    if (err instanceof ServiceError) return Response.json({ error: err.message }, { status: err.status });
    console.error("swap failed", err);
    return Response.json({ error: "Не удалось заменить упражнение" }, { status: 500 });
  }
}
