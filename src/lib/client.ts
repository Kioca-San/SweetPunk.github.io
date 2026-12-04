import type { CreateWorkoutInput, WorkoutDTO } from "./types";

const CID_KEY = "sweatpunk:cid";

/** Анонимный идентификатор устройства (хранится в localStorage). */
export function getClientId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(CID_KEY);
  if (!id || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
    id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(CID_KEY, id);
  }
  return id;
}

export async function requestWorkout(params: Omit<CreateWorkoutInput, "clientId">): Promise<WorkoutDTO> {
  const res = await fetch("/api/workouts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...params, clientId: getClientId() }),
  });
  const data = (await res.json().catch(() => null)) as (WorkoutDTO & { error?: string }) | null;
  if (!res.ok || !data) throw new Error(data?.error ?? "Не удалось сгенерировать тренировку");
  return data;
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}
