"use client";

import { KIND_META, type WorkoutItemDTO } from "@/lib/types";

interface Props {
  item: WorkoutItemDTO;
  index: number;
  current: boolean;
  workRunning: boolean;
  swapping: boolean;
  locked: boolean;
  onFocus: () => void;
  onComplete: (el: HTMLElement) => void;
  onUndo: () => void;
  onStartWork: () => void;
  onSwap: () => void;
}

export default function ExerciseCard({
  item,
  index,
  current,
  workRunning,
  swapping,
  locked,
  onFocus,
  onComplete,
  onUndo,
  onStartWork,
  onSwap,
}: Props) {
  const done = item.completedSets >= item.sets;
  const kind = KIND_META[item.kind];
  const amount = item.metric === "time" ? `${item.seconds} сек` : `${item.reps} повт.`;
  const flow = item.phase === "warmup" || item.phase === "cooldown";
  const nextSetNo = Math.min(item.completedSets + 1, item.sets);

  const border = done
    ? "border-neon-lime/30"
    : current
      ? item.isBoss
        ? "border-neon-red shadow-[0_0_32px_rgba(255,59,92,0.28)]"
        : "border-neon-cyan shadow-[0_0_32px_rgba(0,240,255,0.2)]"
      : "border-white/10 hover:border-white/25";

  return (
    <article
      className={`relative overflow-hidden rounded-xl border bg-panel/80 backdrop-blur transition-all duration-300 ${border} ${
        done ? "opacity-60" : ""
      }`}
    >
      {item.isBoss && !done && (
        <div className="absolute right-0 top-0 rounded-bl-lg bg-neon-red px-3 py-1 font-display text-[10px] font-black uppercase tracking-[0.2em] text-black">
          Босс
        </div>
      )}

      {/* Заголовок */}
      <div className="flex items-start gap-3 p-4">
        <button
          type="button"
          onClick={onFocus}
          aria-expanded={current}
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
        >
          <span
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg border text-2xl ${
              done ? "border-neon-lime/40 bg-neon-lime/10" : "border-white/10 bg-white/5"
            }`}
            aria-hidden
          >
            {done ? "✅" : item.emoji}
          </span>
          <span className="min-w-0">
            <span className="block font-display text-[10px] uppercase tracking-[0.25em] text-zinc-500">
              #{String(index + 1).padStart(2, "0")}
            </span>
            <span className={`block text-base font-bold leading-tight text-white ${done ? "line-through decoration-neon-lime/60" : ""}`}>
              {item.name}
            </span>
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="rounded border border-white/15 px-1.5 py-0.5 font-display font-bold text-zinc-200">
                {item.sets} × {amount}
              </span>
              {item.restSeconds > 0 && (
                <span className="rounded border border-white/10 px-1.5 py-0.5 text-zinc-400">
                  отдых {item.restSeconds}с
                </span>
              )}
              <span className={`rounded border px-1.5 py-0.5 font-display font-bold uppercase ${kind.color}`}>
                {kind.label}
              </span>
              {item.gear && (
                <span className="rounded border border-neon-purple/40 px-1.5 py-0.5 text-neon-purple">
                  🧰 {item.gear}
                </span>
              )}
              {!flow && (
                <span className="text-neon-yellow" title={`Интенсивность ${item.intensity}/5`} aria-label={`Интенсивность ${item.intensity} из 5`}>
                  {"⚡".repeat(item.intensity)}
                </span>
              )}
            </span>
          </span>
        </button>

        {/* Чекбоксы подходов */}
        <div className="flex max-w-[9rem] shrink-0 flex-wrap justify-end gap-1.5 pt-6 sm:max-w-none">
          {Array.from({ length: item.sets }, (_, n) => {
            const isDone = n < item.completedSets;
            const isNext = n === item.completedSets;
            return (
              <button
                key={n}
                type="button"
                disabled={locked}
                aria-label={`Подход ${n + 1} из ${item.sets}${isDone ? ", выполнен" : ""}`}
                aria-pressed={isDone}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isDone && n === item.completedSets - 1) onUndo();
                  else if (isNext) onComplete(e.currentTarget);
                }}
                className={`grid h-8 w-8 place-items-center rounded border text-sm font-black transition ${
                  isDone
                    ? "border-neon-lime bg-neon-lime text-black shadow-[0_0_12px_rgba(182,255,0,0.6)]"
                    : isNext && current
                      ? "animate-pulse-neon border-neon-cyan text-neon-cyan"
                      : "border-white/20 text-transparent hover:border-white/40"
                }`}
              >
                {isDone ? "✓" : isNext && current ? n + 1 : "·"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Раскрытая часть */}
      {current && !done && (
        <div className="animate-rise space-y-3 border-t border-white/10 px-4 pb-4 pt-3">
          <p className="text-sm text-zinc-300">
            <span className="font-display text-xs uppercase tracking-widest text-neon-cyan">Кью: </span>
            {item.cue}
          </p>
          <p className="text-xs text-zinc-500">🎯 {item.muscles}</p>

          {item.loadHint && (
            <p className="rounded-lg border border-neon-yellow/30 bg-neon-yellow/5 px-3 py-2 text-xs text-neon-yellow">
              🏋️ {item.loadHint}
            </p>
          )}
          {item.modifier && (
            <p
              className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                item.isBoss
                  ? "border-neon-red/50 bg-neon-red/10 text-neon-red"
                  : "border-neon-pink/40 bg-neon-pink/10 text-neon-pink"
              }`}
            >
              {item.modifier}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {item.metric === "time" && !workRunning ? (
              <>
                <button
                  type="button"
                  onClick={onStartWork}
                  disabled={locked}
                  className="clip-cyber bg-neon-pink px-5 py-3 font-display text-sm font-black uppercase tracking-wider text-black transition hover:brightness-110 active:scale-[0.98]"
                >
                  ▶ Старт {item.seconds}с · подход {nextSetNo}/{item.sets}
                </button>
                <button
                  type="button"
                  onClick={(e) => onComplete(e.currentTarget)}
                  disabled={locked}
                  className="rounded border border-white/15 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-neon-lime hover:text-neon-lime"
                >
                  ✓ Сделал без таймера
                </button>
              </>
            ) : item.metric === "time" ? (
              <span className="font-display text-xs uppercase tracking-widest text-neon-pink">
                ⏱ Таймер запущен — жми «Сет готов» в панели внизу, если закончил раньше
              </span>
            ) : (
              <button
                type="button"
                onClick={(e) => onComplete(e.currentTarget)}
                disabled={locked}
                className="clip-cyber bg-neon-cyan px-5 py-3 font-display text-sm font-black uppercase tracking-wider text-black transition hover:brightness-110 active:scale-[0.98]"
              >
                {flow ? "Готово ✓" : `Сет ${nextSetNo}/${item.sets} готов ✓`}
              </button>
            )}

            {item.completedSets === 0 && !workRunning && (
              <button
                type="button"
                onClick={onSwap}
                disabled={swapping || locked}
                className="ml-auto rounded border border-white/15 px-3 py-2 text-xs font-semibold text-zinc-400 transition hover:border-neon-purple hover:text-neon-purple disabled:opacity-50"
              >
                {swapping ? "…" : "🔀 Заменить"}
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
