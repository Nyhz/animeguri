import { Link } from "@tanstack/react-router";
import type { PersonRef } from "@/catalog/types";
import { cn } from "@/lib/cn";

interface PersonCardProps {
  person: PersonRef;
  kind: "character" | "staff";
  subtitle?: string | undefined;
  /** Alinea imagen y texto a la derecha (para la columna del actor de voz). */
  align?: "left" | "right";
}

/** Persona del catálogo (personaje o staff) como enlace a su ficha. */
export function PersonCard({ person, kind, subtitle, align = "left" }: PersonCardProps) {
  const right = align === "right";
  const content = (
    <>
      <img
        src={person.imageUrl ?? undefined}
        alt=""
        loading="lazy"
        draggable={false}
        className="h-[4.5rem] w-12 shrink-0 rounded-md bg-ink-line object-cover"
      />
      <span className={cn("min-w-0", right && "text-right")}>
        <span className="line-clamp-2 text-sm leading-snug font-medium group-hover:text-[var(--accent)]">
          {person.name}
        </span>
        {subtitle && (
          <span className="mt-0.5 block truncate text-xs text-paper-muted">{subtitle}</span>
        )}
      </span>
    </>
  );
  const className = cn("group flex min-w-0 items-center gap-3", right && "flex-row-reverse");

  return kind === "character" ? (
    <Link to="/character/$id" params={{ id: person.id }} className={className}>
      {content}
    </Link>
  ) : (
    <Link to="/staff/$id" params={{ id: person.id }} className={className}>
      {content}
    </Link>
  );
}
