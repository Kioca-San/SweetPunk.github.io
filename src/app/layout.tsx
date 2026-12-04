import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "SWEATPUNK — тренировки без шаблонов",
  description:
    "Генератор персональных тренировок, который подстраивается под твою локацию, травмы и время. Киберпанк-вайб, таймер отдыха и конфетти.",
};

export const viewport: Viewport = {
  themeColor: "#06050c",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="antialiased">
        {/* Декоративный фон */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="grid-bg absolute inset-0" />
          <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-neon-pink/20 blur-[120px]" />
          <div className="absolute -right-32 top-80 h-96 w-96 rounded-full bg-neon-cyan/15 blur-[120px]" />
          <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-neon-purple/15 blur-[120px]" />
        </div>
        <div id="shake-root" className="relative min-h-screen overflow-x-clip">
          {children}
        </div>
      </body>
    </html>
  );
}
