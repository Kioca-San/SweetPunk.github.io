import GlitchText from "@/components/GlitchText";
import History from "@/components/History";
import Onboarding from "@/components/Onboarding";
import { getLocations } from "@/lib/workout-service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const locations = await getLocations();

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6 sm:pt-16">
      <header className="mb-10 text-center sm:mb-14">
        <p className="animate-rise font-display text-[11px] font-bold uppercase tracking-[0.4em] text-neon-cyan">
          // генератор тренировок без шаблонов
        </p>
        <h1 className="mt-4 font-display text-5xl font-black uppercase leading-none tracking-tighter text-white sm:text-7xl md:text-8xl">
          <GlitchText>SWEAT</GlitchText>
          <span className="bg-gradient-to-r from-neon-pink to-neon-purple bg-clip-text text-transparent">
            <GlitchText>PUNK</GlitchText>
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-zinc-400 sm:text-lg">
          Скажи, где ты, что болит и сколько у тебя времени — алгоритм соберёт тренировку, которая{" "}
          <span className="text-white">ломает скуку, но не тебя</span>.
        </p>
        <ul className="mt-6 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-zinc-300">
          {["🧰 Под твой инвентарь", "🩹 Обходит травмы", "⏱ Таймер отдыха", "🎉 Конфетти и тряска"].map((t) => (
            <li key={t} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
              {t}
            </li>
          ))}
        </ul>
      </header>

      <Onboarding locations={locations} />
      <History />

      <footer className="mt-16 text-center font-display text-[10px] uppercase tracking-[0.3em] text-zinc-600">
        Безопасность прежде всего · Болит остро — остановись · SWEATPUNK
      </footer>
    </main>
  );
}
