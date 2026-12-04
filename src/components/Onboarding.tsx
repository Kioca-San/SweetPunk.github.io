"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import GlitchText from "./GlitchText";
import Portal from "./Portal";
import { requestWorkout, sleep } from "@/lib/client";
import {
  DIFFICULTY_META,
  GEAR_LABELS,
  HIDDEN_GEAR,
  INJURY_ZONES,
  type Difficulty,
  type InjuryZone,
  type LocationDTO,
} from "@/lib/types";

const STEPS = [
  { key: "location", label: "Локация" },
  { key: "pain", label: "Боль" },
  { key: "body", label: "Тело" },
  { key: "time", label: "Время" },
] as const;

const DIFF_STYLE: Record<Difficulty, { selected: string; idle: string; text: string }> = {
  easy: {
    selected: "border-neon-lime bg-neon-lime/10 shadow-[0_0_32px_rgba(182,255,0,0.25)]",
    idle: "hover:border-neon-lime/60",
    text: "text-neon-lime",
  },
  normal: {
    selected: "border-neon-yellow bg-neon-yellow/10 shadow-[0_0_32px_rgba(255,230,0,0.25)]",
    idle: "hover:border-neon-yellow/60",
    text: "text-neon-yellow",
  },
  hard: {
    selected: "border-neon-red bg-neon-red/10 shadow-[0_0_32px_rgba(255,59,92,0.3)]",
    idle: "hover:border-neon-red/60",
    text: "text-neon-red",
  },
  sonya: {
    selected: "border-neon-purple bg-neon-purple/15 shadow-[0_0_40px_rgba(162,77,255,0.4)]",
    idle: "hover:border-neon-purple/70",
    text: "text-neon-purple",
  },
};

const DIFF_COPY: Record<Difficulty, string> = {
  easy: "2 подхода, длинный отдых, щадящие упражнения. Мышцы скажут «спасибо».",
  normal: "3 подхода, отдых по минуте, золотая середина. Пот будет. Слёз — нет.",
  hard: "4 подхода, короткий отдых, боссы и жёсткий финишер. Мышцы горят.",
  sonya: "Подходы, отдых, нагрузка и перчинки — всё рандом. Алгоритм сам не знает, что будет.",
};

const LOADING_LINES = [
  "Сканируем инвентарь…",
  "Обходим больные места…",
  "Подмешиваем хаос…",
  "Калибруем боль…",
  "Компилируем потение…",
];
const LOADING_LINES_SONYA = [
  "Соня что-то задумала…",
  "Бросаем кости судьбы…",
  "Включаем режим «потому что хочу»…",
  "Назад пути нет…",
];

function durationCaption(min: number): string {
  if (min <= 15) return "Экспресс-страдание";
  if (min <= 30) return "Стандартная порция";
  if (min <= 45) return "Серьёзный заход";
  if (min <= 60) return "Час силы";
  return "Ты точно человек?";
}

const PRESETS = [15, 20, 30, 45, 60, 90];

