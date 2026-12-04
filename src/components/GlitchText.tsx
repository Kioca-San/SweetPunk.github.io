import type { ElementType } from "react";

interface Props {
  children: string;
  as?: ElementType;
  className?: string;
  hot?: boolean;
}

/** Текст с RGB-сдвигом: чёрточки голубого и розового вспыхивают поверх оригинала. */
export default function GlitchText({ children, as: Tag = "span", className = "", hot = false }: Props) {
  return (
    <Tag className={`glitch ${hot ? "glitch-hot" : ""} ${className}`} data-text={children}>
      {children}
    </Tag>
  );
}
