import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { type CSSProperties, useEffect, useState } from "react";
import { RELATION_LABEL, SOURCE_LABEL } from "@/catalog/labels";
import { mediaDetailQuery } from "@/catalog/media-detail";
import type { MediaDetail } from "@/catalog/types";
import {
  FORMAT_LABEL,
  formatFuzzyDate,
  MEDIA_STATUS_LABEL,
  type MediaSummary,
  SEASON_LABEL,
} from "@/domain/media";
import { readableAccent } from "@/lib/color";
import { ExternalLink } from "@/lib/external-link";
import { formatCountdown } from "@/lib/time";
import { useNow } from "@/lib/use-now";
import { verticalTitle } from "@/lib/vertical-title";
import { CompletionStamp } from "@/library/ui/CompletionStamp";
import { ListActions } from "@/library/ui/ListActions";
import { coverLayoutId, MEDIA_GRID_SMALL, MediaCard } from "@/ui/MediaCard";
import { PersonCard } from "@/ui/PersonCard";
import { RichText } from "@/ui/RichText";
import { Section } from "@/ui/Section";
import { ErrorState } from "@/ui/states";
import { TiltCover } from "@/ui/TiltCover";
import { rememberMedia } from "../search/recent";
import { CharacterGrid } from "./CharacterGrid";

