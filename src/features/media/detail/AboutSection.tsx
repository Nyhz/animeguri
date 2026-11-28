import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { type CSSProperties, useState } from "react";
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
import { STICKER, STICKER_TILT, stickerColor, stickerTilt } from "@/ui/sticker";
import { Tooltip } from "@/ui/Tooltip";
import { SeeAll } from "./SeeAll";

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

/**
 * Etiquetas como pegatinas de manga: cada una con su color (el mismo en todos los anime), un poco
 * ladeadas, y las más relevantes más grandes. Las de spoiler, en rojo y solo si se piden.
 */
function Tags({ detail }: { detail: MediaDetail }) {
  const [spoilers, setSpoilers] = useState(false);
  if (!detail.tags.length) return null;
  const tags = detail.tags.filter((t) => spoilers || !t.isSpoiler).slice(0, 14);
  const hidden = detail.tags.filter((t) => t.isSpoiler).length;
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-3.5 py-1">
      {tags.map((t, i) => {
        const rank = t.rank ?? 0;
        return (
          <Tooltip key={t.name} label={t.rank !== null ? `${t.rank}% de relevancia` : t.name}>
            <span
              className={cn(
                "cursor-default rounded-[10px] border-[2.5px] font-black text-ink",
                STICKER,
                STICKER_TILT,
                rank >= 80
                  ? "px-4 py-1.5 text-[0.95rem]"
                  : rank >= 60
                    ? "px-3.5 py-1 text-sm"
                    : "px-3 py-1 text-xs",
              )}
              style={
                {
                  "--tilt": stickerTilt(i),
                  backgroundColor: t.isSpoiler ? "var(--color-hanko)" : stickerColor(t.name),
                  color: t.isSpoiler ? "white" : undefined,
                } as CSSProperties
              }
            >
              {t.name}
            </span>
          </Tooltip>
        );
      })}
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
          <SeeAll to="/anime/$id/staff" id={detail.summary.id} label="Ver todo el equipo" />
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

/**
 * Ficha fija a la derecha, en el lenguaje de pegatinas: la nota media en una pegatina, el puesto
 * en un sello rojo, el reparto de votos en columnas de fichas (la tuya en blanco), qué hace la
 * gente y los datos técnicos en cinta de rotuladora.
 */
function FactSheet({ detail }: { detail: MediaDetail }) {
  const m = detail.summary;
  const entry = useEntry(m.id);
  const start = formatFuzzyDate(detail.startDate);
  const end = formatFuzzyDate(detail.endDate);
  const studios = detail.studios.filter((s) => s.isMain).map((s) => s.name);
  const ranking =
    detail.rankings.find((r) => r.context === "highest rated" && r.allTime) ??
    detail.rankings.find((r) => r.context === "highest rated" && r.year);
  const rank = ranking
    ? `#${ranking.rank} ${ranking.allTime ? "de siempre" : `de ${ranking.year}`}`
    : null;

  const rows: [string, string | null][] = [
    [studios.length > 1 ? "Estudios" : "Estudio", studios.join(", ") || null],
    ["Emisión", start && end && start !== end ? `${start} – ${end}` : start],
    ["Origen", detail.source ? (SOURCE_LABEL[detail.source] ?? detail.source) : null],
    ["Por episodio", detail.duration ? `${detail.duration} min` : null],
    ["Ranking", rank],
    [
      "En listas de",
      detail.popularity !== null ? `${detail.popularity.toLocaleString("es")} personas` : null,
    ],
  ];

  return (
    // Fija solo si cabe entera bajo la barra del anime; si no, se le cortaría el final y acabaría
    // metida bajo la barra al llegar al final de la sección.
    <aside className="top-36 flex flex-col gap-7 rounded-3xl border border-ink-line bg-ink-raised/60 px-6 py-7 [@media(min-height:60rem)]:sticky">
      <ScoreBlock detail={detail} userScore={entry?.score ?? 0} rank={rank} />
      <StatusBlock detail={detail} />
      <dl className="flex flex-col items-start gap-2.5">
        {rows
          .filter((r): r is [string, string] => Boolean(r[1]))
          .map(([label, value], i) => (
            <div
              key={label}
              className="bg-tape px-[18px] py-1.5 text-xs font-black tracking-[0.14em] text-ink uppercase shadow-[0_2px_0_rgba(0,0,0,0.35)] [clip-path:polygon(0_0,100%_0,97%_50%,100%_100%,0_100%,3%_50%)]"
              style={{ rotate: stickerTilt(i, 0.5) }}
            >
              <dt className="inline opacity-60">{label}</dt>{" "}
              <dd className="inline select-text">{value}</dd>
            </div>
          ))}
      </dl>
      <div className="flex gap-4 text-xs font-bold text-paper-muted">
        <ExternalLink href={`https://anilist.co/anime/${m.id}`} className="hover:text-paper">
          Ver en AniList ↗
        </ExternalLink>
        {m.idMal && (
          <ExternalLink
            href={`https://myanimelist.net/anime/${m.idMal}`}
            className="hover:text-paper"
          >
            Ver en MyAnimeList ↗
          </ExternalLink>
        )}
      </div>
    </aside>
  );
}

/** Fichas por columna del reparto de votos: la columna más votada llega a esta altura. */
const MAX_TILES = 8;

/** Nota media, puesto y reparto de votos (10 columnas de fichas). Marca dónde cae tu nota. */
function ScoreBlock({
  detail,
  userScore,
  rank,
}: {
  detail: MediaDetail;
  userScore: number;
  rank: string | null;
}) {
  const avg = detail.summary.averageScore;
  const scores = detail.stats.scores;
  const votes = scores.reduce((n, s) => n + s.amount, 0);
  const max = Math.max(1, ...scores.map((s) => s.amount));
  const userBucket = userScore ? toScoreFormat(userScore, "POINT_10") * 10 : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-5">
        <span
          className={cn(
            "grid size-[6.5rem] shrink-0 place-items-center rounded-[1.75rem] border-4 bg-[var(--accent)] text-ink",
            STICKER,
            STICKER_TILT,
          )}
          style={{ "--tilt": "-5deg" } as CSSProperties}
        >
          <span className="font-display text-5xl leading-none">{avg ?? "—"}</span>
        </span>
        <div className="flex flex-col items-start gap-2.5">
          {rank && (
            <span
              className={cn(
                "rounded-[10px] border-[2.5px] bg-hanko px-3 py-1 text-sm font-black text-white",
                STICKER,
                STICKER_TILT,
              )}
              style={{ "--tilt": "3deg" } as CSSProperties}
            >
              {rank}
            </span>
          )}
          <p className="text-xs leading-relaxed text-paper-muted">
            {avg ? (
              <>
                Media sobre 100
                {votes > 0 && (
                  <>
                    <br />
                    de{" "}
                    <span className="font-bold text-paper">{votes.toLocaleString("es")} votos</span>
                  </>
                )}
              </>
            ) : (
              "Aún sin nota media"
            )}
          </p>
        </div>
      </div>

      {scores.length > 0 && (
        <div>
          <h3 className="mb-2.5 text-[0.7rem] font-bold tracking-[0.08em] text-paper-muted uppercase">
            Cómo puntúa la gente
          </h3>
          <div className="flex h-24 items-end gap-1.5" role="img" aria-label="Reparto de notas">
            {scores.map((s, i) => {
              const mine = userBucket === s.score;
              const tiles = s.amount ? Math.max(1, Math.round((s.amount / max) * MAX_TILES)) : 0;
              return (
                <Tooltip
                  key={s.score}
                  label={`${s.score / 10} sobre 10: ${s.amount.toLocaleString("es")} votos${mine ? " (tu nota)" : ""}`}
                >
                  <span className="group flex h-full flex-1 flex-col-reverse gap-[3px]">
                    {Array.from({ length: tiles }, (_, t) => (
                      <motion.span
                        // biome-ignore lint/suspicious/noArrayIndexKey: fichas idénticas apiladas
                        key={t}
                        className={cn(
                          "block h-2 shrink-0 rounded-[3px] transition-transform group-hover:-translate-y-0.5",
                          mine ? "bg-paper" : "bg-[var(--accent)]",
                        )}
                        initial={{ opacity: 0, y: -6 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.03 + t * 0.02 }}
                      />
                    ))}
                  </span>
                </Tooltip>
              );
            })}
          </div>
          <div className="mt-1.5 flex gap-1.5">
            {scores.map((s) => (
              <span
                key={s.score}
                className={cn(
                  "flex-1 text-center text-[0.65rem] tabular-nums",
                  userBucket === s.score ? "font-black text-paper" : "text-paper-muted",
                )}
              >
                {s.score / 10}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Qué hace la gente con este anime: una barra-pegatina con los colores de cada lista. */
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
        ["watching", "lo ve"],
        ["planning", "lo espera"],
      ]
    : [
        ["completed", "lo termina"],
        ["dropped", "lo deja"],
      ];
  return (
    <div>
      <h3 className="mb-2.5 text-[0.7rem] font-bold tracking-[0.08em] text-paper-muted uppercase">
        Qué hace la gente
      </h3>
      <div
        className={cn("flex h-7 overflow-hidden rounded-full border-[3px]", STICKER)}
        style={{ rotate: "-1deg" }}
      >
        {detail.stats.statuses
          .filter((s) => s.amount > 0)
          .map((s) => (
            <Tooltip key={s.status} label={`${STATUS_LABEL[s.status]}: ${pct(s.amount)}%`}>
              <motion.span
                className="h-full min-w-[5px] origin-left hover:brightness-110"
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
      <div className="mt-4 flex flex-wrap gap-2.5">
        {highlights.map(([status, text], i) => (
          <span
            key={status}
            className={cn(
              "rounded-[10px] border-[2.5px] px-3 py-1 text-sm font-black text-ink",
              STICKER,
              STICKER_TILT,
            )}
            style={
              {
                "--tilt": i === 0 ? "-3deg" : "2deg",
                backgroundColor: `var(--color-status-${status})`,
              } as CSSProperties
            }
          >
            {pct(amount(status))}% {text}
          </span>
        ))}
      </div>
    </div>
  );
}
