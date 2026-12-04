import { createRng, type Rng } from "./rng";
import { GEAR_LABELS, HIDDEN_GEAR, type Difficulty, type Kind, type Metric, type Pattern, type Phase } from "./types";

/* ───────────────────────────── ТИПЫ ───────────────────────────── */

export interface CatalogExercise {
  id: number;
  slug: string;
  name: string;
  emoji: string;
  kind: Kind;
  pattern: Pattern;
  phases: Phase[];
  muscles: string;
  equipment: string[]; // any-of
  requires: string[]; // all-of
  stress: string[];
  level: number;
  metric: Metric;
  baseReps: number | null;
  baseSeconds: number | null;
  intensity: number;
  cue: string;
}

export interface GeneratedItem {
  position: number;
  phase: Phase;
  exerciseId: number;
  name: string;
  emoji: string;
  kind: Kind;
  metric: Metric;
  pattern: Pattern;
  muscles: string;
  cue: string;
  gear: string | null;
  sets: number;
  reps: number | null;
  seconds: number | null;
  restSeconds: number;
  loadHint: string | null;
  modifier: string | null;
  intensity: number;
  isBoss: boolean;
}

type Draft = Omit<GeneratedItem, "position">;

export interface GenerateInput {
  locationSlug: string;
  locationEquipment: string[];
  difficulty: Difficulty;
  injuries: string[];
  durationMin: number;
  spicy: boolean;
  seed: number;
}

export interface GeneratedWorkout {
  title: string;
  subtitle: string;
  estimatedMin: number;
  items: GeneratedItem[];
  warnings: string[];
}

interface Ctx {
  rng: Rng;
  difficulty: Difficulty;
  spicy: boolean;
  gear: Set<string>;
  short: boolean;
}

/* ─────────────────────── ПАРАМЕТРЫ СЛОЖНОСТИ ─────────────────────── */

type Tier = Exclude<Difficulty, "sonya">;

interface Profile {
  sets: number;
  rest: number;
  repScale: number;
  timeScale: number;
  /** Вес выбора упражнения уровня 1 / 2 / 3. 0 — запрещено. */
  levelWeight: [number, number, number];
  /** Шанс "перчинки" (модификатора) на упражнение. */
  modChance: number;
}

const PROFILES: Record<Tier, Profile> = {
  easy: { sets: 2, rest: 75, repScale: 0.8, timeScale: 0.8, levelWeight: [3, 1, 0], modChance: 0 },
  normal: { sets: 3, rest: 60, repScale: 1, timeScale: 1, levelWeight: [2, 3, 0.7], modChance: 0 },
  hard: { sets: 4, rest: 40, repScale: 1.2, timeScale: 1.2, levelWeight: [0.3, 2, 3], modChance: 0.5 },
};

/** Режим Сони: каждый раз случайные параметры для каждого упражнения. */
function profileFor(difficulty: Difficulty, rng: Rng): Profile {
  if (difficulty !== "sonya") return PROFILES[difficulty];
  return {
    sets: rng.int(2, 5),
    rest: rng.int(4, 18) * 5,
    repScale: 0.8 + rng.next() * 0.8,
    timeScale: 0.8 + rng.next() * 0.7,
    levelWeight: [1, 1.3, 1.3],
    modChance: 0.8,
  };
}

/** Базовые предпочтения по типу упражнения: если есть чем отягощаться — отягощаемся. */
const KIND_BASE: Record<Kind, number> = { weighted: 2, bodyweight: 1, cardio: 1, mobility: 1 };

const LOAD_HINTS: Record<Difficulty, string[]> = {
  easy: ["Вес лёгкий: в запасе 4–5 повторов (RPE 6/10). Разогрейся, а не убейся."],
  normal: ["Рабочий вес: в запасе 2 повтора (RPE 7–8/10). Последние повторы ощутимы."],
  hard: ["Тяжёлый вес: в запасе 0–1 повтор (RPE 9/10). Техника — святое, даже когда горит."],
  sonya: [
    "Вес выбери сам. Соня сказала «тяжело» — значит, тяжело.",
    "Бери вес, с которым последние три повтора — торг со вселенной.",
    "Вес такой, чтобы хотелось ругаться. Но по-доброму.",
  ],
};

/* ──────────────────────── ПЕРЧИНКИ (МОДИФИКАТОРЫ) ──────────────────────── */

interface Mod {
  text: string;
  maxIntensity?: number;
}

