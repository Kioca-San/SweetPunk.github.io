// Общие типы и справочники — используются и на сервере, и на клиенте.

export const DIFFICULTIES = ["easy", "normal", "hard", "sonya"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const LOCATION_SLUGS = ["home", "gym", "street", "rooftop", "bunker"] as const;
export type LocationSlug = (typeof LOCATION_SLUGS)[number];

export const INJURY_ZONES = [
  { slug: "neck", label: "Шея", emoji: "🦒" },
  { slug: "shoulders", label: "Плечи", emoji: "🤷" },
  { slug: "elbows", label: "Локти", emoji: "💪" },
  { slug: "wrists", label: "Запястья", emoji: "🤲" },
  { slug: "back", label: "Спина", emoji: "🦴" },
  { slug: "hips", label: "Таз / бёдра", emoji: "🍑" },
  { slug: "knees", label: "Колени", emoji: "🦵" },
  { slug: "ankles", label: "Голеностоп", emoji: "🦶" },
] as const;
export type InjuryZone = (typeof INJURY_ZONES)[number]["slug"];
export const INJURY_SLUGS: string[] = INJURY_ZONES.map((z) => z.slug);

export type Phase = "warmup" | "main" | "finisher" | "cooldown";
export type Kind = "weighted" | "bodyweight" | "cardio" | "mobility";
export type Metric = "reps" | "time";
export type Pattern = "legs" | "push" | "pull" | "core" | "cardio" | "mobility";

export const PHASE_ORDER: Phase[] = ["warmup", "main", "finisher", "cooldown"];

export const PHASE_META: Record<Phase, { label: string; emoji: string; hint: string }> = {
  warmup: { label: "Загрузка системы", emoji: "🔌", hint: "Разминка" },
  main: { label: "Основной взлом", emoji: "⚡", hint: "Основная часть" },
  finisher: { label: "Финальный босс", emoji: "👹", hint: "Финишер" },
  cooldown: { label: "Охлаждение ядра", emoji: "🧊", hint: "Заминка" },
};

export const KIND_META: Record<Kind, { label: string; color: string }> = {
  weighted: { label: "С весом", color: "text-neon-yellow border-neon-yellow/50" },
  bodyweight: { label: "Свой вес", color: "text-neon-cyan border-neon-cyan/50" },
  cardio: { label: "Кардио", color: "text-neon-pink border-neon-pink/50" },
  mobility: { label: "Мобилити", color: "text-neon-lime border-neon-lime/50" },
};

export const DIFFICULTY_META: Record<Difficulty, { label: string; emoji: string; tagline: string }> = {
  easy: { label: "Легко", emoji: "🟢", tagline: "Для тех, кто только проснулся" },
  normal: { label: "Нормально", emoji: "🟡", tagline: "Золотая середина. Потеем." },
  hard: { label: "Сложно", emoji: "🔴", tagline: "Для маньяков. Мышцы горят." },
  sonya: { label: "Режим Сони", emoji: "🟣", tagline: "Рандомный адский микс — потому что мне так захотелось" },
};

export const GEAR_LABELS: Record<string, string> = {
  bodyweight: "Своё тело",
  headroom: "Высокий потолок",
  mat: "Коврик",
  dumbbells: "Гантели",
  chair: "Стул",
  backpack: "Рюкзак с грузом",
  wall: "Стена",
  towel: "Полотенце",
  barbell: "Штанга",
  bench: "Скамья",
  cable: "Блоки / кроссовер",
  leg_press: "Жим ногами",
  pullup_bar: "Турник",
  kettlebell: "Гиря",
  treadmill: "Беговая дорожка",
  rower: "Гребной тренажёр",
  bike: "Велотренажёр",
  box: "Плио-бокс",
  battle_rope: "Канаты",
  dip_bars: "Брусья",
  stairs: "Лестница",
  run_space: "Место для бега",
  block: "Бетонный уступ",
  pipe: "Труба / перекладина",
  crate: "Ящик с грузом",
};

/** Теги, которые не показываем как «инвентарь» пользователю. */
export const HIDDEN_GEAR = ["bodyweight", "headroom"];

export interface CreateWorkoutInput {
  clientId: string;
  locationSlug: string;
  difficulty: Difficulty;
  injuries: string[];
  durationMin: number;
  spicy: boolean;
}

export interface LocationDTO {
  slug: string;
  name: string;
  emoji: string;
  tagline: string;
  description: string;
  equipment: string[];
  safetyNote: string | null;
}

export interface WorkoutItemDTO {
  id: number;
  position: number;
  phase: Phase;
  exerciseId: number | null;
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
  completedSets: number;
}

export interface WorkoutDTO {
  id: string;
  title: string;
  subtitle: string;
  locationSlug: string;
  locationName: string;
  locationEmoji: string;
  difficulty: Difficulty;
  durationMin: number;
  estimatedMin: number;
  injuries: string[];
  spicy: boolean;
  seed: number;
  warnings: string[];
  status: "active" | "done";
  elapsedSeconds: number;
  createdAt: string;
  completedAt: string | null;
  items: WorkoutItemDTO[];
}

export interface HistoryEntryDTO {
  id: string;
  title: string;
  locationSlug: string;
  locationName: string;
  locationEmoji: string;
  difficulty: Difficulty;
  durationMin: number;
  injuries: string[];
  spicy: boolean;
  status: "active" | "done";
  elapsedSeconds: number;
  totalSets: number;
  doneSets: number;
  createdAt: string;
  completedAt: string | null;
}

export interface HistoryResponse {
  entries: HistoryEntryDTO[];
  totals: { completed: number; minutes: number };
}
