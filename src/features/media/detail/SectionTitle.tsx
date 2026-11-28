import type { ReactNode } from "react";

interface SectionTitleProps {
  kanji: string;
  title: string;
  /** Texto pequeño junto al título: qué es esta sección. */
  hint?: string | undefined;
  action?: ReactNode;
}

/** Cabecera de sección de la ficha: kanji en el acento del anime y título de cartel. */
export function SectionTitle({ kanji, title, hint, action }: SectionTitleProps) {
  return (
    <div className="mb-6 flex items-end justify-between gap-6">
      <div className="flex items-end gap-4">
        <span aria-hidden className="font-display text-5xl leading-[0.8] text-[var(--accent)]">
          {kanji}
        </span>
        <div>
          <h2 className="font-display text-2xl leading-none">{title}</h2>
          {hint && <p className="mt-1.5 text-sm text-paper-muted">{hint}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