const REP_MODS: Mod[] = [
  { text: "Негатив 4 секунды: опускайся медленно, поднимайся быстро." },
  { text: "Пауза 2 секунды в самой тяжёлой точке." },
  { text: "Темп 3-1-1: три секунды вниз, секунда пауза, одна вверх." },
  { text: "Последний повтор каждого сета — самый красивый. Без халтуры." },
  { text: "Последний сет — до технического отказа (стоп за повтор до развала формы).", maxIntensity: 3 },
  { text: "Если чувствуешь себя героем — добавь 5 повторов в последнем сете.", maxIntensity: 3 },
];
const TIME_MODS: Mod[] = [
  { text: "Последние 10 секунд — на максимум." },
  { text: "Дыши носом всё время. Рот открывать нельзя." },
  { text: "Если можешь — добавь 10 секунд в последнем сете." },
];
const CARDIO_MODS: Mod[] = [
  { text: "Каждые 10 секунд — 3 секунды на максимальной скорости." },
  { text: "Последние 10 секунд — забудь про экономию сил." },
];
const BOSS_REPS = "👹 БОСС-СЕТ: в последнем подходе — максимум качественных повторов (AMRAP).";
const BOSS_TIME = "👹 БОСС-СЕТ: в последнем подходе держись до последнего, потом ещё 5 секунд.";

export function bossModifier(metric: Metric): string {
  return metric === "time" ? BOSS_TIME : BOSS_REPS;
}

function pickModifier(ex: CatalogExercise, rng: Rng): string {
  const pool = ex.metric === "time" ? TIME_MODS : ex.kind === "cardio" ? CARDIO_MODS : REP_MODS;
  const allowed = pool.filter((m) => (m.maxIntensity ?? 5) >= ex.intensity);
  return "🌶 " + rng.pick(allowed.length ? allowed : pool).text;
}

/* ───────────────────────── ФЛЕЙВОР-ТЕКСТЫ ───────────────────────── */

const TITLES: Record<Difficulty, string[]> = {
  easy: ["Мягкий ребут", "Тёплый старт", "Просыпаемся, нейросеть", "Режим «потихоньку»"],
  normal: ["Золотая середина.exe", "Потный баланс", "Стабильный перегрев", "Здоровое страдание"],
  hard: ["Мышцы.exe не отвечает", "Режим маньяка", "Горящий кремний", "Ядерный квадрицепс"],
  sonya: ["Соня так захотела", "Хаос по прихоти Сони", "Адский рандом", "Соня сказала «надо»"],
};

const SUBTITLES: Record<string, string[]> = {
  home: ["Соседи снизу скоро познакомятся с тобой лично.", "Диван остаётся без присмотра. Он переживёт."],
  gym: ["Зеркала сегодня увидят настоящего тебя.", "Железо не врёт — только ты сам."],
  street: ["Город — твоя тренажёрка. Прохожие — болельщики.", "Турник ждёт. Он никуда не торопится."],
  rooftop: ["Над тобой только небо и неоновые вывески.", "Ветер в лицо, потолок — стратосфера."],
  bunker: ["Снаружи апокалипсис, внутри — подходы.", "Бетон, тишина и полный контроль над болью."],
};

/* ───────────────────────── УТИЛИТЫ ───────────────────────── */

const SEC_PER_REP = 3.5;
const SETUP_SEC = 8;
const TRANSITION_SEC = 15;
const FLOW_TRANSITION_SEC = 10;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round5 = (v: number) => Math.round(v / 5) * 5;

function workSeconds(d: Pick<Draft, "metric" | "reps" | "seconds">): number {
  return d.metric === "time" ? (d.seconds ?? 30) : (d.reps ?? 10) * SEC_PER_REP + SETUP_SEC;
}

function isFlow(phase: Phase): boolean {
  return phase === "warmup" || phase === "cooldown";
}

function setCost(d: Draft): number {
  return workSeconds(d) + d.restSeconds;
}

function itemCost(d: Draft): number {
  return d.sets * setCost(d) + (isFlow(d.phase) ? FLOW_TRANSITION_SEC : TRANSITION_SEC);
}

/** Подходит ли упражнение: инвентарь локации + травмы пользователя. */
export function isAvailable(ex: CatalogExercise, gear: Set<string>, injuries: Set<string>): boolean {
  if (!ex.requires.every((r) => gear.has(r))) return false;
  if (!ex.equipment.some((e) => gear.has(e))) return false;
  if (ex.stress.some((s) => injuries.has(s))) return false;
  return true;
}