export function mediaDetailLine(m: MediaSummary): string {
  return [
    m.format ? FORMAT_LABEL[m.format] : null,
    m.seasonYear,
    m.episodes ? `${m.episodes} ep` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

export function MediaPage({ id }: { id: number }) {
  const query = useQuery(mediaDetailQuery(id));

  useEffect(() => {
    if (query.data) rememberMedia(query.data.summary, mediaDetailLine(query.data.summary));
  }, [query.data]);

  if (query.isPending) return <MediaPageSkeleton id={id} />;
  if (query.isError) {
    return (
      <div className="px-10 pt-16">
        <ErrorState
          title="No se ha podido cargar este anime."
          error={query.error}
          onRetry={() => query.refetch()}
        />
      </div>
    );
  }
  return <MediaView detail={query.data} />;
}

function MediaView({ detail }: { detail: MediaDetail }) {
  const m = detail.summary;
  const accent = readableAccent(m.cover.color);
  const style = accent ? ({ "--accent": accent } as CSSProperties) : undefined;
  // El título nativo en vertical solo si es corto: uno largo ocuparía toda la altura.
  const native = verticalTitle(m.title.native);

  return (
    <article style={style} className="pb-20">
      <Banner media={m} />

      <div className="relative px-10">
        {native && (
          <span
            aria-hidden
            className="tategaki absolute top-8 right-10 text-5xl leading-none font-black text-[var(--accent)] opacity-90"
          >
            {native}
          </span>
        )}

        <header className="-mt-36 flex items-end gap-10">
          <Cover media={m} />
          <div className={native ? "min-w-0 pr-24 pb-1" : "min-w-0 pb-1"}>
            <h1 className="font-display text-4xl leading-[1.15] text-balance select-text">
              {m.title.display}
            </h1>
            <AltTitles media={m} />
            <MetaLine detail={detail} />
            <ListActions media={m} />
          </div>
        </header>

        <div className="mt-10 grid grid-cols-[13rem_minmax(0,1fr)] gap-10">
          <Facts detail={detail} />

          <div className="min-w-0">
            <Airing media={m} />
            <RichText source={detail.description} clampLines={6} />
            <Tags detail={detail} />

            {detail.relations.length > 0 && (
              <Section title="Relaciones">
                <div className={MEDIA_GRID_SMALL}>
                  {detail.relations.map((r) => (
                    <MediaCard
                      key={`${r.relation}-${r.media.id}`}
                      media={r.media}
                      label={RELATION_LABEL[r.relation]}
                    />
                  ))}
                </div>
              </Section>
            )}

            {detail.characters.items.length > 0 && (
              <Section
                title="Personajes"
                action={
                  detail.characters.hasMore && <SeeAll to="/anime/$id/characters" id={m.id} />
                }
              >
                <CharacterGrid items={detail.characters.items} />
              </Section>
            )}

            {detail.staff.items.length > 0 && (
              <Section
                title="Staff"
                action={detail.staff.hasMore && <SeeAll to="/anime/$id/staff" id={m.id} />}
              >
                <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-x-6 gap-y-4">
                  {detail.staff.items.map((s) => (
                    <PersonCard
                      key={`${s.staff.id}-${s.role}`}
                      person={s.staff}
                      kind="staff"
                      subtitle={s.role}
                    />
                  ))}
                </div>
              </Section>
            )}

            {detail.recommendations.length > 0 && (
              <Section title="Si te gusta, prueba">
                <div className={MEDIA_GRID_SMALL}>
                  {detail.recommendations.map((r) => (
                    <MediaCard key={r.id} media={r} />
                  ))}
                </div>
              </Section>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function SeeAll({ to, id }: { to: "/anime/$id/characters" | "/anime/$id/staff"; id: number }) {
  return (
    <Link
      to={to}
      params={{ id }}
      className="text-sm font-medium text-[var(--accent)] hover:underline"
    >
      Ver todos
    </Link>
  );
}

function Banner({ media }: { media: MediaSummary }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative h-72 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${media.cover.color ?? "#2a2547"}55, transparent 70%)`,
        }}
      />
      {media.bannerUrl && (
        <img
          src={media.bannerUrl}
          alt=""
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${loaded ? "opacity-70" : "opacity-0"}`}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/40 to-ink" />
    </div>
  );
}

function Cover({ media }: { media: MediaSummary }) {
  return (
    <div className="group relative z-10 w-52 shrink-0">
      <TiltCover
        layoutId={coverLayoutId(media.id)}
        max={6}
        className="aspect-[2/3] rounded-xl shadow-2xl shadow-black/60 ring-1 ring-white/10"
        style={{ backgroundColor: media.cover.color ?? "var(--color-ink-raised)" }}
      >
        {media.cover.url && (
          <img src={media.cover.url} alt="" draggable={false} className="size-full object-cover" />
        )}
        <CompletionStamp mediaId={media.id} size="lg" />
      </TiltCover>
    </div>
  );
}

function AltTitles({ media }: { media: MediaSummary }) {
  const alts = [media.title.english, media.title.romaji].filter(
    (t, i, all): t is string => Boolean(t) && t !== media.title.display && all.indexOf(t) === i,
  );
  if (!alts.length) return null;
  return <p className="mt-2 text-paper-muted select-text">{alts.join(" / ")}</p>;
}

function MetaLine({ detail }: { detail: MediaDetail }) {
  const m = detail.summary;
  const items = [
    m.format && FORMAT_LABEL[m.format],
    m.episodes && `${m.episodes} episodios`,
    m.season && m.seasonYear && `${SEASON_LABEL[m.season]} ${m.seasonYear}`,
    m.status && MEDIA_STATUS_LABEL[m.status],
  ].filter(Boolean);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
      {m.averageScore !== null && (
        <span className="flex items-baseline gap-1.5">
          <span className="font-display text-3xl text-[var(--accent)]">{m.averageScore}</span>
          <span className="text-paper-muted">/ 100 en AniList</span>
        </span>
      )}
      {items.map((item) => (
        <span key={String(item)} className="text-paper/80">
          {item}
        </span>
      ))}
    </div>
  );
}

function Airing({ media }: { media: MediaSummary }) {
  const now = useNow(30_000);
  if (!media.nextAiring) return null;
  const ms = media.nextAiring.airingAt - now;
  return (
    <p className="mb-6 inline-flex items-baseline gap-2 rounded-md border border-[var(--accent)]/40 px-3 py-2 text-sm">
      <span className="font-bold text-[var(--accent)]">Episodio {media.nextAiring.episode}</span>
      <span className="text-paper/80">
        {ms > 0 ? `en ${formatCountdown(ms)}` : "emitiéndose ahora"}
      </span>
    </p>
  );
}

function Tags({ detail }: { detail: MediaDetail }) {
  const [showSpoilers, setShowSpoilers] = useState(false);
  const visible = detail.tags.filter((t) => showSpoilers || !t.isSpoiler).slice(0, 14);
  const spoilerCount = detail.tags.filter((t) => t.isSpoiler).length;
  if (!detail.tags.length) return null;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      {visible.map((t) => (
        <span
          key={t.name}
          title={t.rank !== null ? `Relevancia ${t.rank}%` : undefined}
          className={`rounded-full border px-2.5 py-0.5 text-xs ${t.isSpoiler ? "border-status-dropped/50 text-status-dropped" : "border-ink-line text-paper/80"}`}
        >
          {t.name}
        </span>
      ))}
      {spoilerCount > 0 && (
        <button
          type="button"
          onClick={() => setShowSpoilers((v) => !v)}
          className="text-xs text-paper-muted hover:text-paper"
        >
          {showSpoilers ? "Ocultar etiquetas con spoilers" : `Mostrar ${spoilerCount} con spoilers`}
        </button>
      )}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  if (children === null || children === undefined || children === "" || children === false)
    return null;
  return (
    <div>
      <dt className="text-xs text-paper-muted">{label}</dt>
      <dd className="mt-0.5 text-sm select-text">{children}</dd>
    </div>
  );
}

function Facts({ detail }: { detail: MediaDetail }) {
  const m = detail.summary;
  const start = formatFuzzyDate(detail.startDate);
  const end = formatFuzzyDate(detail.endDate);
  const aired = start && end && start !== end ? `${start} – ${end}` : start;
  const studios = detail.studios.filter((s) => s.isMain);
  const topRank = detail.rankings.find((r) => r.context === "highest rated" && r.allTime);
  const yearRank = detail.rankings.find((r) => r.context === "highest rated" && r.year);

  return (
    <aside className="space-y-6">
      <dl className="space-y-3.5">
        <Fact label="Emisión">{aired}</Fact>
        <Fact label="Duración">{detail.duration && `${detail.duration} min por episodio`}</Fact>
        <Fact label={studios.length > 1 ? "Estudios" : "Estudio"}>
          {studios.map((s) => s.name).join(", ")}
        </Fact>
        <Fact label="Obra original">
          {detail.source && (SOURCE_LABEL[detail.source] ?? detail.source)}
        </Fact>
        <Fact label="Ranking">
          {topRank
            ? `#${topRank.rank} mejor valorado de siempre`
            : yearRank && `#${yearRank.rank} mejor valorado de ${yearRank.year}`}
        </Fact>
        <Fact label="Popularidad">
          {detail.popularity !== null && `${detail.popularity.toLocaleString("es")} usuarios`}
        </Fact>
        <Fact label="Otros títulos">{detail.synonyms.slice(0, 4).join(", ")}</Fact>
        {m.idMal && (
          <Fact label="Enlaces">
            <span className="flex gap-3">
              <ExternalLink
                href={`https://anilist.co/anime/${m.id}`}
                className="hover:text-[var(--accent)]"
              >
                AniList
              </ExternalLink>
              <ExternalLink
                href={`https://myanimelist.net/anime/${m.idMal}`}
                className="hover:text-[var(--accent)]"
              >
                MyAnimeList
              </ExternalLink>
            </span>
          </Fact>
        )}
      </dl>

      {detail.genres.length > 0 && (
        <div>
          <h3 className="text-xs text-paper-muted">Géneros</h3>
          <p className="mt-1 text-sm">{detail.genres.join(", ")}</p>
        </div>
      )}

      {detail.streaming.length > 0 && (
        <div>
          <h3 className="text-xs text-paper-muted">Dónde verlo</h3>
          <ul className="mt-2 space-y-1.5">
            {detail.streaming.map((l) => (
              <li key={l.url}>
                <ExternalLink
                  href={l.url}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-ink-raised"
                >
                  {l.iconUrl && (
                    <span
                      className="grid size-5 place-items-center rounded"
                      style={{ backgroundColor: l.color ?? "transparent" }}
                    >
                      <img src={l.iconUrl} alt="" className="size-3.5" />
                    </span>
                  )}
                  {l.site}
                </ExternalLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

function MediaPageSkeleton({ id }: { id: number }) {
  return (
    <div aria-busy className="pb-20">
      <div className="h-72 bg-gradient-to-b from-ink-raised to-ink" />
      <div className="px-10">
        <div className="-mt-36 flex items-end gap-8">
          <motion.div
            layoutId={coverLayoutId(id)}
            className="aspect-[2/3] w-52 shrink-0 rounded-lg bg-ink-raised"
          />
          <div className="flex-1 space-y-3 pb-2">
            <div className="h-9 w-2/3 rounded bg-ink-raised" />
            <div className="h-4 w-1/3 rounded bg-ink-raised" />
          </div>
        </div>
      </div>
    </div>
  );
}
