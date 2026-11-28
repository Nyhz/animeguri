import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { type CSSProperties, useDeferredValue, useEffect, useRef, useState } from "react";
import { usePageTitle } from "@/app/history";
import { mediaDetailQuery } from "@/catalog/media-detail";
import type { MediaDetail } from "@/catalog/types";
import { FORMAT_LABEL, type MediaSummary } from "@/domain/media";
import { readableAccent } from "@/lib/color";
import { useEntry } from "@/library/hooks";
import { coverLayoutId, handedOffMedia } from "@/ui/MediaCard";
import { SectionTitle } from "@/ui/SectionTitle";
import { ErrorState } from "@/ui/states";
import { rememberMedia } from "../search/recent";
import { AboutSection } from "./detail/AboutSection";
import { CharacterDeck } from "./detail/CharacterDeck";
import { EpisodeFilm } from "./detail/EpisodeFilm";
import { FranchiseRoute } from "./detail/FranchiseRoute";
import { Hero } from "./detail/Hero";
import { RecommendationsRow } from "./detail/RecommendationsRow";
import { SeeAll } from "./detail/SeeAll";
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
  // Mientras llega la ficha, el resumen de la tarjeta pulsada (o de tu lista) basta para pintar la
  // cabecera: portada, título, formato… Así el estuche es el mismo de principio a fin y la
  // transición desde la tarjeta no da saltos al llegar los datos.
  const libraryMedia = useEntry(id)?.media;
  const summary = query.data?.summary ?? handedOffMedia(id) ?? libraryMedia;

  useEffect(() => {
    if (query.data) rememberMedia(query.data.summary, mediaDetailLine(query.data.summary));
  }, [query.data]);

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
  if (!summary) return <MediaPageSkeleton id={id} />;
  return <MediaView media={summary} detail={query.data} />;
}

function MediaView({ media: m, detail }: { media: MediaSummary; detail: MediaDetail | undefined }) {
  // El cuerpo (sinopsis, personajes, recomendaciones…) es mucho de montar de golpe: si llega con
  // la portada aún volando desde la tarjeta, la congelaba unos 100 ms y luego saltaba. Así que,
  // si la ficha no estaba en caché, se espera a que la portada llegue (o 0,8 s como mucho) y se
  // monta como trabajo diferido, que React puede interrumpir.
  const [waitForCover] = useState(() => !detail);
  const [coverSettled, setCoverSettled] = useState(false);
  useEffect(() => {
    if (!waitForCover) return;
    const timer = setTimeout(() => setCoverSettled(true), 800);
    return () => clearTimeout(timer);
  }, [waitForCover]);
  const deferred = useDeferredValue(detail);
  const body = !waitForCover || coverSettled ? deferred : undefined;
  const accent = readableAccent(m.cover.color);
  const style = accent ? ({ "--accent": accent } as CSSProperties) : undefined;
  const heroRef = useRef<HTMLElement>(null);
  const entry = useEntry(m.id);
  usePageTitle(m.title.display);

  return (
    <article style={style} className="pb-24" aria-busy={!detail}>
      <StickyBar media={m} heroRef={heroRef} />
      <Hero ref={heroRef} media={m} detail={detail} onCoverSettled={() => setCoverSettled(true)} />

      <div className="space-y-20 px-14">
        <EpisodeFilm media={m} entry={entry} />
        {body ? (
          <>
            <AboutSection detail={body} />
            <FranchiseRoute media={m} relations={body.relations} />

            {body.characters.items.length > 0 && (
              <section>
                <SectionTitle
                  kanji="人"
                  title="Personajes"
                  hint="Pasa el ratón por el círculo de cada carta para ver a su actor de voz."
                  action={
                    body.characters.hasMore && <SeeAll to="/anime/$id/characters" id={m.id} />
                  }
                />
                <CharacterDeck items={body.characters.items} />
              </section>
            )}

            {body.recommendations.length > 0 && (
              <section>
                <SectionTitle
                  kanji="薦"
                  title="Si te ha gustado"
                  hint="Lo que recomienda la gente que ha visto este anime."
                />
                <RecommendationsRow items={body.recommendations} />
              </section>
            )}
          </>
        ) : (
          <BodySkeleton />
        )}
      </div>
    </article>
  );
}

/** Lo que falta de la ficha mientras llega: la sinopsis y la ficha de datos. */
function BodySkeleton() {
  return (
    <div aria-hidden className="grid grid-cols-[minmax(0,1fr)_22rem] items-start gap-14">
      <div className="space-y-3">
        <div className="mb-6 h-10 w-56 rounded-xl bg-ink-raised" />
        <div className="h-4 w-full rounded-full bg-ink-raised/70" />
        <div className="h-4 w-11/12 rounded-full bg-ink-raised/70" />
        <div className="h-4 w-4/5 rounded-full bg-ink-raised/70" />
      </div>
      <div className="h-96 animate-pulse rounded-3xl bg-ink-raised/60 motion-reduce:animate-none" />
    </div>
  );
}

/** Sin nada que pintar aún (se entró por enlace directo): un esqueleto mínimo. */
function MediaPageSkeleton({ id }: { id: number }) {
  return (
    <div aria-busy className="flex items-center gap-14 px-14 pt-32 pb-14">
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
