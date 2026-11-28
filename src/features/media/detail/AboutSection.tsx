import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useState } from "react";
import { KEY_STAFF_ROLES, SOURCE_LABEL, staffRoleLabel } from "@/catalog/labels";
import type { MediaDetail, StaffInMedia } from "@/catalog/types";
import { formatFuzzyDate } from "@/domain/media";
import { toScoreFormat } from "@/domain/score";
import { type ListStatus, STATUS_LABEL } from "@/domain/status";
import { cn } from "@/lib/cn";
import { ExternalLink } from "@/lib/external-link";
import { useEntry } from "@/library/hooks";
import { RichText } from "@/ui/RichText";
import { SectionTitle } from "@/ui/SectionTitle";
import { StatusIcon } from "@/ui/StatusIcon";
import { Tooltip } from "@/ui/Tooltip";

/**
 * Qué es este anime: sinopsis legible y equipo clave a la izquierda; a la derecha, una ficha
 * que se queda fija con la nota, cómo puntúa la gente, qué hace con él y los datos técnicos.
 */
export function AboutSection({ detail }: { detail: MediaDetail }) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)_22rem] items-start gap-14">
      <div className="min-w-0">
        <SectionTitle kanji="語" title="De qué va" />
        {detail.description ? (
          <RichText
            source={detail.description}
            clampLines={9}
            className="text-[1.05rem] [&_p]:max-w-[64ch] [&_p]:leading-[1.8]"
          />
        ) : (
          <p className="text-paper-muted">AniList aún no tiene sinopsis de este anime.</p>
        )}
        <Tags detail={detail} />
        <KeyStaff detail={detail} />
      </div>
      <FactSheet detail={detail} />
    </section>
  );
}

function Tags({ detail }: { detail: MediaDetail }) {
  const [spoilers, setSpoilers] = useState(false);
  if (!detail.tags.length) return null;
  const tags = detail.tags.filter((t) => spoilers || !t.isSpoiler).slice(0, 14);
  const hidden = detail.tags.filter((t) => t.isSpoiler).length;
  return (
    <div className="mt-8 flex flex-wrap items-center gap-2">
      {tags.map((t) => (
        <Tooltip key={t.name} label={t.rank !== null ? `${t.rank}% de relevancia` : t.name}>
          <span
            className={cn(
              "cursor-default rounded-full border px-3 py-1 text-xs font-bold transition-colors",
              t.isSpoiler
                ? "border-hanko/40 text-hanko"
                : "border-ink-line text-paper/80 hover:border-[var(--accent)] hover:text-paper",
            )}
          >
            {t.name}
          </span>
        </Tooltip>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setSpoilers((v) => !v)}
          className="px-2 text-xs text-paper-muted underline-offset-4 hover:text-paper hover:underline"
        >
          {spoilers ? "Ocultar etiquetas con spoilers" : `Ver ${hidden} etiquetas con spoilers`}
        </button>
      )}
    </div>
  );
}

/** Hasta 6 personas clave (dirección, autor, guion, diseño, música), sin repetir persona. */
function keyStaff(items: StaffInMedia[]): { staff: StaffInMedia["staff"]; roles: string[] }[] {
  const byPerson = new Map<
    number,
    { staff: StaffInMedia["staff"]; roles: string[]; rank: number }
  >();
  for (const s of items) {
    const base = s.role.replace(/\s*\(.*\)$/, "");
    const rank = KEY_STAFF_ROLES.indexOf(base);
    if (rank === -1) continue;
    const current = byPerson.get(s.staff.id);
    if (current) {
      current.roles.push(staffRoleLabel(s.role));
      current.rank = Math.min(current.rank, rank);
    } else {
      byPerson.set(s.staff.id, { staff: s.staff, roles: [staffRoleLabel(s.role)], rank });
    }
  }
  return [...byPerson.values()].sort((a, b) => a.rank - b.rank).slice(0, 6);
}