export default function Onboarding({ locations }: { locations: LocationDTO[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [location, setLocation] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [injuries, setInjuries] = useState<InjuryZone[]>([]);
  const [spicy, setSpicy] = useState(false);
  const [duration, setDuration] = useState(30);
  const [sonyaUnlocked, setSonyaUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lineIdx, setLineIdx] = useState(0);

  const clicksRef = useRef({ count: 0, last: 0 });
  const typedRef = useRef("");

  const unlockSonya = useCallback(() => {
    setSonyaUnlocked(true);
  }, []);

  // Секретный код: набрать «sonya» / «соня» (в любой раскладке) где угодно на странице
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key.length !== 1) return;
      typedRef.current = (typedRef.current + e.key.toLowerCase()).slice(-6);
      const t = typedRef.current;
      if (t.endsWith("sonya") || t.endsWith("соня") || t.endsWith("ыщтя")) setSonyaUnlocked(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Анимированные подписи загрузки
  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => setLineIdx((i) => i + 1), 700);
    return () => window.clearInterval(id);
  }, [busy]);

  const onPainTitleClick = () => {
    const now = Date.now();
    const c = clicksRef.current;
    c.count = now - c.last < 1500 ? c.count + 1 : 1;
    c.last = now;
    if (c.count >= 3) {
      c.count = 0;
      unlockSonya();
    }
  };

  const toggleInjury = (slug: InjuryZone) =>
    setInjuries((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]));

  const selectedLocation = locations.find((l) => l.slug === location) ?? null;
  const isSonya = difficulty === "sonya";
  const canNext = step === 0 ? !!location : step === 1 ? !!difficulty : true;
  const isLast = step === STEPS.length - 1;

  const submit = async () => {
    if (!location || !difficulty) return;
    setError(null);
    setBusy(true);
    setLineIdx(0);
    try {
      const [workout] = await Promise.all([
        requestWorkout({
          locationSlug: location,
          difficulty,
          injuries,
          durationMin: duration,
          spicy: spicy || isSonya,
        }),
        sleep(1600),
      ]);
      router.push(`/workout/${workout.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Что-то пошло не так");
      setBusy(false);
    }
  };

  const next = () => {
    if (!canNext) return;
    if (isLast) void submit();
    else setStep((s) => s + 1);
  };

  const pctFill = ((duration - 10) / (90 - 10)) * 100;
  const loadingLines = isSonya ? LOADING_LINES_SONYA : LOADING_LINES;

  return (
    <section
      aria-label="Настройка тренировки"
      className={`relative rounded-2xl border bg-panel/80 p-5 backdrop-blur-xl sm:p-8 ${
        isSonya
          ? "border-neon-purple/60 shadow-[0_0_60px_rgba(162,77,255,0.25)]"
          : "border-neon-cyan/25 shadow-[0_0_50px_rgba(0,240,255,0.08)]"
      }`}
    >
      {/* Индикатор шагов */}
      <ol className="mb-8 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => {
          const active = i === step;
          const done = i < step;
          return (
            <li key={s.key}>
              <button
                type="button"
                disabled={i > step}
                onClick={() => setStep(i)}
                aria-current={active ? "step" : undefined}
                className="group w-full text-left disabled:cursor-default"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all ${
                    active ? "bg-neon-pink shadow-[0_0_12px_#ff2bd6]" : done ? "bg-neon-cyan" : "bg-white/10"
                  }`}
                />
                <span
                  className={`mt-2 block font-display text-[10px] font-bold uppercase tracking-[0.2em] sm:text-xs ${
                    active ? "text-neon-pink" : done ? "text-neon-cyan" : "text-zinc-600"
                  }`}
                >
                  0{i + 1} {s.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div key={step} className="animate-rise">
        {/* ── ШАГ 1: ЛОКАЦИЯ ── */}
        {step === 0 && (
          <div>
            <h2 className="font-display text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
              Где качаемся?
            </h2>
            <p className="mt-1 text-sm text-zinc-400">От локации зависит, какой инвентарь мы можем использовать.</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {locations.map((loc) => {
                const selected = loc.slug === location;
                const gear = loc.equipment.filter((g) => !HIDDEN_GEAR.includes(g));
                return (
                  <button
                    key={loc.slug}
                    type="button"
                    onClick={() => setLocation(loc.slug)}
                    aria-pressed={selected}
                    className={`group relative rounded-xl border p-4 text-left transition-all ${
                      selected
                        ? "border-neon-cyan bg-neon-cyan/10 shadow-[0_0_32px_rgba(0,240,255,0.22)]"
                        : "border-white/10 bg-white/[0.03] hover:-translate-y-0.5 hover:border-neon-cyan/50"
                    }`}
                  >
                    <span className="flex items-center justify-between">
                      <span className="text-4xl" aria-hidden>
                        {loc.emoji}
                      </span>
                      {selected && (
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-neon-cyan text-xs font-black text-black">
                          ✓
                        </span>
                      )}
                    </span>
                    <span className="mt-3 block font-display text-lg font-black uppercase leading-tight text-white">
                      {loc.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-neon-pink">{loc.tagline}</span>
                    <span className="mt-3 flex flex-wrap gap-1">
                      {gear.slice(0, 5).map((g) => (
                        <span key={g} className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-400">
                          {GEAR_LABELS[g] ?? g}
                        </span>
                      ))}
                      {gear.length > 5 && (
                        <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-500">
                          +{gear.length - 5}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedLocation?.safetyNote && (
              <p className="animate-rise mt-4 rounded-lg border border-neon-yellow/30 bg-neon-yellow/5 px-4 py-3 text-xs text-neon-yellow">
                ⚠️ {selectedLocation.safetyNote}
              </p>
            )}
          </div>
        )}

        {/* ── ШАГ 2: УРОВЕНЬ БОЛИ ── */}
        {step === 1 && (
          <div className="relative">
            <h2
              onClick={onPainTitleClick}
              className="select-none font-display text-2xl font-black uppercase tracking-tight text-white sm:text-3xl"
            >
              Уровень боли
            </h2>
            <p className="mt-1 text-sm text-zinc-400">Насколько сильно ты готов ненавидеть меня через 20 минут?</p>

            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {(["easy", "normal", "hard"] as const).map((d) => {
                const meta = DIFFICULTY_META[d];
                const style = DIFF_STYLE[d];
                const selected = difficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    aria-pressed={selected}
                    className={`rounded-xl border p-5 text-left transition-all ${
                      selected ? style.selected : `border-white/10 bg-white/[0.03] ${style.idle} hover:-translate-y-0.5`
                    }`}
                  >
                    <span className="text-4xl" aria-hidden>
                      {meta.emoji}
                    </span>
                    <span className={`mt-3 block font-display text-xl font-black uppercase ${style.text}`}>
                      {meta.label}
                    </span>
                    <span className="mt-1 block text-sm font-semibold text-white">{meta.tagline}</span>
                    <span className="mt-2 block text-xs leading-relaxed text-zinc-400">{DIFF_COPY[d]}</span>
                  </button>
                );
              })}
            </div>

            {/* 🟣 Скрытый режим Сони */}
            {sonyaUnlocked && (
              <button
                type="button"
                onClick={() => setDifficulty("sonya")}
                aria-pressed={difficulty === "sonya"}
                className={`animate-glitch-in mt-3 w-full rounded-xl border p-5 text-left transition-all ${
                  difficulty === "sonya"
                    ? DIFF_STYLE.sonya.selected
                    : `border-neon-purple/40 bg-neon-purple/5 ${DIFF_STYLE.sonya.idle}`
                }`}
              >
                <span className="flex items-center gap-4">
                  <span className="text-4xl" aria-hidden>
                    🟣
                  </span>
                  <span>
                    <span className="block font-display text-xl font-black uppercase text-neon-purple">
                      <GlitchText hot>Режим Сони</GlitchText>
                    </span>
                    <span className="mt-1 block text-sm font-semibold text-white">
                      Рандомный адский микс, потому что мне так захотелось
                    </span>
                    <span className="mt-1 block text-xs text-zinc-400">{DIFF_COPY.sonya}</span>
                  </span>
                </span>
              </button>
            )}

            {/* Пасхалка: едва заметная точка (или кликни заголовок 3 раза / набери «sonya») */}
            {!sonyaUnlocked && (
              <button
                type="button"
                onClick={unlockSonya}
                aria-label="Секретный режим"
                title="???"
                className="absolute -bottom-4 right-0 h-3 w-3 rounded-full bg-neon-purple/20 transition hover:scale-150 hover:bg-neon-purple hover:shadow-[0_0_14px_#a24dff]"
              />
            )}
          </div>
        )}

        {/* ── ШАГ 3: ТРАВМЫ ── */}
        {step === 2 && (
          <div>
            <h2 className="font-display text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
              Что болит?
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Чтобы мы это… обработали. <span className="text-zinc-500">Шучу.</span> Обойдём стороной — безопасность
              прежде всего.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {INJURY_ZONES.map((z) => {
                const on = injuries.includes(z.slug);
                return (
                  <button
                    key={z.slug}
                    type="button"
                    onClick={() => toggleInjury(z.slug)}
                    aria-pressed={on}
                    className={`rounded-xl border px-3 py-4 text-center transition-all ${
                      on
                        ? "border-neon-yellow bg-neon-yellow/10 shadow-[0_0_24px_rgba(255,230,0,0.2)]"
                        : "border-white/10 bg-white/[0.03] hover:border-neon-yellow/50"
                    }`}
                  >
                    <span className="block text-3xl" aria-hidden>
                      {z.emoji}
                    </span>
                    <span className={`mt-1.5 block text-sm font-bold ${on ? "text-neon-yellow" : "text-zinc-200"}`}>
                      {z.label}
                    </span>
                    <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                      {on ? "обходим" : "здорово"}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setInjuries([])}
              aria-pressed={injuries.length === 0}
              className={`mt-3 w-full rounded-xl border px-4 py-3 text-sm font-bold transition-all ${
                injuries.length === 0
                  ? "border-neon-lime bg-neon-lime/10 text-neon-lime"
                  : "border-white/10 text-zinc-400 hover:border-neon-lime/50"
              }`}
            >
              💪 Ничего не болит — я киборг
            </button>

            <label
              className={`mt-5 flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all ${
                spicy || isSonya
                  ? "border-neon-pink bg-neon-pink/10 shadow-[0_0_24px_rgba(255,43,214,0.2)]"
                  : "border-white/10 bg-white/[0.03] hover:border-neon-pink/50"
              }`}
            >
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[#ff2bd6]"
                checked={spicy || isSonya}
                disabled={isSonya}
                onChange={(e) => setSpicy(e.target.checked)}
              />
              <span>
                <span className="block font-display text-sm font-black uppercase text-neon-pink">
                  🌶 Чуть-чуть экстрима
                </span>
                <span className="mt-0.5 block text-xs text-zinc-400">
                  Добавим жёсткие твисты: негативы, паузы, босс-сеты. Только там, где ничего не болит — больные зоны мы
                  обходим всегда.{isSonya ? " В режиме Сони это включено принудительно." : ""}
                </span>
              </span>
            </label>
          </div>
        )}

        {/* ── ШАГ 4: ВРЕМЯ ── */}
        {step === 3 && (
          <div>
            <h2 className="font-display text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
              Сколько минут страдаем?
            </h2>
            <p className="mt-1 text-sm text-zinc-400">Вместе с разминкой и заминкой. Мы впишемся минута в минуту.</p>

            <div className="mt-8 text-center">
              <div className="font-display text-7xl font-black tabular-nums text-white sm:text-8xl">
                <GlitchText>{String(duration)}</GlitchText>
                <span className="ml-2 text-2xl text-neon-pink">мин</span>
              </div>
              <p className="mt-1 font-display text-xs uppercase tracking-[0.3em] text-neon-cyan">
                {durationCaption(duration)}
              </p>
            </div>

            <div className="mx-auto mt-8 max-w-xl px-1">
              <input
                type="range"
                min={10}
                max={90}
                step={5}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                aria-label="Длительность тренировки в минутах"
                className="neon-range"
                style={{ "--fill": `${pctFill}%` } as React.CSSProperties}
              />
              <div className="mt-2 flex justify-between font-display text-[10px] text-zinc-600">
                <span>10</span>
                <span>50</span>
                <span>90</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setDuration(p)}
                  aria-pressed={duration === p}
                  className={`rounded border px-3.5 py-1.5 font-display text-sm font-bold transition ${
                    duration === p
                      ? "border-neon-pink bg-neon-pink text-black"
                      : "border-white/15 text-zinc-300 hover:border-neon-pink/60"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Сводка */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs">
              <span className="font-display uppercase tracking-widest text-zinc-500">Профиль:</span>
              <span className="rounded border border-neon-cyan/40 px-2 py-1 text-neon-cyan">
                {selectedLocation?.emoji} {selectedLocation?.name}
              </span>
              {difficulty && (
                <span className={`rounded border border-white/20 px-2 py-1 ${DIFF_STYLE[difficulty].text}`}>
                  {DIFFICULTY_META[difficulty].emoji} {DIFFICULTY_META[difficulty].label}
                </span>
              )}
              <span className="rounded border border-neon-yellow/40 px-2 py-1 text-neon-yellow">
                🩹 {injuries.length === 0 ? "без ограничений" : `обходим: ${injuries.length}`}
              </span>
              {(spicy || isSonya) && (
                <span className="rounded border border-neon-pink/40 px-2 py-1 text-neon-pink">🌶 экстрим</span>
              )}
            </div>
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-neon-red/50 bg-neon-red/10 px-4 py-3 text-sm text-neon-red"
        >
          ⛔ {error}
        </p>
      )}

      {/* Навигация */}
      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0 || busy}
          className="rounded border border-white/15 px-5 py-3 font-display text-xs font-bold uppercase tracking-widest text-zinc-300 transition hover:border-neon-cyan hover:text-neon-cyan disabled:invisible"
        >
          ← Назад
        </button>
        <button
          type="button"
          onClick={next}
          disabled={!canNext || busy}
          className={`clip-cyber px-7 py-3.5 font-display text-sm font-black uppercase tracking-widest text-black transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-30 ${
            isLast ? "bg-neon-pink hover:brightness-110" : "bg-neon-cyan hover:brightness-110"
          }`}
        >
          {isLast ? "⚡ Сгенерировать хаос" : "Далее →"}
        </button>
      </div>

      {/* Оверлей генерации */}
      {busy && (
        <Portal>
          <div className="fixed inset-0 z-[90] grid place-items-center bg-void/90 p-6 backdrop-blur-md">
            <div className="w-full max-w-sm text-center">
              <p className="font-display text-4xl font-black uppercase text-white">
                <GlitchText hot>{isSonya ? "СОНЯ ДУМАЕТ" : "ГЕНЕРАЦИЯ"}</GlitchText>
              </p>
              <div className="relative mx-auto mt-6 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="scan-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-neon-cyan to-neon-pink" />
              </div>
              <p className="mt-5 font-display text-sm uppercase tracking-widest text-neon-cyan" aria-live="polite">
                {loadingLines[lineIdx % loadingLines.length]}
              </p>
            </div>
          </div>
        </Portal>
      )}
    </section>
  );
}
