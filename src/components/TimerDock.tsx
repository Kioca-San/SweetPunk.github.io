"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatClock } from "@/lib/client";
import { sfx } from "@/lib/fx";

export interface TimerState {
  /** Уникальный id запуска таймера — используется как key, чтобы состояние сбрасывалось. */
  uid: number;
  mode: "rest" | "work";
  itemId: number;
  /** Абсолютный момент окончания (ms). */
  endsAt: number;
  /** Полная длительность для расчёта кольца (ms). */
  total: number;
  title: string;
  subtitle: string;
}

interface Props {
  timer: TimerState;
  onDone: () => void;
  onSkip: () => void;
  onAdd: (seconds: number) => void;
}

const R = 46;
const CIRC = 2 * Math.PI * R;

/**
 * Нижняя панель с таймером: «ОТДЫХ» между сетами и «РАБОТА» для упражнений на время.
 * Рендерится через портал, чтобы тряска экрана не ломала position: fixed.
 */
export default function TimerDock({ timer, onDone, onSkip, onAdd }: Props) {
  const [now, setNow] = useState(() => Date.now());
  const doneRef = useRef(onDone);
  const firedRef = useRef(false);
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 150);
    return () => window.clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, timer.endsAt - now);
  const secs = Math.ceil(remainingMs / 1000);
  const progress = timer.total > 0 ? Math.min(1, remainingMs / timer.total) : 0;

  // Тики на последних 3 секундах
  useEffect(() => {
    if (secs > 0 && secs <= 3 && lastTickRef.current !== secs) {
      lastTickRef.current = secs;
      sfx.tick();
    }
  }, [secs]);

  // Завершение (ровно один раз)
  useEffect(() => {
    if (remainingMs <= 0 && !firedRef.current) {
      firedRef.current = true;
      doneRef.current();
    }
  }, [remainingMs]);

  const isRest = timer.mode === "rest";
  const accent = isRest ? "#00f0ff" : "#ff2bd6";

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex justify-center px-3 pb-3 sm:pb-5">
      <div
        role="timer"
        aria-live="off"
        className="pointer-events-auto animate-sheet clip-cyber flex w-full max-w-xl items-center gap-4 border border-white/10 bg-panel/95 p-4 backdrop-blur-xl"
        style={{ boxShadow: `0 0 40px ${accent}33, inset 0 0 0 1px ${accent}55` }}
      >
        <div className="relative h-24 w-24 shrink-0">
          <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
            <circle cx="55" cy="55" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
            <circle
              cx="55"
              cy="55"
              r={R}
              fill="none"
              stroke={accent}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC * (1 - progress)}
              style={{ filter: `drop-shadow(0 0 6px ${accent})`, transition: "stroke-dashoffset 0.15s linear" }}
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center font-display text-2xl font-bold tabular-nums text-white">
            {formatClock(secs)}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
            {isRest ? "Отдых // дыши" : "В работе // держись"}
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-white">{timer.title}</p>
          <p className="truncate text-xs text-zinc-400">{timer.subtitle}</p>

          <div className="mt-3 flex flex-wrap gap-2">
            {isRest && (
              <button
                type="button"
                onClick={() => onAdd(15)}
                className="rounded border border-white/15 px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-zinc-200 transition hover:border-neon-cyan hover:text-neon-cyan"
              >
                +15с
              </button>
            )}
            <button
              type="button"
              onClick={onSkip}
              className="rounded px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-black transition hover:brightness-110"
              style={{ background: accent }}
            >
              {isRest ? "Пропустить ▶▶" : "Сет готов ✓"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
