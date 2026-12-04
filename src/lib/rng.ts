// Детерминированный генератор псевдослучайных чисел (mulberry32).
// Один и тот же seed => одна и та же тренировка (можно воспроизвести и отладить).

export function createRng(seed: number) {
  let a = seed >>> 0;

  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /** Целое в диапазоне [min, max] включительно. */
  const int = (min: number, max: number): number => Math.floor(next() * (max - min + 1)) + min;

  const chance = (p: number): boolean => next() < p;

  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)];

  const shuffle = <T>(arr: readonly T[]): T[] => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  /** Взвешенный выбор. Элементы с весом <= 0 не выбираются. Возвращает null, если выбирать не из чего. */
  const weighted = <T>(arr: readonly T[], weight: (item: T) => number): T | null => {
    let total = 0;
    const weights = arr.map((item) => {
      const w = Math.max(0, weight(item));
      total += w;
      return w;
    });
    if (total <= 0) return null;
    let r = next() * total;
    for (let i = 0; i < arr.length; i++) {
      r -= weights[i];
      if (r < 0) return arr[i];
    }
    return arr[arr.length - 1];
  };

  return { next, int, chance, pick, shuffle, weighted };
}

export type Rng = ReturnType<typeof createRng>;
