"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Рендерит оверлеи в document.body, вне #shake-root.
 * Иначе CSS transform от тряски экрана ломает position: fixed у вложенных элементов.
 * Используется только для элементов, которые появляются после действий пользователя (не при SSR).
 */
export default function Portal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}