/** Человекочитаемое название инвентаря, который реально будет использован в этой локации. */
function gearLabel(ex: CatalogExercise, gear: Set<string>): string | null {
  const main = ex.equipment.find((e) => gear.has(e));
  const tags = [main, ...ex.requires].filter((t): t is string => !!t && !HIDDEN_GEAR.includes(t));
  const unique = Array.from(new Set(tags));
  return unique.length ? unique.map((t) => GEAR_LABELS[t] ?? t).join(" + ") : null;
}

/* ───────────────────────── СБОРКА ЭЛЕМЕНТА ───────────────────────── */

function buildItem(
  ex: CatalogExercise,
  phase: Phase,
  ctx: Ctx,
  override?: { sets?: number; rest?: number },
): Draft {
  const { rng, difficulty } = ctx;
  const prof = profileFor(difficulty, rng);
  const flow = isFlow(phase);

  let sets = 1;
  let rest = 0;
  if (phase === "main") {
    sets = override?.sets ?? prof.sets;
    rest = override?.rest ?? prof.rest;
    if (ctx.short) {
      if (override?.sets === undefined) sets = Math.max(2, sets - 1);
      if (override?.rest === undefined) rest = Math.max(15, round5(rest * 0.75));
    }
  } else if (phase === "finisher") {
    sets = override?.sets ?? (difficulty === "hard" ? 4 : 3);
    rest = override?.rest ?? (difficulty === "sonya" ? rng.int(2, 5) * 5 : difficulty === "hard" ? 15 : 25);
  }

  let reps: number | null = null;
  let seconds: number | null = null;
  if (ex.metric === "reps") {
    const base = ex.baseReps ?? 10;
    // Для тяжёлых упражнений с весом разброс повторов меньше: тут сложность в весе, а не в количестве.
    const scale = flow ? 1 : ex.kind === "weighted" ? 1 + (prof.repScale - 1) * 0.3 : prof.repScale;
    reps = clamp(Math.round(base * scale), 3, 40);
  } else {
    const base = ex.baseSeconds ?? 30;
    seconds = clamp(round5(base * (flow ? 1 : prof.timeScale)), 15, 90);
  }

  let modifier: string | null = null;
  if (!flow && ex.kind !== "mobility") {
    const chance = ctx.spicy ? Math.max(prof.modChance, 0.4) : prof.modChance;
    if (rng.chance(chance)) modifier = pickModifier(ex, rng);
  }

  const loadHint = ex.kind === "weighted" && !flow ? rng.pick(LOAD_HINTS[difficulty]) : null;

  return {
    phase,
    exerciseId: ex.id,
    name: ex.name,
    emoji: ex.emoji,
    kind: ex.kind,
    metric: ex.metric,
    pattern: ex.pattern,
    muscles: ex.muscles,
    cue: ex.cue,
    gear: gearLabel(ex, ctx.gear),
    sets,
    reps,
    seconds,
    restSeconds: rest,
    loadHint,
    modifier,
    intensity: ex.intensity,
    isBoss: false,
  };
}

/** Выбор упражнений разминки/заминки: один пульс-раисер сначала, потом мобилити. */
function pickFlow(
  phase: "warmup" | "cooldown",
  budget: number,
  pool: CatalogExercise[],
  ctx: Ctx,
  used: Set<string>,
): Draft[] {
  const cands = ctx.rng.shuffle(pool.filter((ex) => ex.phases.includes(phase) && !used.has(ex.slug)));
  const picks: Draft[] = [];
  let spent = 0;
  let tail: Draft | null = null;

  let ordered: CatalogExercise[];
  if (phase === "warmup") {
    const cardio = cands.filter((e) => e.kind === "cardio");
    const rest = cands.filter((e) => e.kind !== "cardio");
    ordered = [...cardio.slice(0, 1), ...rest, ...cardio.slice(1)];
  } else {
    // Дыхание — всегда последним и всегда в заминке («охлаждаем ядро»).
    const breathing = cands.find((e) => e.slug === "deep-breathing");
    if (breathing) {
      tail = buildItem(breathing, phase, ctx);
      spent += itemCost(tail);
      used.add(breathing.slug);
    }
    ordered = cands.filter((e) => e.slug !== "deep-breathing");
  }

  for (const ex of ordered) {
    if (picks.length >= 4) break;
    const draft = buildItem(ex, phase, ctx);
    const cost = itemCost(draft);
    if ((picks.length > 0 || tail) && spent + cost > budget) continue;
    picks.push(draft);
    spent += cost;
    used.add(ex.slug);
  }

  if (tail) picks.push(tail);
  return picks;
}

