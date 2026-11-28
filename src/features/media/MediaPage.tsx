import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { type CSSProperties, useEffect, useRef } from "react";
import { mediaDetailQuery } from "@/catalog/media-detail";
import type { MediaDetail } from "@/catalog/types";
import { FORMAT_LABEL, type MediaSummary } from "@/domain/media";
import { readableAccent } from "@/lib/color";
import { useEntry } from "@/library/hooks";
import { coverLayoutId } from "@/ui/MediaCard";
import { ErrorState } from "@/ui/states";
import { rememberMedia } from "../search/recent";
import { CharacterDeck } from "./detail/CharacterDeck";
import { CreditsRoll } from "./detail/CreditsRoll";
import { EpisodeFilm } from "./detail/EpisodeFilm";
import { FranchiseRoute } from "./detail/FranchiseRoute";
import { Hero } from "./detail/Hero";
import { Koma } from "./detail/Koma";
import { SectionTitle } from "./detail/SectionTitle";
import { SpineShelf } from "./detail/SpineShelf";
import { StickyBar } from "./detail/StickyBar";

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
  const heroRef = useRef<HTMLElement>(null);
  const entry = useEntry(m.id);

  return (
    <article style={style} className="pb-24">
      <StickyBar media={m} heroRef={heroRef} />
      <Hero ref={heroRef} detail={detail} />

      <div className="space-y-20 px-14">
        <EpisodeFilm media={m} entry={entry} />
        <Koma detail={detail} />
        <FranchiseRoute media={m} relations={detail.relations} />

        {detail.characters.items.length > 0 && (
          <section>
            <SectionTitle
              kanji="人"
              title="Personajes"
              hint="Pasa el ratón por una carta para ver quién le pone la voz."
              action={detail.characters.hasMore && <SeeAll to="/anime/$id/characters" id={m.id} />}
            />
            <CharacterDeck items={detail.characters.items} />
          </section>
        )}

        {detail.staff.items.length > 0 && (
          <section>
            <SectionTitle
              kanji="制"
              title="Créditos"
              hint="Quién está detrás."
              action={detail.staff.hasMore && <SeeAll to="/anime/$id/staff" id={m.id} />}
            />
            <CreditsRoll items={detail.staff.items} />
          </section>
        )}

        {detail.recommendations.length > 0 && (
          <section>
            <SectionTitle
              kanji="棚"
              title="Para tu estantería"
              hint="Lo que recomienda quien ha visto este anime."
            />
            <SpineShelf items={detail.recommendations} />
          </section>
        )}
      </div>
    </article>
  );
}

function SeeAll({ to, id }: { to: "/anime/$id/characters" | "/anime/$id/staff"; id: number }) {
  return (
    <Link
      to={to}
      params={{ id }}
      className="rounded-full border border-ink-line px-4 py-2 text-sm font-bold transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
    >
      Ver todos
    </Link>
  );
}

function MediaPageSkeleton({ id }: { id: number }) {
  return (
    <div aria-busy className="flex items-center gap-14 px-14 pt-28 pb-14">
      <motion.div
        layoutId={coverLayoutId(id)}
        className="aspect-[2/3] w-60 shrink-0 animate-pulse rounded-md bg-ink-raised motion-reduce:animate-none"
      />
      <div className="flex-1 space-y-4">
        <div className="h-6 w-1/3 rounded-full bg-ink-raised" />
        <div className="h-14 w-3/4 rounded-xl bg-ink-raised" />
        <div className="h-5 w-1/4 rounded-full bg-ink-raised" />
      </div>
    </div>
  );
}
