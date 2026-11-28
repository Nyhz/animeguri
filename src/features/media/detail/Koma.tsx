import { motion } from "motion/react";
import { type ReactNode, useState } from "react";
import { SOURCE_LABEL } from "@/catalog/labels";
import type { MediaDetail } from "@/catalog/types";
import { formatFuzzyDate } from "@/domain/media";
import { cn } from "@/lib/cn";
import { ExternalLink } from "@/lib/external-link";
import { useNow } from "@/lib/use-now";
import { RichText } from "@/ui/RichText";

/**
 * Los datos de la ficha como viñetas de manga (koma) de tamaños distintos, en vez de la columna
 * de datos de siempre. La sinopsis va en un recuadro de narración.
 */
export function Koma({ detail }: { detail: MediaDetail }) {
  const m = detail.summary;
  const start = formatFuzzyDate(detail.startDate);
  const end = formatFuzzyDate(detail.endDate);
  const studios = detail.studios.filter((s) => s.isMain).map((s) => s.name);
  const ranking =
    detail.rankings.find((r) => r.context === "highest rated" && r.allTime) ??
    detail.rankings.find((r) => r.context === "highest rated" && r.year);
  const popular =
    detail.rankings.find((r) => r.context === "most popular" && r.allTime) ??
    detail.rankings.find((r) => r.context === "most popular" && r.year);

  return (
    <div className="grid auto-rows-[minmax(7.5rem,auto)] grid-cols-6 gap-3">
      <Panel className="col-span-2 row-span-2 grid place-items-center">
        <ScoreGauge score={m.averageScore} />
      </Panel>

      <Panel className="col-span-4 row-span-2 bg-paper text-ink [--accent:var(--color-ink)]">
        <span className="font-display absolute top-4 right-5 text-4xl leading-none text-ink/10">
          語
        </span>
        <h3 className="font-display text-lg">Sinopsis</h3>
        {detail.description ? (
          <RichText
            source={detail.description}
            clampLines={7}
            className="mt-2 text-ink [&_p]:text-ink/85"
          />
        ) : (
          <p className="mt-2 text-ink/60">AniList aún no tiene sinopsis de este anime.</p>
        )}
      </Panel>

      {m.nextAiring && (
        <Countdown episode={m.nextAiring.episode} airingAt={m.nextAiring.airingAt} />
      )}

      <Fact
        className="col-span-2"
        label={studios.length > 1 ? "Estudios" : "Estudio"}
        value={studios.join(", ") || "—"}
        big
      />
      <Fact
        className={m.nextAiring ? "col-span-2" : "col-span-2"}
        label="Emisión"
        value={start && end && start !== end ? `${start} – ${end}` : (start ?? "Por anunciar")}
      />
      {!m.nextAiring && (
        <Fact
          className="col-span-2"
          label="Obra original"
          value={detail.source ? (SOURCE_LABEL[detail.source] ?? detail.source) : "—"}
          big
        />
      )}
      <Fact
        className="col-span-1"
        label="Por episodio"
        value={detail.duration ? `${detail.duration} min` : "—"}
        big
      />
      <Fact
        className="col-span-1"
        label="Ranking"
        value={ranking ? `#${ranking.rank}` : "—"}
        note={ranking ? (ranking.allTime ? "de siempre" : `de ${ranking.year}`) : undefined}
        big
      />
      <Fact
        className="col-span-2"
        label="En listas de"
        value={detail.popularity !== null ? detail.popularity.toLocaleString("es") : "—"}
        note={
          popular
            ? `#${popular.rank} en popularidad ${popular.allTime ? "de siempre" : `de ${popular.year}`}`
            : "usuarios de AniList"
        }
        big
      />
      {m.nextAiring && (
        <Fact
          className="col-span-2"
          label="Obra original"
          value={detail.source ? (SOURCE_LABEL[detail.source] ?? detail.source) : "—"}
          big
        />
      )}

      <Tags detail={detail} />

      <Panel className="col-span-2 flex flex-col justify-between">
        <h3 className="text-xs text-paper-muted">También en</h3>
        <div className="flex flex-col gap-1.5 text-sm font-bold">
          <ExternalLink
            href={`https://anilist.co/anime/${m.id}`}
            className="hover:text-[var(--accent)]"
          >
            AniList ↗
          </ExternalLink>
          {m.idMal && (
            <ExternalLink
              href={`https://myanimelist.net/anime/${m.idMal}`}
              className="hover:text-[var(--accent)]"
            >
              MyAnimeList ↗
            </ExternalLink>
          )}
        </div>
      </Panel>
    </div>
  );
}

