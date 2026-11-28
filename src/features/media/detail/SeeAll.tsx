import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

/** "Ver todos" de los personajes o el equipo de un anime: la misma píldora en las dos secciones. */
export function SeeAll({
  to,
  id,
  label = "Ver todos",
}: {
  to: "/anime/$id/characters" | "/anime/$id/staff";
  id: number;
  label?: string;
}) {
  return (
    <Link
      to={to}
      params={{ id }}
      className="group inline-flex items-center gap-1.5 rounded-full border border-ink-line px-4 py-2 text-sm font-bold transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
    >
      {label}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