/* ───────────────────────── ГЕНЕРАЦИЯ ───────────────────────── */

export function generateWorkout(catalog: CatalogExercise[], input: GenerateInput): GeneratedWorkout {
  const rng = createRng(input.seed);
  const gear = new Set(input.locationEquipment);
  const injuries = new Set(input.injuries);
  const diff = input.difficulty;
  const prof = profileFor(diff, rng);
  const ctx: Ctx = { rng, difficulty: diff, spicy: input.spicy || diff === "sonya", gear, short: input.durationMin <= 15 };
  const pool = catalog.filter((ex) => isAvailable(ex, gear, injuries));
  const used = new Set<string>();
  const warnings: string[] = [];

  /* 1. Бюджет времени по фазам */
  const total = input.durationMin * 60;
  const warmupBudget = clamp(total * 0.1, 120, 420);
  const cooldownBudget = clamp(total * 0.08, 90, 300);
  let finisherBudget =
    diff === "hard"
      ? clamp(total * 0.12, 150, 420)
      : diff === "sonya"
        ? clamp(total * 0.15, 150, 480)
        : diff === "normal" && total >= 35 * 60
          ? 150
          : 0;
  const finisherPool = pool.filter((ex) => ex.phases.includes("finisher"));
  if (finisherPool.length === 0) finisherBudget = 0;
  const mainBudget = total - warmupBudget - cooldownBudget - finisherBudget;

  /* 2. Разминка и заминка */
  const warmup = pickFlow("warmup", warmupBudget, pool, ctx, used);
  const cooldown = pickFlow("cooldown", cooldownBudget, pool, ctx, used);

  /* 3. Основная часть */
  const mainPool = pool.filter((ex) => ex.phases.includes("main"));
  const levelW = (ex: CatalogExercise) => prof.levelWeight[clamp(ex.level, 1, 3) - 1];
  const kindCount: Record<string, number> = {};
  const main: Draft[] = [];

  const baseCycle: Pattern[] = ["legs", "push", "pull", "core", "cardio"];
  const rot = rng.int(0, 1);
  const cycle = [...baseCycle.slice(rot), ...baseCycle.slice(0, rot)];
  let cycleIdx = 0;
  let remaining = mainBudget;
  let misses = 0;
  let guard = 0;

  while (remaining > 70 && main.length < 12 && misses < 8 && guard++ < 80) {
    let cands = mainPool.filter((ex) => !used.has(ex.slug));
    if (diff !== "sonya") {
      const pattern = cycle[cycleIdx++ % cycle.length];
      cands = cands.filter((ex) => ex.pattern === pattern);
    }
    // Разнообразие: чем больше уже выбрано упражнений этого типа, тем меньше шанс ещё одного.
    const ex = rng.weighted(cands, (e) => (levelW(e) * KIND_BASE[e.kind]) / (1 + (kindCount[e.kind] ?? 0) * 0.35));
    if (!ex) {
      misses++;
      continue;
    }
    const draft = buildItem(ex, "main", ctx);
    let cost = itemCost(draft);
    // Одно упражнение не должно съедать больше трети основной части — иначе пропадает разнообразие.
    const maxCost = Math.max(170, mainBudget * 0.34);
    const limit = Math.min(remaining, maxCost);
    while (cost > limit && draft.sets > 2) {
      draft.sets--;
      cost = itemCost(draft);
    }
    // Крайняя мера: если не помещается даже в 2 подхода, а это первое упражнение — оставляем один.
    while (main.length === 0 && cost > remaining && draft.sets > 1) {
      draft.sets--;
      cost = itemCost(draft);
    }
    if (cost > remaining) {
      misses++;
      continue;
    }
    main.push(draft);
    used.add(ex.slug);
    kindCount[ex.kind] = (kindCount[ex.kind] ?? 0) + 1;
    remaining -= cost;
  }

  // Добиваем остаток времени дополнительными подходами (максимум 5 на упражнение).
  let fillGuard = 0;
  let fi = 0;
  while (main.length > 0 && remaining >= 45 && fillGuard++ < 40) {
    const it = main[fi++ % main.length];
    const extra = setCost(it);
    if (it.sets < 5 && extra <= remaining) {
      it.sets++;
      remaining -= extra;
    }
  }

  /* 4. Финишер */
  const finisher: Draft[] = [];
  if (finisherBudget > 0) {
    let left = finisherBudget;
    let tries = 0;
    while (left > 60 && finisher.length < 3 && tries++ < 10) {
      const cands = finisherPool.filter((ex) => !used.has(ex.slug));
      const ex = rng.weighted(cands, levelW);
      if (!ex) break;
      const draft = buildItem(ex, "finisher", ctx);
      while (itemCost(draft) > left && draft.sets > 2) draft.sets--;
      const cost = itemCost(draft);
      if (cost > left + 30) continue;
      finisher.push(draft);
      used.add(ex.slug);
      left -= cost;
    }
  }

  /* 5. Боссы (hard — один, Соня — один или два) */
  const bossable = [...main, ...finisher].filter((d) => d.intensity >= 3);
  const bossCount = diff === "hard" ? 1 : diff === "sonya" ? rng.int(1, 2) : 0;
  if (bossCount > 0 && bossable.length > 0) {
    const chosen =
      diff === "hard"
        ? [bossable.reduce((a, b) => (b.intensity >= a.intensity ? b : a))]
        : rng.shuffle(bossable).slice(0, bossCount);
    for (const d of chosen) {
      d.isBoss = true;
      d.modifier = bossModifier(d.metric);
    }
  }

  /* 6. Итог */
  const ordered: Draft[] = [...warmup, ...main, ...finisher, ...cooldown];
  const items: GeneratedItem[] = ordered.map((d, i) => ({ ...d, position: i + 1 }));
  const estimatedMin = Math.round(ordered.reduce((s, d) => s + itemCost(d), 0) / 60);

  const baseTitle = rng.pick(TITLES[diff]);
  const title = diff === "sonya" ? `${baseTitle} #${(input.seed % 900) + 100}` : baseTitle;
  const subtitleBase = rng.pick(SUBTITLES[input.locationSlug] ?? SUBTITLES.home);

  if (main.length === 0 || estimatedMin < Math.round(input.durationMin * 0.8)) {
    warnings.push(
      `С такими ограничениями и инвентарём безопасных упражнений хватило примерно на ${estimatedMin} из ${input.durationMin} мин. Попробуй другую локацию или убери часть ограничений.`,
    );
  }

  if (injuries.size > 0 && diff !== "easy") {
    warnings.push(
      "Упражнения, нагружающие больные зоны, исключены. Экстрим — только там, где ничего не болит. Болит острой болью — остановись.",
    );
  }

  return { title, subtitle: subtitleBase, estimatedMin, items, warnings };
}

