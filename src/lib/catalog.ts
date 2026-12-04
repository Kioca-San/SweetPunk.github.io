import type { Kind, Metric, Pattern, Phase } from "./types";

export interface LocationSeed {
  slug: string;
  name: string;
  emoji: string;
  tagline: string;
  description: string;
  equipment: string[];
  safetyNote: string | null;
  sortOrder: number;
}

export interface ExerciseSeed {
  slug: string;
  name: string;
  emoji: string;
  kind: Kind;
  pattern: Pattern;
  phases: Phase[];
  muscles: string;
  equipment: string[];
  requires: string[];
  stress: string[];
  level: number;
  metric: Metric;
  baseReps: number | null;
  baseSeconds: number | null;
  intensity: number;
  cue: string;
}

/* ───────────────────────────── ЛОКАЦИИ ───────────────────────────── */

export const LOCATION_SEED: LocationSeed[] = [
  {
    slug: "home",
    name: "Дом",
    emoji: "🏠",
    tagline: "Диван смотрит осуждающе",
    description: "Коврик, пара гантелей, стул и стена. Хватит, чтобы устроить себе маленький апокалипсис.",
    equipment: ["bodyweight", "headroom", "mat", "dumbbells", "chair", "backpack", "wall", "towel"],
    safetyNote: null,
    sortOrder: 1,
  },
  {
    slug: "gym",
    name: "Зал",
    emoji: "🏋️",
    tagline: "Железо, зеркала и чужой пот",
    description: "Полный арсенал: штанги, блоки, тренажёры. Выбирай оружие.",
    equipment: [
      "bodyweight", "headroom", "mat", "dumbbells", "barbell", "bench", "cable", "leg_press",
      "pullup_bar", "kettlebell", "treadmill", "rower", "bike", "box", "battle_rope", "wall",
    ],
    safetyNote: "Со штангой и тяжёлыми весами — страховка или стойки с упорами.",
    sortOrder: 2,
  },
  {
    slug: "street",
    name: "Улица",
    emoji: "🌆",
    tagline: "Турник, лавка и косые взгляды",
    description: "Турники, брусья, лавки, лестницы и целый город вместо тренажёрки.",
    equipment: [
      "bodyweight", "headroom", "pullup_bar", "dip_bars", "bench", "stairs", "wall", "backpack",
      "run_space", "block",
    ],
    safetyNote: "Проверь турник и брусья на прочность до того, как повиснешь на них всем весом.",
    sortOrder: 3,
  },
  {
    slug: "rooftop",
    name: "Крыша небоскрёба",
    emoji: "🌃",
    tagline: "Ветер, высота, неон города",
    description: "Бетон, пожарная лестница, трубы и бесконечный киберпанк-горизонт.",
    equipment: ["bodyweight", "headroom", "backpack", "stairs", "block", "pipe", "wall", "run_space"],
    safetyNote:
      "Держись минимум в 3 метрах от края. Никаких прыжков у парапета, на мокром бетоне и при сильном ветре.",
    sortOrder: 4,
  },
  {
    slug: "bunker",
    name: "Бункер",
    emoji: "☢️",
    tagline: "Бетон, ящики, конец света",
    description: "Низкий потолок, ящики с припасами вместо гирь, трубы вместо турника.",
    equipment: ["bodyweight", "mat", "crate", "pipe", "wall", "run_space", "backpack"],
    safetyNote: "Потолок низкий — мы вычеркнули прыжки и жимы над головой на пределе. Береги голову.",
    sortOrder: 5,
  },
];

/* ──────────────────────────── УПРАЖНЕНИЯ ──────────────────────────── */

type Row = readonly [
  slug: string,
  name: string,
  emoji: string,
  kind: Kind,
  pattern: Pattern,
  phases: Phase[],
  equipment: string[],
  stress: string[],
  level: number,
  metric: Metric,
  amount: number, // повторы или секунды (по metric) на уровне "Нормально"
  intensity: number,
  muscles: string,
  cue: string,
  requires?: string[],
];