function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", stiffness: 220, damping: 26 }}
      className={cn(
        "relative overflow-hidden rounded-xl border-2 border-paper/12 bg-ink-raised/60 p-5",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

function Fact({
  label,
  value,
  note,
  big,
  className,
}: {
  label: string;
  value: string;
  note?: string | undefined;
  big?: boolean;
  className?: string;
}) {
  return (
    <Panel className={cn("flex flex-col justify-between", className)}>
      <h3 className="text-xs text-paper-muted">{label}</h3>
      <div>
        <p
          className={cn(
            "leading-tight select-text",
            big ? "font-display text-2xl" : "text-base font-bold",
          )}
        >
          {value}
        </p>
        {note && <p className="mt-1 text-xs text-paper-muted">{note}</p>}
      </div>
    </Panel>
  );
}

/** Nota media de AniList como una aguja circular que se llena al entrar en pantalla. */
function ScoreGauge({ score }: { score: number | null }) {
  const r = 64;
  const c = 2 * Math.PI * r;
  const ratio = (score ?? 0) / 100;
  return (
    <div className="relative grid place-items-center">
      <svg width="170" height="170" viewBox="0 0 170 170" className="-rotate-90" aria-hidden>
        <circle
          cx="85"
          cy="85"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="14"
          className="text-ink-line"
        />
        <motion.circle
          cx="85"
          cy="85"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - ratio) }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 40, damping: 14, delay: 0.15 }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="font-display text-5xl leading-none">{score ?? "—"}</p>
        <p className="mt-1.5 text-xs text-paper-muted">media en AniList</p>
      </div>
    </div>
  );
}

/** Cuenta atrás en directo al próximo episodio, con segundos. */
function Countdown({ episode, airingAt }: { episode: number; airingAt: number }) {
  const now = useNow(1000);
  const ms = Math.max(0, airingAt - now);
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const min = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const parts: [number, string][] = [
    [d, "d"],
    [h, "h"],
    [min, "min"],
    [s, "s"],
  ];
  return (
    <Panel className="col-span-2 flex flex-col justify-between border-[var(--accent)]/50">
      <h3 className="flex items-center gap-2 text-xs text-paper-muted">
        <span className="size-2 animate-pulse rounded-full bg-hanko motion-reduce:animate-none" />
        Episodio {episode}
      </h3>
      <p className="font-display flex items-baseline gap-2 text-3xl tabular-nums">
        {ms === 0
          ? "Emitiéndose"
          : parts
              .filter(([v], i) => v > 0 || i >= 2)
              .map(([v, unit]) => (
                <span key={unit}>
                  {v}
                  <span className="ml-0.5 text-sm text-paper-muted">{unit}</span>
                </span>
              ))}
      </p>
    </Panel>
  );
}

function Tags({ detail }: { detail: MediaDetail }) {
  const [spoilers, setSpoilers] = useState(false);
  const tags = detail.tags.filter((t) => spoilers || !t.isSpoiler).slice(0, 16);
  const hidden = detail.tags.filter((t) => t.isSpoiler).length;
  if (!detail.tags.length) return null;
  return (
    <Panel className="col-span-4">
      <h3 className="mb-3 text-xs text-paper-muted">De qué va</h3>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <span
            key={t.name}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-bold",
              t.isSpoiler ? "bg-hanko/20 text-hanko" : "bg-ink text-paper/85",
            )}
            style={
              t.rank !== null && !t.isSpoiler
                ? { opacity: 0.55 + (t.rank / 100) * 0.45 }
                : undefined
            }
          >
            {t.name}
          </span>
        ))}
        {hidden > 0 && (
          <button
            type="button"
            onClick={() => setSpoilers((v) => !v)}
            className="rounded-full border border-dashed border-ink-line px-3 py-1 text-xs text-paper-muted hover:text-paper"
          >
            {spoilers ? "Ocultar spoilers" : `Ver ${hidden} con spoilers`}
          </button>
        )}
      </div>
    </Panel>
  );
}
