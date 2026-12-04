import type { Metadata } from "next";
import { notFound } from "next/navigation";
import WorkoutPlayer from "@/components/WorkoutPlayer";
import { isUuid } from "@/lib/validation";
import { getWorkout } from "@/lib/workout-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Тренировка — SWEATPUNK" };

export default async function WorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const workout = await getWorkout(id);
  if (!workout) notFound();

  return <WorkoutPlayer initial={workout} />;
}