const BW = ["bodyweight"];
const W: Phase[] = ["warmup"];
const WF: Phase[] = ["warmup", "finisher"];
const WC: Phase[] = ["warmup", "cooldown"];
const M: Phase[] = ["main"];
const MF: Phase[] = ["main", "finisher"];
const C: Phase[] = ["cooldown"];
const HEAD = ["headroom"];

const ROWS: Row[] = [
  /* ── РАЗМИНКА ── */
  ["march-in-place", "Марш на месте", "🚶", "cardio", "cardio", W, BW, [], 1, "time", 45, 1, "Пульс, икры", "Колени вверх на комфортную высоту, руки работают."],
  ["jumping-jacks", "Прыжки «звезда»", "🌟", "cardio", "cardio", W, BW, ["knees", "ankles"], 1, "time", 40, 2, "Всё тело", "Мягко приземляйся на носки, дыши ровно."],
  ["high-knees", "Высокие колени", "🏃", "cardio", "cardio", WF, BW, ["knees", "ankles"], 1, "time", 30, 3, "Бёдра, кор, пульс", "Колени к уровню таза, корпус ровный."],
  ["shadow-boxing", "Бой с тенью", "🥊", "cardio", "cardio", WF, BW, ["shoulders"], 1, "time", 45, 2, "Плечи, кор, пульс", "Лёгкие сочные удары, вес на носках."],
  ["arm-circles", "Круги руками", "🌀", "mobility", "mobility", W, BW, ["shoulders"], 1, "time", 30, 1, "Плечевой пояс", "Начни с малых кругов, постепенно расширяй."],
  ["hip-circles", "Круги тазом", "🌪️", "mobility", "mobility", W, BW, [], 1, "time", 30, 1, "Тазобедренные суставы", "Большие плавные круги, колени чуть согнуты."],
  ["cat-cow", "Кошка-корова", "🐈", "mobility", "mobility", WC, BW, ["wrists"], 1, "time", 40, 1, "Позвоночник", "На вдохе прогиб, на выдохе округляй спину."],
  ["inchworm", "Гусеница", "🐛", "mobility", "mobility", W, BW, ["wrists", "shoulders"], 1, "reps", 6, 2, "Задняя цепь, плечи", "Дойди руками до упора лёжа, шагами вернись назад."],
  ["leg-swings", "Махи ногами", "🦿", "mobility", "mobility", W, BW, ["hips"], 1, "time", 40, 1, "Бёдра, подколенные", "Держись за опору, амплитуда растёт постепенно."],
  ["torso-twists", "Повороты корпуса стоя", "🔄", "mobility", "mobility", W, BW, ["back"], 1, "time", 30, 1, "Корпус, поясница", "Таз смотрит вперёд, крутится грудной отдел."],
  ["worlds-greatest-stretch", "Выпад с поворотом", "🤸", "mobility", "mobility", W, BW, ["knees", "hips"], 1, "reps", 6, 2, "Бёдра, грудной отдел", "Шаг вперёд, рука к полу, раскрой грудь к потолку."],
  ["neck-rolls", "Наклоны головы", "🙆", "mobility", "mobility", WC, BW, ["neck"], 1, "time", 30, 1, "Шея", "Очень плавно, без рывков и кругов на полную."],

  /* ── ЗАМИНКА ── */
  ["deep-breathing", "Дыхание 4-7-8", "🌬️", "mobility", "mobility", C, BW, [], 1, "time", 60, 1, "Нервная система", "Вдох 4 сек, задержка 7, выдох 8. Пульс вниз, вайб вверх."],
  ["childs-pose", "Поза ребёнка", "🧘", "mobility", "mobility", C, BW, ["knees"], 1, "time", 45, 1, "Спина, плечи", "Таз к пяткам, руки вытянуты, дыши в поясницу."],
  ["hamstring-stretch", "Растяжка задней поверхности бедра", "🦵", "mobility", "mobility", C, BW, ["back"], 1, "time", 40, 1, "Подколенные сухожилия", "Спина прямая, тянись грудью к ноге."],
  ["quad-stretch", "Растяжка квадрицепса", "🏹", "mobility", "mobility", C, BW, ["knees"], 1, "time", 40, 1, "Квадрицепсы", "Колени вместе, таз чуть вперёд."],
  ["chest-stretch", "Растяжка груди у стены", "🧱", "mobility", "mobility", C, ["wall"], ["shoulders"], 1, "time", 40, 1, "Грудные", "Рука на стене, медленно развернись от неё."],
  ["figure-four", "Растяжка «четвёрка»", "4️⃣", "mobility", "mobility", C, BW, ["hips"], 1, "time", 45, 1, "Ягодицы, грушевидная", "Лодыжка на колено, подтяни ногу к себе."],
  ["shoulder-cross", "Растяжка плеча", "🙅", "mobility", "mobility", C, BW, ["shoulders"], 1, "time", 30, 1, "Задняя дельта", "Рука поперёк груди, мягко придерживай локоть."],
  ["supine-twist", "Скрутка лёжа", "🌀", "mobility", "mobility", C, BW, ["back"], 1, "time", 40, 1, "Поясница, корпус", "Колени в сторону, плечи прижаты к полу."],
  ["calf-stretch", "Растяжка икр у стены", "🦶", "mobility", "mobility", C, ["wall"], ["ankles"], 1, "time", 40, 1, "Икры", "Пятка в пол, колено прямое, наклон к стене."],

  /* ── НОГИ ── */
  ["air-squat", "Приседания", "🦵", "bodyweight", "legs", M, BW, ["knees"], 1, "reps", 15, 2, "Квадрицепсы, ягодицы", "Колени по носкам, грудь вверх, глубина — по комфорту."],
  ["reverse-lunge", "Обратные выпады", "🏃", "bodyweight", "legs", M, BW, ["knees"], 1, "reps", 12, 2, "Ягодицы, квадрицепсы", "Шаг назад, корпус ровно, колено не бьёт в пол."],
  ["cossack-squat", "Казачьи приседания", "💃", "bodyweight", "legs", M, BW, ["knees", "hips"], 2, "reps", 10, 3, "Приводящие, ягодицы", "Сядь на одну ногу, вторая прямая, носок вверх."],
  ["jump-squat", "Прыжковые приседания", "🚀", "bodyweight", "legs", MF, BW, ["knees", "ankles"], 3, "reps", 12, 4, "Ноги, взрывная сила", "Мягкое приземление, сразу в следующий присед.", HEAD],
  ["bulgarian-split-squat", "Болгарские сплит-приседы", "🇧🇬", "bodyweight", "legs", M, ["bench", "chair", "block", "stairs", "crate"], ["knees", "hips"], 3, "reps", 10, 4, "Квадрицепсы, ягодицы", "Задняя нога на опоре, корпус чуть вперёд."],
  ["glute-bridge", "Ягодичный мостик", "🌉", "bodyweight", "legs", M, BW, [], 1, "reps", 15, 1, "Ягодицы, задняя цепь", "Пауза наверху, сожми ягодицы, рёбра вниз."],
  ["single-leg-bridge", "Мостик на одной ноге", "🦩", "bodyweight", "legs", M, BW, [], 2, "reps", 10, 2, "Ягодицы, подколенные", "Таз ровно, не заваливайся на сторону."],
  ["wall-sit", "Стульчик у стены", "🪑", "bodyweight", "legs", M, ["wall"], ["knees"], 1, "time", 40, 3, "Квадрицепсы", "Колени под 90°, спина прижата к стене."],
  ["calf-raises", "Подъёмы на носки", "🦶", "bodyweight", "legs", M, BW, ["ankles"], 1, "reps", 20, 1, "Икры", "Максимальная амплитуда, пауза наверху."],
  ["step-up", "Зашагивания на уступ", "🪜", "bodyweight", "legs", M, ["bench", "box", "block", "stairs", "crate"], ["knees"], 1, "reps", 12, 2, "Ягодицы, квадрицепсы", "Толкайся пяткой опорной ноги, без прыжков."],
  ["goblet-squat", "Присед с грузом у груди", "🏆", "weighted", "legs", M, ["dumbbells", "kettlebell", "crate", "backpack"], ["knees"], 1, "reps", 12, 3, "Квадрицепсы, ягодицы, кор", "Груз прижат к груди, локти внутри коленей."],
  ["weighted-lunge", "Выпады с грузом", "🗡️", "weighted", "legs", M, ["dumbbells", "kettlebell"], ["knees", "hips"], 2, "reps", 12, 3, "Ягодицы, квадрицепсы", "Груз в руках по бокам, шаг широкий и уверенный."],
  ["rdl", "Румынская тяга", "🏗️", "weighted", "legs", M, ["dumbbells", "kettlebell", "barbell", "crate", "backpack"], ["back", "hips"], 2, "reps", 10, 3, "Подколенные, ягодицы", "Таз назад, спина прямая, груз скользит по ногам."],
  ["kb-swing", "Махи гирей", "🔔", "weighted", "legs", MF, ["kettlebell"], ["back", "shoulders"], 2, "reps", 15, 4, "Ягодицы, задняя цепь", "Это взрыв тазом, а не подъём руками."],
  ["leg-press", "Жим ногами", "🛷", "weighted", "legs", M, ["leg_press"], ["knees"], 1, "reps", 12, 3, "Квадрицепсы, ягодицы", "Поясница прижата, колени не схлопываются."],
  ["back-squat", "Присед со штангой", "👑", "weighted", "legs", M, ["barbell"], ["knees", "back"], 3, "reps", 8, 5, "Ноги, кор", "Вдох, корпус в корсет, вниз под контролем."],
  ["deadlift", "Становая тяга", "☠️", "weighted", "legs", M, ["barbell"], ["back", "hips"], 3, "reps", 6, 5, "Задняя цепь целиком", "Штанга у голеней, спина ровная, толкай пол."],
  ["thruster", "Трастеры", "🌋", "weighted", "legs", MF, ["dumbbells", "kettlebell"], ["knees", "shoulders", "back"], 3, "reps", 10, 5, "Всё тело", "Присед и сразу взрывной жим вверх.", HEAD],
  ["sumo-squat-load", "Плие-присед с грузом", "🦀", "weighted", "legs", M, ["dumbbells", "kettlebell", "crate", "backpack"], ["knees", "hips"], 1, "reps", 12, 3, "Приводящие, ягодицы", "Ноги широко, носки в стороны, груз между ног."],
  ["box-jump", "Прыжки на уступ", "📦", "bodyweight", "legs", MF, ["box", "block"], ["knees", "ankles"], 3, "reps", 8, 4, "Взрывная сила ног", "Прыжок двумя ногами, мягко встань и сойди шагом.", HEAD],

  /* ── ТОЛЧОК ── */
  ["push-up", "Отжимания", "🫸", "bodyweight", "push", M, BW, ["wrists", "shoulders"], 2, "reps", 12, 3, "Грудь, трицепс, плечи", "Тело — доска, локти под 45°."],
  ["knee-push-up", "Отжимания с колен", "🙇", "bodyweight", "push", M, BW, ["wrists"], 1, "reps", 12, 2, "Грудь, трицепс", "Линия от колен до головы прямая."],
  ["wall-push-up", "Отжимания от стены", "🧱", "bodyweight", "push", M, ["wall"], ["shoulders"], 1, "reps", 15, 1, "Грудь, плечи", "Чем дальше ноги от стены, тем тяжелее."],
  ["incline-push-up", "Отжимания с опорой", "📐", "bodyweight", "push", M, ["bench", "chair", "block", "stairs", "crate"], ["wrists", "shoulders"], 1, "reps", 12, 2, "Грудь, трицепс", "Руки на опоре, корпус прямой."],
  ["decline-push-up", "Отжимания ноги на возвышении", "📉", "bodyweight", "push", M, ["bench", "chair", "block", "stairs", "crate"], ["wrists", "shoulders", "neck"], 3, "reps", 10, 4, "Верх груди, плечи", "Ноги на опоре, лопатки не проваливай."],
  ["diamond-push-up", "Алмазные отжимания", "💎", "bodyweight", "push", M, BW, ["wrists", "elbows", "shoulders"], 3, "reps", 10, 4, "Трицепс, грудь", "Ладони ромбом под грудью, локти вдоль корпуса."],
  ["pike-push-up", "Пайк-отжимания", "🔺", "bodyweight", "push", M, BW, ["shoulders", "wrists", "neck"], 2, "reps", 10, 3, "Плечи, трицепс", "Таз вверх, голова между рук, жми вертикально."],
  ["archer-push-up", "Отжимания «лучник»", "🏹", "bodyweight", "push", M, BW, ["wrists", "shoulders", "elbows"], 3, "reps", 8, 4, "Грудь, плечо, кор", "Вес на одну руку, вторая почти прямая."],
  ["clap-push-up", "Отжимания с хлопком", "👏", "bodyweight", "push", MF, BW, ["wrists", "shoulders", "elbows"], 3, "reps", 6, 5, "Грудь, взрывная сила", "Оттолкнись мощно, мягко встреть пол.", HEAD],
  ["bench-dips", "Обратные отжимания", "🛋️", "bodyweight", "push", M, ["bench", "chair", "block", "stairs"], ["shoulders", "wrists", "elbows"], 2, "reps", 12, 3, "Трицепс", "Спина близко к опоре, плечи вниз."],
  ["bar-dips", "Отжимания на брусьях", "🏛️", "bodyweight", "push", M, ["dip_bars"], ["shoulders", "elbows"], 3, "reps", 10, 4, "Грудь, трицепс", "Плечи вниз от ушей, глубина без боли."],
  ["db-floor-press", "Жим гантелей лёжа на полу", "🛏️", "weighted", "push", M, ["dumbbells"], ["shoulders"], 1, "reps", 12, 2, "Грудь, трицепс", "Локти касаются пола, жми по дуге вверх."],
  ["db-bench-press", "Жим гантелей на скамье", "🏋️", "weighted", "push", M, ["dumbbells"], ["shoulders"], 2, "reps", 10, 3, "Грудь, плечи", "Лопатки сведены, ноги упираются в пол.", ["bench"]],
  ["bb-bench-press", "Жим штанги лёжа", "💥", "weighted", "push", M, ["barbell"], ["shoulders", "wrists", "elbows"], 3, "reps", 8, 5, "Грудь, трицепс", "Лопатки вместе, штангу опускай к низу груди.", ["bench"]],
  ["overhead-press", "Жим над головой", "🙌", "weighted", "push", M, ["dumbbells", "kettlebell", "crate", "barbell"], ["shoulders", "back", "neck"], 2, "reps", 10, 3, "Плечи, трицепс", "Рёбра вниз, ягодицы сжаты, голову убери от груза."],
  ["cable-fly", "Сведение рук в кроссовере", "🦅", "weighted", "push", M, ["cable"], ["shoulders"], 2, "reps", 12, 2, "Грудь", "Локти слегка согнуты, чувствуй растяжение."],
  ["lateral-raise", "Махи гантелями в стороны", "🕊️", "weighted", "push", M, ["dumbbells"], ["shoulders"], 1, "reps", 12, 2, "Средняя дельта", "Локти чуть выше кистей, без раскачки."],
  ["triceps-extension", "Разгибание рук с грузом", "🦾", "weighted", "push", M, ["dumbbells", "kettlebell"], ["elbows"], 1, "reps", 12, 2, "Трицепс", "Локти смотрят вверх и не разъезжаются."],
  ["loaded-push-up", "Отжимания с рюкзаком", "🎒", "weighted", "push", M, ["backpack"], ["wrists", "shoulders"], 3, "reps", 10, 4, "Грудь, плечи, трицепс", "Рюкзак плотно на лопатках, корпус — доска."],

  /* ── ТЯГА ── */
  ["pull-up", "Подтягивания", "🧗", "bodyweight", "pull", M, ["pullup_bar", "pipe"], ["shoulders", "elbows"], 3, "reps", 6, 5, "Спина, бицепс", "Тяни локти к рёбрам, подбородок над перекладиной."],
  ["chin-up", "Подтягивания обратным хватом", "🔝", "bodyweight", "pull", M, ["pullup_bar", "pipe"], ["elbows", "shoulders"], 3, "reps", 6, 4, "Бицепс, широчайшие", "Хват на ширине плеч, грудь к перекладине."],
  ["negative-pull-up", "Негативные подтягивания", "⏬", "bodyweight", "pull", M, ["pullup_bar", "pipe"], ["shoulders", "elbows"], 2, "reps", 5, 4, "Спина, бицепс", "Запрыгни наверх и опускайся 5 секунд."],
  ["inverted-row", "Австралийские подтягивания", "🇦🇺", "bodyweight", "pull", M, ["pipe", "dip_bars"], ["shoulders", "elbows"], 2, "reps", 10, 3, "Спина, бицепс", "Найди низкую перекладину. Тело — прямая линия."],
  ["dead-hang", "Вис на перекладине", "🦥", "bodyweight", "pull", M, ["pullup_bar", "pipe"], ["shoulders"], 1, "time", 30, 2, "Хват, плечевой пояс", "Плечи активны, не провисай в суставах."],
  ["db-row", "Тяга гантели одной рукой", "🚣", "weighted", "pull", M, ["dumbbells", "kettlebell"], ["back"], 1, "reps", 12, 2, "Широчайшие, ромбовидные", "Свободная рука на опоре, локоть к бедру."],
  ["bb-row", "Тяга штанги в наклоне", "🏴‍☠️", "weighted", "pull", M, ["barbell"], ["back"], 3, "reps", 8, 4, "Спина, задняя дельта", "Корпус под 45°, тяни к поясу."],
  ["lat-pulldown", "Тяга верхнего блока", "⬇️", "weighted", "pull", M, ["cable"], ["shoulders"], 1, "reps", 12, 2, "Широчайшие", "Тяни к верху груди, не раскачивайся."],
  ["seated-row", "Тяга нижнего блока", "🚤", "weighted", "pull", M, ["cable"], ["back"], 1, "reps", 12, 2, "Середина спины", "Грудь вперёд, лопатки сводятся."],
  ["face-pull", "Тяга к лицу", "🎯", "weighted", "pull", M, ["cable"], ["shoulders"], 1, "reps", 15, 1, "Задняя дельта, ротаторы", "Локти высоко, тяни к лбу."],
  ["load-row", "Тяга груза в наклоне", "📦", "weighted", "pull", M, ["crate", "backpack"], ["back"], 2, "reps", 12, 3, "Спина, бицепс", "Хват за ящик или рюкзак, спина ровная."],
  ["superman", "Супермен", "🦸", "bodyweight", "pull", M, BW, ["back", "neck"], 1, "reps", 12, 1, "Разгибатели спины", "Подъём плавный, взгляд в пол."],
  ["reverse-snow-angel", "Снежный ангел лёжа", "😇", "bodyweight", "pull", M, BW, ["shoulders", "back"], 1, "reps", 12, 1, "Задняя дельта, трапеции", "Лёжа на животе, руки дугой от бёдер к голове."],
  ["db-curl", "Сгибания рук с гантелями", "💪", "weighted", "pull", M, ["dumbbells"], ["elbows"], 1, "reps", 12, 1, "Бицепс", "Локти прижаты, без читинга корпусом."],
  ["rear-delt-fly", "Разведения в наклоне", "🪽", "weighted", "pull", M, ["dumbbells"], ["shoulders", "back"], 1, "reps", 12, 1, "Задняя дельта", "Лёгкий вес, ведёшь локтями, а не кистями."],

  /* ── КОР ── */
  ["plank", "Планка", "📏", "bodyweight", "core", M, BW, ["shoulders"], 1, "time", 40, 2, "Кор, плечи", "Ягодицы сжаты, таз не проваливай."],
  ["side-plank", "Боковая планка", "↗️", "bodyweight", "core", M, BW, ["shoulders"], 2, "time", 30, 3, "Косые мышцы", "Тело в линию от пяток до макушки."],
  ["dead-bug", "Дохлый жук", "🪲", "bodyweight", "core", M, BW, [], 1, "reps", 12, 1, "Глубокий кор", "Поясница прижата к полу, движения медленные."],
  ["bird-dog", "Птица-собака", "🐕", "bodyweight", "core", M, BW, ["wrists"], 1, "reps", 12, 1, "Кор, спина, ягодицы", "Тянись рукой и ногой, таз не качается."],
  ["crunch", "Скручивания", "🍫", "bodyweight", "core", M, BW, ["neck", "back"], 1, "reps", 15, 1, "Прямая мышца живота", "Тянись грудью вверх, шею не тяни."],
  ["bicycle-crunch", "Велосипед", "🚲", "bodyweight", "core", M, BW, ["neck"], 1, "reps", 20, 2, "Косые, пресс", "Плечо к противоположному колену, без спешки."],
  ["russian-twist", "Русские скручивания", "🪆", "bodyweight", "core", M, BW, ["back"], 2, "reps", 20, 2, "Косые мышцы", "Ноги над полом, поворачивай грудную клетку."],
  ["leg-raise", "Подъёмы ног лёжа", "🦵", "bodyweight", "core", M, BW, ["back", "hips"], 2, "reps", 12, 2, "Низ пресса", "Поясница прижата, опускай медленно."],
  ["hollow-hold", "Полая лодочка", "🛶", "bodyweight", "core", M, BW, ["back", "neck"], 2, "time", 30, 3, "Пресс, кор", "Поясница в пол, руки и ноги тянем вдаль."],
  ["flutter-kicks", "Ножницы", "✂️", "bodyweight", "core", M, BW, ["back"], 2, "time", 30, 2, "Низ пресса", "Мелкие быстрые махи, поясница прижата."],
  ["v-up", "Складка V-up", "✌️", "bodyweight", "core", M, BW, ["back", "neck"], 3, "reps", 12, 4, "Пресс целиком", "Одновременно руки и ноги навстречу друг другу."],
  ["plank-shoulder-taps", "Планка с касаниями плеч", "🫳", "bodyweight", "core", M, BW, ["wrists", "shoulders"], 2, "reps", 20, 3, "Кор, плечи", "Ноги широко, таз не вихляет."],
  ["plank-to-pushup", "Планка-отжимание", "🔼", "bodyweight", "core", M, BW, ["wrists", "shoulders", "elbows"], 3, "reps", 10, 4, "Кор, трицепс, плечи", "С локтей на ладони, без раскачки таза."],
  ["hanging-knee-raise", "Подъёмы коленей в висе", "🪝", "bodyweight", "core", M, ["pullup_bar", "pipe"], ["shoulders", "back"], 2, "reps", 10, 3, "Пресс, хват", "Без раскачки, колени к груди."],
  ["hanging-leg-raise", "Подъёмы ног в висе", "🦾", "bodyweight", "core", M, ["pullup_bar", "pipe"], ["shoulders", "back", "hips"], 3, "reps", 10, 4, "Пресс, сгибатели бедра", "Ноги прямые, тянись носками к перекладине."],
  ["cable-crunch", "Скручивания на блоке", "🪢", "weighted", "core", M, ["cable"], ["back", "neck"], 2, "reps", 15, 2, "Пресс", "Кланяйся в пояснице, бёдра неподвижны."],
  ["pallof-press", "Жим Паллофа", "🧲", "weighted", "core", M, ["cable"], [], 1, "reps", 12, 1, "Анти-ротация кора", "Не дай блоку себя развернуть."],
  ["farmers-carry", "Прогулка фермера", "🧑‍🌾", "weighted", "core", M, ["dumbbells", "kettlebell", "crate", "backpack"], ["back"], 1, "time", 40, 3, "Хват, кор, трапеции", "Грудь вверх, шаги короткие и твёрдые."],

  /* ── КАРДИО ── */
  ["burpee", "Бёрпи", "💀", "cardio", "cardio", MF, BW, ["wrists", "knees", "shoulders", "back"], 3, "reps", 10, 5, "Всё тело, лёгкие", "Грудью в пол, прыжок вверх, хлопок над головой.", HEAD],
  ["no-jump-burpee", "Бёрпи без прыжка", "🐢", "cardio", "cardio", MF, BW, ["wrists", "shoulders"], 2, "reps", 10, 3, "Всё тело", "Шаг назад и вперёд, встаём без прыжка."],
  ["skater-jumps", "Прыжки конькобежца", "⛸️", "cardio", "cardio", MF, BW, ["knees", "ankles", "hips"], 2, "time", 40, 3, "Бёдра, ягодицы, пульс", "Боковой прыжок, мягкая посадка на одну ногу."],
  ["bear-crawl", "Медвежья походка", "🐻", "cardio", "cardio", MF, BW, ["wrists", "shoulders", "knees"], 2, "time", 30, 3, "Плечи, кор, ноги", "Колени над полом, шаги противоположными рука-нога."],
  ["mountain-climbers", "Скалолаз", "🧗‍♂️", "cardio", "cardio", MF, BW, ["wrists", "shoulders"], 2, "time", 40, 3, "Кор, плечи, пульс", "Колени к груди, таз не задирай."],
  ["sprint-intervals", "Спринтерские рывки", "⚡", "cardio", "cardio", MF, ["run_space"], ["knees", "ankles", "hips"], 2, "time", 30, 4, "Ноги, лёгкие", "Рывок на 90% скорости, потом шагом назад."],
  ["shuttle-run", "Челночный бег", "↔️", "cardio", "cardio", MF, ["run_space"], ["knees", "ankles"], 2, "time", 40, 3, "Ноги, координация", "Дотронься рукой до пола на каждом развороте."],
  ["stair-sprints", "Забег по лестнице", "🪜", "cardio", "cardio", MF, ["stairs"], ["knees", "ankles"], 2, "time", 40, 4, "Ягодицы, икры, лёгкие", "Через ступеньку вверх, шагом вниз."],
  ["brisk-walk", "Быстрая ходьба", "🚶‍♂️", "cardio", "cardio", MF, ["run_space"], [], 1, "time", 60, 1, "Пульс, суставы целы", "Широкий шаг и бодрые руки. Щадяще, но честно."],
  ["treadmill-intervals", "Интервалы на дорожке", "🏃‍♂️", "cardio", "cardio", MF, ["treadmill"], ["knees", "ankles"], 1, "time", 60, 3, "Ноги, лёгкие", "30 секунд быстро, 30 — спокойно."],
  ["rower-sprint", "Гребля-спринт", "🚣‍♂️", "cardio", "cardio", MF, ["rower"], ["back"], 2, "time", 40, 4, "Ноги, спина, лёгкие", "Сначала ноги, потом корпус, потом руки."],
  ["bike-sprint", "Велоспринт", "🚴", "cardio", "cardio", MF, ["bike"], ["knees"], 1, "time", 45, 3, "Ноги, лёгкие", "Сопротивление повыше, обороты — на максимум."],
  ["battle-ropes", "Волны канатами", "🌊", "cardio", "cardio", MF, ["battle_rope"], ["shoulders"], 2, "time", 30, 4, "Плечи, кор, пульс", "Полуприсед, волны от плеч, не от кистей."],
];

export const EXERCISE_SEED: ExerciseSeed[] = ROWS.map((r) => ({
  slug: r[0],
  name: r[1],
  emoji: r[2],
  kind: r[3],
  pattern: r[4],
  phases: r[5],
  equipment: r[6],
  stress: r[7],
  level: r[8],
  metric: r[9],
  baseReps: r[9] === "reps" ? r[10] : null,
  baseSeconds: r[9] === "time" ? r[10] : null,
  intensity: r[11],
  muscles: r[12],
  cue: r[13],
  requires: r[14] ?? [],
}));