function KeyStaff({ detail }: { detail: MediaDetail }) {
  const people = keyStaff(detail.staff.items);
  if (!people.length) return null;
  return (
    <div className="mt-12">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-lg">Equipo</h3>
        {detail.staff.hasMore && (
          <Link
            to="/anime/$id/staff"
            params={{ id: detail.summary.id }}
            className="text-sm text-paper-muted hover:text-[var(--accent)]"
          >
            Ver todo el equipo
          </Link>
        )}
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-x-6 gap-y-4">
        {people.map(({ staff, roles }) => (
          <li key={staff.id}>
            <Link
              to="/staff/$id"
              params={{ id: staff.id }}
              className="group flex items-center gap-3 outline-none"
            >
              {staff.imageUrl ? (
                <img
                  src={staff.imageUrl}
                  alt=""
                  loading="lazy"
                  className="size-11 rounded-full object-cover"
                />
              ) : (
                <span className="font-display grid size-11 place-items-center rounded-full bg-ink-raised text-sm text-paper-muted">
                  {staff.name.slice(0, 1)}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold group-hover:text-[var(--accent)] group-focus-visible:text-[var(--accent)]">
                  {staff.name}
                </span>
                <span className="block truncate text-xs text-paper-muted">{roles.join(", ")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FactSheet({ detail }: { detail: MediaDetail }) {
  const m = detail.summary;
  const entry = useEntry(m.id);
  const start = formatFuzzyDate(detail.startDate);
  const end = formatFuzzyDate(detail.endDate);
  const studios = detail.studios.filter((s) => s.isMain).map((s) => s.name);
  const ranking =
    detail.rankings.find((r) => r.context === "highest rated" && r.allTime) ??
    detail.rankings.find((r) => r.context === "highest rated" && r.year);

  const rows: [string, string | null][] = [
    [studios.length > 1 ? "Estudios" : "Estudio", studios.join(", ") || null],
    ["Emisión", start && end && start !== end ? `${start} – ${end}` : start],
    ["Obra original", detail.source ? (SOURCE_LABEL[detail.source] ?? detail.source) : null],
    ["Por episodio", detail.duration ? `${detail.duration} min` : null],
    [
      "Ranking",
      ranking ? `#${ranking.rank} ${ranking.allTime ? "de siempre" : `de ${ranking.year}`}` : null,
    ],
    [
      "En listas de",
      detail.popularity !== null ? `${detail.popularity.toLocaleString("es")} personas` : null,
    ],
  ];

  return (
    <aside className="sticky top-36 rounded-3xl border border-ink-line bg-ink-raised/50 p-6">
      <ScoreBlock detail={detail} userScore={entry?.score ?? 0} />
      <StatusBlock detail={detail} />
      <dl className="mt-6 space-y-2.5 border-t border-ink-line pt-5 text-sm">
        {rows
          .filter((r): r is [string, string] => Boolean(r[1]))
          .map(([label, value]) => (
            <div key={label} className="flex items-baseline gap-2">
              <dt className="shrink-0 text-paper-muted">{label}</dt>
              <span aria-hidden className="mb-1 flex-1 border-b border-dotted border-ink-line" />
              <dd className="text-right font-bold select-text">{value}</dd>
            </div>
          ))}
      </dl>
      <div className="mt-5 flex gap-4 border-t border-ink-line pt-4 text-xs text-paper-muted">
        <ExternalLink href={`https://anilist.co/anime/${m.id}`} className="hover:text-paper">
          Ver en AniList
        </ExternalLink>
        {m.idMal && (
          <ExternalLink
            href={`https://myanimelist.net/anime/${m.idMal}`}
            className="hover:text-paper"
          >
            Ver en MyAnimeList
          </ExternalLink>
        )}
      </div>
    </aside>
  );
}

/** Nota media y cómo se reparten los votos (10 barras). Marca dónde cae tu nota. */
function ScoreBlock({ detail, userScore }: { detail: MediaDetail; userScore: number }) {
  const avg = detail.summary.averageScore;
  const scores = detail.stats.scores;
  const votes = scores.reduce((n, s) => n + s.amount, 0);
  const max = Math.max(1, ...scores.map((s) => s.amount));
  const userBucket = userScore ? toScoreFormat(userScore, "POINT_10") * 10 : null;

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="font-display text-6xl leading-none text-[var(--accent)]">{avg ?? "—"}</p>
          <p className="mt-2 text-xs text-paper-muted">
            {avg
              ? `de media sobre 100${votes ? `, ${votes.toLocaleString("es")} votos` : ""}`
              : "Aún sin nota media"}
          </p>
        </div>
      </div>
      {scores.length > 0 && (
        <div className="mt-5 flex h-16 items-end gap-1" role="img" aria-label="Reparto de notas">
          {scores.map((s, i) => {
            const mine = userBucket === s.score;
            return (
              <Tooltip
                key={s.score}
                label={`${s.score / 10} sobre 10: ${s.amount.toLocaleString("es")} votos${mine ? " (tu nota)" : ""}`}
              >
                <motion.span
                  className={cn(
                    "flex-1 origin-bottom rounded-t-sm",
                    mine
                      ? "bg-paper"
                      : "bg-[color-mix(in_oklab,var(--accent)_75%,transparent)] hover:bg-[var(--accent)]",
                  )}
                  style={{ height: `${Math.max(4, (s.amount / max) * 100)}%` }}
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 200, damping: 20, delay: i * 0.03 }}
                />
              </Tooltip>
            );
          })}
        </div>
      )}
      {scores.length > 0 && (
        <div className="mt-1.5 flex justify-between text-[0.65rem] text-paper-muted">
          <span>1</span>
          <span>10</span>
        </div>
      )}
    </div>
  );
}

/** Qué hace la gente con este anime, con los colores de cada lista. */
function StatusBlock({ detail }: { detail: MediaDetail }) {
  const total = detail.stats.statuses.reduce((n, s) => n + s.amount, 0);
  if (!total) return null;
  const pct = (n: number) => Math.round((n / total) * 100);
  const amount = (status: ListStatus) =>
    detail.stats.statuses.find((s) => s.status === status)?.amount ?? 0;
  // En emisión casi nadie lo ha terminado aún: ahí interesa cuántos lo siguen y cuántos esperan.
  const airing =
    detail.summary.status === "RELEASING" || detail.summary.status === "NOT_YET_RELEASED";
  const highlights: [ListStatus, string][] = airing
    ? [
        ["watching", "lo está viendo"],
        ["planning", "lo tiene pendiente"],
      ]
    : [
        ["completed", "lo termina"],
        ["dropped", "lo deja"],
      ];
  return (
    <div className="mt-6 border-t border-ink-line pt-5">
      <h3 className="text-xs text-paper-muted">Qué hace la gente con él</h3>
      <div className="mt-3 flex h-3 overflow-hidden rounded-full">
        {detail.stats.statuses
          .filter((s) => s.amount > 0)
          .map((s) => (
            <Tooltip key={s.status} label={`${STATUS_LABEL[s.status]}: ${pct(s.amount)}%`}>
              <motion.span
                className="h-full origin-left first:rounded-l-full last:rounded-r-full hover:brightness-125"
                style={{
                  width: `${(s.amount / total) * 100}%`,
                  backgroundColor: `var(--color-status-${s.status})`,
                }}
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </Tooltip>
          ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {highlights.map(([status, text]) => (
          <span key={status} className="flex items-center gap-2">
            <StatusIcon status={status} size="xs" />
            <span>
              <span className="font-bold">{pct(amount(status))}%</span>
              <span className="text-paper-muted"> {text}</span>
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
