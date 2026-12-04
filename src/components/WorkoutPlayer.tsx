"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ExerciseCard from "./ExerciseCard";
import GlitchText from "./GlitchText";
import Portal from "./Portal";
import TimerDock, { type TimerState } from "./TimerDock";
import { formatClock, requestWorkout } from "@/lib/client";
import { fireConfetti, fireFinale, isSoundOn, setSoundOn, sfx, shakeScreen } from "@/lib/fx";
import {
  DIFFICULTY_META,
  INJURY_ZONES,
  PHASE_META,
  PHASE_ORDER,
  type WorkoutDTO,
  type WorkoutItemDTO,
} from "@/lib/types";

const DIFF_TEXT: Record<string, string> = {
  easy: "text-neon-lime border-neon-lime/50",
  normal: "text-neon-yellow border-neon-yellow/50",
  hard: "text-neon-red border-neon-red/50",
  sonya: "text-neon-purple border-neon-purple/50",
};

export default function WorkoutPlayer({ initial }: { initial: WorkoutDTO }) {
  const router = useRouter();
  const [items, setItems] = useState<WorkoutItemDTO[]>(initial.items);
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [finished, setFinished] = useState(initial.status === "done");
  const [showSummary, setShowSummary] = useState(false);
  const [elapsed, setElapsed] = useState(initial.elapsedSeconds);
  const [started, setStarted] = useState(false);
  const [soundOn, setSoundState] = useState(true);
  const [swappingId, setSwappingId] = useState<number | null>(null);
  const [goFlash, setGoFlash] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [repeating, setRepeating] = useState(false);

  const itemsRef = useRef(items);
  const startAtRef = useRef<number | null>(null);
  const timerSeq = useRef(0);
  const cardRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    setSoundState(isSoundOn());
  }, []);

  // Если тренировка уже была начата до перезагрузки — продолжаем с нуля по времени.
  useEffect(() => {
    if (initial.status !== "done" && initial.items.some((i) => i.completedSets > 0)) {
      startAtRef.current = Date.now();
      setStarted(true);
    }
  }, [initial]);

  // Секундомер тренировки
  useEffect(() => {
    if (!started || finished) return;
    const id = window.setInterval(() => {
      if (startAtRef.current) setElapsed(Math.floor((Date.now() - startAtRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [started, finished]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const markStarted = useCallback(() => {
    if (startAtRef.current === null) {
      startAtRef.current = Date.now();
      setStarted(true);
    }
  }, []);

  /* ───── Прогресс ───── */
  const totalSets = useMemo(() => items.reduce((s, i) => s + i.sets, 0), [items]);
  const doneSets = useMemo(() => items.reduce((s, i) => s + Math.min(i.completedSets, i.sets), 0), [items]);
  const pct = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
  const firstIncomplete = items.find((i) => i.completedSets < i.sets) ?? null;
  const currentId = focusId ?? firstIncomplete?.id ?? null;

  // Плавный скролл к активному упражнению
  useEffect(() => {
    if (currentId === null || !started) return;
    const el = cardRefs.current.get(currentId);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [currentId, started]);

  const persistProgress = useCallback(
    (itemId: number, completedSets: number) => {
      fetch(`/api/workouts/${initial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, completedSets }),
      }).catch(() => showToast("Нет связи: прогресс сохранится локально, но не на сервере"));
    },
    [initial.id, showToast],
  );

  const startTimer = useCallback((t: Omit<TimerState, "uid">) => {
    timerSeq.current += 1;
    setTimer({ ...t, uid: timerSeq.current });
  }, []);

  const finishWorkout = useCallback(() => {
    const secs = startAtRef.current ? Math.floor((Date.now() - startAtRef.current) / 1000) : elapsed;
    setElapsed(secs);
    setFinished(true);
    setShowSummary(true);
    setTimer(null);
    sfx.win();
    fireFinale();
    shakeScreen(3);
    fetch(`/api/workouts/${initial.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ finish: true, elapsedSeconds: secs }),
    }).catch(() => showToast("Не удалось сохранить финал на сервере"));
  }, [elapsed, initial.id, showToast]);

  /* ───── Завершение подхода ───── */
  const completeSet = useCallback(
    (itemId: number, origin?: HTMLElement) => {
      const current = itemsRef.current;
      const item = current.find((i) => i.id === itemId);
      if (!item || item.completedSets >= item.sets) return;

      markStarted();
      const next = item.completedSets + 1;
      const updated = current.map((i) => (i.id === itemId ? { ...i, completedSets: next } : i));
      itemsRef.current = updated;
      setItems(updated);
      persistProgress(itemId, next);

      const exerciseDone = next >= item.sets;
      const rect = origin?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : undefined;
      const y = rect ? rect.top + rect.height / 2 : undefined;

      // Эффекты: конфетти, тряска на тяжёлых упражнениях
      const heavy = item.isBoss || item.intensity >= 4;
      const medium = (initial.difficulty === "hard" || initial.difficulty === "sonya") && item.intensity >= 3;
      fireConfetti({ x, y, count: exerciseDone ? 110 : 38, power: exerciseDone ? 1.25 : 0.85 });
      if (heavy) shakeScreen(exerciseDone ? 3 : 2);
      else if (medium) shakeScreen(1);
      if (exerciseDone) {
        sfx.clear();
        setFocusId(null);
        showToast(`${item.emoji} ${item.name} — зачищено!`);
      } else {
        sfx.ok();
      }

      if (updated.every((i) => i.completedSets >= i.sets)) {
        finishWorkout();
        return;
      }

      // Дальше — отдых (если он предусмотрен), иначе сразу к следующему
      if (item.restSeconds > 0) {
        const upNext = exerciseDone ? updated.find((i) => i.completedSets < i.sets) : item;
        const ms = item.restSeconds * 1000;
        startTimer({
          mode: "rest",
          itemId,
          endsAt: Date.now() + ms,
          total: ms,
          title: exerciseDone ? "Следующее упражнение" : `Следующий подход ${next + 1}/${item.sets}`,
          subtitle: upNext ? `${upNext.emoji} ${upNext.name}` : "Почти всё!",
        });
      } else {
        setTimer(null);
      }
    },
    [finishWorkout, initial.difficulty, markStarted, persistProgress, showToast, startTimer],
  );

  const undoSet = useCallback(
    (itemId: number) => {
      const current = itemsRef.current;
      const item = current.find((i) => i.id === itemId);
      if (!item || item.completedSets <= 0) return;
      const next = item.completedSets - 1;
      const updated = current.map((i) => (i.id === itemId ? { ...i, completedSets: next } : i));
      itemsRef.current = updated;
      setItems(updated);
      persistProgress(itemId, next);
      setTimer(null);
    },
    [persistProgress],
  );

  const startWork = useCallback(
    (item: WorkoutItemDTO) => {
      markStarted();
      const ms = (item.seconds ?? 30) * 1000;
      sfx.ok();
      startTimer({
        mode: "work",
        itemId: item.id,
        endsAt: Date.now() + ms,
        total: ms,
        title: `${item.emoji} ${item.name}`,
        subtitle: `Подход ${item.completedSets + 1}/${item.sets} · ${item.seconds} сек`,
      });
    },
    [markStarted, startTimer],
  );

  /* ───── Таймер ───── */
  const timerRef = useRef(timer);
  useEffect(() => {
    timerRef.current = timer;
  }, [timer]);

  const handleTimerDone = useCallback(() => {
    const t = timerRef.current;
    if (!t) return;
    if (t.mode === "work") {
      completeSet(t.itemId);
    } else {
      setTimer(null);
      sfx.go();
      setGoFlash(true);
      window.setTimeout(() => setGoFlash(false), 900);
    }
  }, [completeSet]);

  const handleTimerSkip = useCallback(() => {
    const t = timerRef.current;
    if (!t) return;
    if (t.mode === "work") completeSet(t.itemId);
    else setTimer(null);
  }, [completeSet]);

  const handleTimerAdd = useCallback((seconds: number) => {
    setTimer((t) => (t ? { ...t, endsAt: t.endsAt + seconds * 1000, total: t.total + seconds * 1000 } : t));
  }, []);

  /* ───── Замена упражнения ───── */
  const swap = useCallback(
    async (item: WorkoutItemDTO) => {
      setSwappingId(item.id);
      try {
        const res = await fetch(`/api/workouts/${initial.id}/swap`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId: item.id }),
        });
        const data = (await res.json()) as WorkoutItemDTO & { error?: string };
        if (!res.ok) throw new Error(data.error ?? "Не удалось заменить");
        setItems((prev) => prev.map((i) => (i.id === item.id ? data : i)));
        showToast(`🔀 Теперь: ${data.name}`);
      } catch (e) {
        showToast(e instanceof Error ? e.message : "Не удалось заменить");
      } finally {
        setSwappingId(null);
      }
    },
    [initial.id, showToast],
  );

  /* ───── Повтор с новым хаосом ───── */
  const repeat = useCallback(async () => {
    setRepeating(true);
    try {
      const w = await requestWorkout({
        locationSlug: initial.locationSlug,
        difficulty: initial.difficulty,
        injuries: initial.injuries,
        durationMin: initial.durationMin,
        spicy: initial.spicy,
      });
      router.push(`/workout/${w.id}`);
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Ошибка генерации");
      setRepeating(false);
    }
  }, [initial, router, showToast]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundState(next);
    if (next) sfx.ok();
  };

  /* ───── Рендер ───── */
  const diff = DIFFICULTY_META[initial.difficulty];
  const injuryLabels = initial.injuries
    .map((s) => INJURY_ZONES.find((z) => z.slug === s))
    .filter((z): z is (typeof INJURY_ZONES)[number] => !!z);
  const grouped = PHASE_ORDER.map((phase) => ({
    phase,
    list: items.filter((i) => i.phase === phase),
  })).filter((g) => g.list.length > 0);
  const exercisesDone = items.filter((i) => i.completedSets >= i.sets).length;
  const isSonya = initial.difficulty === "sonya";

  return (
    <main className="mx-auto max-w-3xl px-4 pb-48 pt-6 sm:px-6">
      <div className={goFlash ? "glitch-flash" : ""}>
        {/* Верхняя навигация */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="font-display text-xs font-bold uppercase tracking-[0.25em] text-zinc-400 transition hover:text-neon-cyan"
          >
            ← SWEATPUNK
          </Link>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            className="rounded border border-white/15 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-neon-cyan"
          >
            {soundOn ? "🔊 Звук" : "🔇 Тихо"}
          </button>
        </div>

        {/* Шапка тренировки */}
        <header className="animate-rise relative overflow-hidden rounded-2xl border border-white/10 bg-panel/80 p-5 backdrop-blur sm:p-7">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-neon-pink/20 blur-3xl" />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded border border-neon-cyan/40 px-2 py-1 font-display font-bold uppercase text-neon-cyan">
              {initial.locationEmoji} {initial.locationName}
            </span>
            <span
              className={`rounded border px-2 py-1 font-display font-bold uppercase ${DIFF_TEXT[initial.difficulty]}`}
            >
              {diff.emoji} {diff.label}
            </span>
            <span className="rounded border border-white/15 px-2 py-1 text-zinc-300">
              ⏱ ~{initial.estimatedMin} из {initial.durationMin} мин
            </span>
            {initial.spicy && !isSonya && (
              <span className="rounded border border-neon-pink/40 px-2 py-1 text-neon-pink">🌶 с перчинкой</span>
            )}
          </div>

          <h1 className="mt-4 font-display text-3xl font-black uppercase leading-tight tracking-tight text-white sm:text-4xl">
            <GlitchText hot={isSonya}>{initial.title}</GlitchText>
          </h1>
          <p className="mt-2 text-sm text-zinc-400">{initial.subtitle}</p>

          {injuryLabels.length > 0 && (
            <p className="mt-3 text-xs text-zinc-400">
              🩹 Обходим:{" "}
              {injuryLabels.map((z) => (
                <span key={z.slug} className="mr-2 whitespace-nowrap text-neon-yellow">
                  {z.emoji} {z.label}
                </span>
              ))}
            </p>
          )}

          {/* Прогресс */}
          <div className="mt-5">
            <div className="mb-1.5 flex items-end justify-between font-display text-xs uppercase tracking-widest text-zinc-400">
              <span>
                Подходы <b className="text-white">{doneSets}</b>/{totalSets} · упр. {exercisesDone}/{items.length}
              </span>
              <span className="text-lg font-black tabular-nums text-neon-cyan">{formatClock(elapsed)}</span>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-white/10"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Прогресс тренировки"
            >
              <div
                className="relative h-full rounded-full bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink transition-all duration-500"
                style={{ width: `${pct}%`, boxShadow: "0 0 14px rgba(255,43,214,0.7)" }}
              />
            </div>
          </div>
        </header>

        {initial.warnings.map((w) => (
          <p
            key={w}
            className="mt-4 rounded-lg border border-neon-yellow/30 bg-neon-yellow/5 px-4 py-3 text-xs text-neon-yellow"
          >
            ⚠️ {w}
          </p>
        ))}

        {/* Чек-лист по фазам */}
        <div className="mt-8 space-y-10">
          {grouped.map(({ phase, list }) => {
            const meta = PHASE_META[phase];
            const phaseDone = list.every((i) => i.completedSets >= i.sets);
            return (
              <section key={phase} aria-labelledby={`phase-${phase}`}>
                <div className="mb-3 flex items-center gap-3">
                  <span aria-hidden className="text-xl">
                    {meta.emoji}
                  </span>
                  <h2
                    id={`phase-${phase}`}
                    className={`font-display text-sm font-black uppercase tracking-[0.25em] ${
                      phaseDone ? "text-neon-lime" : "text-neon-cyan"
                    }`}
                  >
                    {meta.label}
                    <span className="ml-2 text-[10px] font-normal tracking-widest text-zinc-500">// {meta.hint}</span>
                  </h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
                </div>
                <div className="space-y-3">
                  {list.map((item) => (
                    <div
                      key={item.id}
                      ref={(el) => {
                        if (el) cardRefs.current.set(item.id, el);
                        else cardRefs.current.delete(item.id);
                      }}
                      className="scroll-mt-24"
                    >
                      <ExerciseCard
                        item={item}
                        index={items.indexOf(item)}
                        current={item.id === currentId}
                        workRunning={timer?.mode === "work" && timer.itemId === item.id}
                        swapping={swappingId === item.id}
                        locked={finished}
                        onFocus={() => setFocusId(item.id === currentId && focusId !== null ? null : item.id)}
                        onComplete={(el) => {
                          if (timer?.mode === "work" && timer.itemId === item.id) setTimer(null);
                          completeSet(item.id, el);
                        }}
                        onUndo={() => undoSet(item.id)}
                        onStartWork={() => startWork(item)}
                        onSwap={() => swap(item)}
                      />
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {finished && !showSummary && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setShowSummary(true)}
              className="rounded border border-neon-lime/50 px-4 py-2 font-display text-xs font-bold uppercase tracking-widest text-neon-lime"
            >
              🏆 Показать итоги
            </button>
            <button
              type="button"
              onClick={repeat}
              disabled={repeating}
              className="clip-cyber bg-neon-pink px-5 py-3 font-display text-xs font-black uppercase tracking-widest text-black disabled:opacity-60"
            >
              {repeating ? "Генерируем…" : "🔁 Новый хаос"}
            </button>
          </div>
        )}
      </div>

      {/* Таймер */}
      {timer && !finished && (
        <TimerDock
          key={timer.uid}
          timer={timer}
          onDone={handleTimerDone}
          onSkip={handleTimerSkip}
          onAdd={handleTimerAdd}
        />
      )}

      {/* «GO!» после отдыха */}
      {goFlash && (
        <Portal>
          <div className="pointer-events-none fixed inset-0 z-[75] grid place-items-center">
            <span className="animate-go font-display text-7xl font-black uppercase italic text-neon-lime drop-shadow-[0_0_30px_rgba(182,255,0,0.8)] sm:text-9xl">
              GO!
            </span>
          </div>
        </Portal>
      )}

      {/* Тост */}
      {toast && (
        <Portal>
          <div
            role="status"
            className="animate-rise fixed left-1/2 top-4 z-[75] max-w-[90vw] -translate-x-1/2 rounded-lg border border-neon-cyan/50 bg-panel/95 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(0,240,255,0.3)] backdrop-blur"
          >
            {toast}
          </div>
        </Portal>
      )}

      {/* Итоги */}
      {showSummary && (
        <Portal>
          <div className="fixed inset-0 z-[72] grid place-items-center overflow-y-auto bg-void/85 p-4 backdrop-blur-md">
            <div className="animate-glitch-in clip-cyber w-full max-w-md border border-neon-lime/50 bg-panel p-7 text-center shadow-[0_0_60px_rgba(182,255,0,0.2)]">
              <p className="font-display text-xs font-bold uppercase tracking-[0.3em] text-neon-lime">
                Миссия выполнена
              </p>
              <h2 className="mt-3 font-display text-4xl font-black uppercase leading-none text-white">
                <GlitchText hot>Ты взломал это</GlitchText>
              </h2>
              <p className="mt-3 text-sm text-zinc-400">{initial.title}</p>

              <dl className="mt-6 grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <dt className="text-[10px] uppercase tracking-widest text-zinc-500">Время</dt>
                  <dd className="mt-1 font-display text-xl font-black text-neon-cyan">{formatClock(elapsed)}</dd>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <dt className="text-[10px] uppercase tracking-widest text-zinc-500">Подходы</dt>
                  <dd className="mt-1 font-display text-xl font-black text-neon-pink">{doneSets}</dd>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <dt className="text-[10px] uppercase tracking-widest text-zinc-500">Упр.</dt>
                  <dd className="mt-1 font-display text-xl font-black text-neon-yellow">{items.length}</dd>
                </div>
              </dl>

              <div className="mt-7 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={repeat}
                  disabled={repeating}
                  className="clip-cyber bg-neon-pink px-5 py-3.5 font-display text-sm font-black uppercase tracking-widest text-black transition hover:brightness-110 disabled:opacity-60"
                >
                  {repeating ? "Генерируем хаос…" : "🔁 Ещё один хаос (те же условия)"}
                </button>
                <Link
                  href="/"
                  className="rounded border border-white/20 px-5 py-3 font-display text-xs font-bold uppercase tracking-widest text-zinc-200 transition hover:border-neon-cyan hover:text-neon-cyan"
                >
                  Новая настройка
                </Link>
                <button
                  type="button"
                  onClick={() => setShowSummary(false)}
                  className="px-5 py-2 text-xs text-zinc-500 transition hover:text-zinc-300"
                >
                  Закрыть и посмотреть чек-лист
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </main>
  );
}
