"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatClock, getClientId, requestWorkout } from "@/lib/client";
import { DIFFICULTY_META, type HistoryEntryDTO, type HistoryResponse } from "@/lib/types";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function History() {
  const router = useRouter();
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [repeatingId, setRepeatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/workouts?clientId=${encodeURIComponent(getClientId())}`)
      .then((r) => (r.ok ? (r.json() as Promise<HistoryResponse>) : null))
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  if (!data || data.entries.length === 0) return null;

  const repeat = async (e: HistoryEntryDTO) => {
    setRepeatingId(e.id);
    setError(null);
    try {
      const w = await requestWorkout({
        locationSlug: e.locationSlug,
        difficulty: e.difficulty,
        injuries: e.injuries,
        durationMin: e.durationMin,
        spicy: e.spicy,
      });
      router.push(`/workout/${w.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
      setRepeatingId(null);
    }
  };

  return (
    <section aria-labelledby="history-title" className="mt-14">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 id="history-title" className="font-display text-sm font-black uppercase tracking-[0.3em] text-neon-cyan">
          Лог страданий
        </h2>
        <p className="font-display text-xs uppercase tracking-widest text-zinc-500">
          Закрыто: <b className="text-neon-lime">{data.totals.completed}</b> · Минут боли:{" "}
          <b className="text-neon-pink">{data.totals.minutes}</b>
        </p>
      </div>

      {error && <p className="mb-3 text-sm text-neon-red">⛔ {error}</p>}

      <ul className="space-y-2.5">
        {data.entries.map((e) => {
          const diff = DIFFICULTY_META[e.difficulty];
          const done = e.status === "done";
          const pct = e.totalSets ? Math.round((e.doneSets / e.totalSets) * 100) : 0;
          return (
            <li
              key={e.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-panel/70 p-3.5 backdrop-blur sm:flex-nowrap"
            >
              <span className="text-2xl" aria-hidden>
                {e.locationEmoji}
              </span>
              <Link href={`/workout/${e.id}`} className="min-w-0 flex-1 group">
                <span className="block truncate text-sm font-bold text-white transition group-hover:text-neon-cyan">
                  {e.title}
                </span>
                <span className="block text-xs text-zinc-500">
                  {formatDate(e.createdAt)} · {e.locationName} · {diff.emoji} {diff.label} · {e.durationMin} мин
                </span>
              </Link>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded border px-2 py-1 font-display text-[11px] font-bold uppercase ${
                    done ? "border-neon-lime/50 text-neon-lime" : "border-neon-yellow/40 text-neon-yellow"
                  }`}
                >
                  {done ? `✓ ${formatClock(e.elapsedSeconds)}` : `${pct}%`}
                </span>
                <button
                  type="button"
                  onClick={() => repeat(e)}
                  disabled={repeatingId !== null}
                  className="rounded border border-white/15 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-neon-pink hover:text-neon-pink disabled:opacity-50"
                >
                  {repeatingId === e.id ? "…" : "🔁 Ещё хаос"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