/* ───────────────────────── ЗАМЕНА УПРАЖНЕНИЯ ───────────────────────── */

export interface SwapInput {
  locationEquipment: string[];
  injuries: string[];
  difficulty: Difficulty;
  spicy: boolean;
  seed: number;
  current: { phase: Phase; pattern: Pattern; kind: Kind; sets: number; restSeconds: number };
  usedExerciseIds: number[];
}

/** Подбирает альтернативу того же паттерна и фазы, сохраняя подходы и отдых. */
export function swapExercise(catalog: CatalogExercise[], input: SwapInput): Draft | null {
  const rng = createRng(input.seed);
  const gear = new Set(input.locationEquipment);
  const injuries = new Set(input.injuries);
  const used = new Set(input.usedExerciseIds);
  const ctx: Ctx = {
    rng,
    difficulty: input.difficulty,
    spicy: input.spicy || input.difficulty === "sonya",
    gear,
    short: false,
  };
  const { phase, pattern, kind } = input.current;
  const prof = profileFor(input.difficulty, rng);

  const base = catalog.filter(
    (ex) => isAvailable(ex, gear, injuries) && ex.phases.includes(phase) && !used.has(ex.id),
  );
  const samePattern = base.filter((ex) => ex.pattern === pattern);
  const pool = samePattern.length > 0 ? samePattern : base.filter((ex) => ex.kind === kind);
  const ex = rng.weighted(pool, (e) => prof.levelWeight[clamp(e.level, 1, 3) - 1]) ?? null;
  if (!ex) return null;

  return buildItem(ex, phase, ctx, {
    sets: input.current.sets,
    rest: input.current.restSeconds,
  });
}
