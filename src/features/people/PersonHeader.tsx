import type { ReactNode } from "react";
import { verticalTitle } from "@/lib/vertical-title";
import { RichText } from "@/ui/RichText";

interface PersonHeaderProps {
  name: string;
  nativeName: string | null;
  imageUrl: string | null;
  /** Línea bajo el nombre: ocupaciones, nombres alternativos… */
  tagline?: string | undefined;
  facts: { label: string; value: ReactNode }[];
  description: string | null;
}

/** Cabecera de ficha de personaje o de staff. El nombre nativo va en vertical, como en la ficha de anime. */
export function PersonHeader({
  name,
  nativeName,
  imageUrl,
  tagline,
  facts,
  description,
}: PersonHeaderProps) {
  const verticalName = verticalTitle(nativeName);
  const visibleFacts = facts.filter(
    (f) => f.value !== null && f.value !== undefined && f.value !== "",
  );
  return (
    <header className="relative flex gap-10">
      <img
        src={imageUrl ?? undefined}
        alt=""
        draggable={false}
        className="aspect-[3/4] w-52 shrink-0 self-start rounded-lg bg-ink-raised object-cover shadow-2xl shadow-black/40 ring-1 ring-ink-line"
      />
      <div className="min-w-0 flex-1 pr-20">
        <h1 className="text-4xl leading-tight font-bold tracking-tight select-text">{name}</h1>
        {tagline && <p className="mt-2 text-paper-muted select-text">{tagline}</p>}
        {visibleFacts.length > 0 && (
          <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
            {visibleFacts.map((f) => (
              <div key={f.label}>
                <dt className="text-xs text-paper-muted">{f.label}</dt>
                <dd className="mt-0.5 text-sm select-text">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <RichText source={description} clampLines={8} className="mt-6" />
      </div>
      {verticalName && (
        <span
          aria-hidden
          className="tategaki absolute top-0 right-0 text-5xl leading-none font-black text-[var(--accent)]"
        >
          {verticalName}
        </span>
      )}
    </header>
  );
}
