// Визуальные и звуковые эффекты: конфетти (canvas), тряска экрана, бипы, вибрация.
// Все функции безопасны для SSR и уважают prefers-reduced-motion.

const COLORS = ["#ff2bd6", "#00f0ff", "#b6ff00", "#ffe600", "#a24dff", "#ff3b5c"];

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ───────────────────────── КОНФЕТТИ ───────────────────────── */

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  life: number;
  max: number;
  shape: 0 | 1 | 2;
}

let canvas: HTMLCanvasElement | null = null;
let ctx2d: CanvasRenderingContext2D | null = null;
let particles: Particle[] = [];
let raf = 0;
let lastT = 0;

function ensureCanvas(): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;";
    document.body.appendChild(canvas);
    ctx2d = canvas.getContext("2d");
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(window.innerWidth * dpr);
  const h = Math.floor(window.innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return canvas;
}

function tick(t: number) {
  if (!canvas || !ctx2d) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const dt = Math.min(2.5, (t - lastT) / 16.67 || 1);
  lastT = t;

  ctx2d.setTransform(1, 0, 0, 1, 0, 0);
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  ctx2d.scale(dpr, dpr);

  const H = window.innerHeight;
  for (const p of particles) {
    p.vx *= 0.985;
    p.vy = p.vy * 0.985 + 0.32 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.life += dt;

    const fade = p.life > p.max * 0.7 ? 1 - (p.life - p.max * 0.7) / (p.max * 0.3) : 1;
    ctx2d.save();
    ctx2d.globalAlpha = Math.max(0, fade);
    ctx2d.translate(p.x, p.y);
    ctx2d.rotate(p.rot);
    ctx2d.fillStyle = p.color;
    ctx2d.shadowColor = p.color;
    ctx2d.shadowBlur = 8;
    if (p.shape === 0) {
      ctx2d.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    } else if (p.shape === 1) {
      ctx2d.beginPath();
      ctx2d.arc(0, 0, p.w / 2, 0, Math.PI * 2);
      ctx2d.fill();
    } else {
      // «молния»
      ctx2d.beginPath();
      ctx2d.moveTo(-p.w / 2, -p.h);
      ctx2d.lineTo(p.w / 2, -p.h / 6);
      ctx2d.lineTo(0, 0);
      ctx2d.lineTo(p.w / 2, p.h);
      ctx2d.lineTo(-p.w / 2, p.h / 6);
      ctx2d.lineTo(0, 0);
      ctx2d.closePath();
      ctx2d.fill();
    }
    ctx2d.restore();
  }

  particles = particles.filter((p) => p.life < p.max && p.y < H + 60);

  if (particles.length > 0) {
    raf = requestAnimationFrame(tick);
  } else {
    raf = 0;
    ctx2d.setTransform(1, 0, 0, 1, 0, 0);
    ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  }
}

export interface ConfettiOptions {
  /** Координаты источника в px (по умолчанию — центр экрана, чуть ниже середины). */
  x?: number;
  y?: number;
  count?: number;
  /** Множитель скорости. */
  power?: number;
  /** Ширина конуса в радианах (вверх). */
  spread?: number;
}

export function fireConfetti(opts: ConfettiOptions = {}): void {
  if (typeof window === "undefined" || prefersReducedMotion()) return;
  if (!ensureCanvas()) return;

  const x = opts.x ?? window.innerWidth / 2;
  const y = opts.y ?? window.innerHeight * 0.6;
  const count = opts.count ?? 60;
  const power = opts.power ?? 1;
  const spread = opts.spread ?? 2.2;

  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * spread;
    const speed = (5 + Math.random() * 11) * power;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      w: 5 + Math.random() * 7,
      h: 4 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.4,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      life: 0,
      max: 70 + Math.random() * 60,
      shape: (Math.floor(Math.random() * 3) % 3) as 0 | 1 | 2,
    });
  }
  if (particles.length > 600) particles = particles.slice(-600);

  if (!raf) {
    lastT = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

/** Праздничный салют на весь экран: несколько залпов с разных точек. */
export function fireFinale(): void {
  if (typeof window === "undefined") return;
  const W = window.innerWidth;
  const H = window.innerHeight;
  const shots: Array<[number, number, number, number]> = [
    [0, W * 0.15, H * 0.9, 1.3],
    [120, W * 0.85, H * 0.9, 1.3],
    [260, W * 0.5, H * 0.75, 1.5],
    [480, W * 0.25, H * 0.8, 1.2],
    [620, W * 0.75, H * 0.8, 1.2],
    [900, W * 0.5, H * 0.7, 1.6],
  ];
  for (const [delay, x, y, power] of shots) {
    window.setTimeout(() => fireConfetti({ x, y, count: 90, power, spread: 1.6 }), delay);
  }
}

/* ───────────────────────── ТРЯСКА ЭКРАНА ───────────────────────── */

let shakeTimer: number | undefined;

export function shakeScreen(level: 1 | 2 | 3 = 2): void {
  if (typeof document === "undefined" || prefersReducedMotion()) return;
  const el = document.getElementById("shake-root");
  if (!el) return;
  el.classList.remove("shake-1", "shake-2", "shake-3");
  void el.offsetWidth; // перезапуск анимации
  el.classList.add(`shake-${level}`);
  window.clearTimeout(shakeTimer);
  shakeTimer = window.setTimeout(() => el.classList.remove("shake-1", "shake-2", "shake-3"), 900);
  vibrate(level === 3 ? [60, 40, 90] : level === 2 ? 70 : 30);
}

export function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* ignore */
    }
  }
}

/* ───────────────────────── ЗВУК ───────────────────────── */

const SOUND_KEY = "sweatpunk:sound";
let audio: AudioContext | null = null;

export function isSoundOn(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(SOUND_KEY) !== "off";
}

export function setSoundOn(on: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
}

function tone(freq: number, dur: number, type: OscillatorType = "square", vol = 0.05, delay = 0): void {
  if (typeof window === "undefined" || !isSoundOn()) return;
  try {
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    audio = audio ?? new Ctor();
    if (audio.state === "suspended") void audio.resume();
    const t0 = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    /* звук — приятный бонус, не критично */
  }
}

export const sfx = {
  /** Сет выполнен */
  ok: () => {
    tone(660, 0.08, "square", 0.05);
    tone(990, 0.12, "square", 0.05, 0.08);
  },
  /** Тик последних секунд */
  tick: () => tone(520, 0.06, "square", 0.04),
  /** Отдых закончился — погнали */
  go: () => {
    tone(784, 0.1, "sawtooth", 0.06);
    tone(784, 0.1, "sawtooth", 0.06, 0.14);
    tone(1175, 0.25, "sawtooth", 0.06, 0.28);
  },
  /** Упражнение закрыто */
  clear: () => {
    tone(523, 0.09, "square", 0.05);
    tone(659, 0.09, "square", 0.05, 0.09);
    tone(784, 0.09, "square", 0.05, 0.18);
    tone(1047, 0.2, "square", 0.05, 0.27);
  },
  /** Тренировка закончена */
  win: () => {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.14, "square", 0.05, i * 0.11));
  },
};
