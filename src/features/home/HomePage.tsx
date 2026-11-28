import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { usePageTitle } from "@/app/history";
import { seasonQuery } from "@/catalog/season";
import { SEASON_KANJI, SEASON_LABEL, seasonOf } from "@/domain/media";
import { useNow } from "@/lib/use-now";
import { MEDIA_GRID as GRID, MediaCard, MediaCardSkeleton } from "@/ui/MediaCard";

export function HomePage() {
  const { season, year } = seasonOf(new Date());
  const query = useQuery(seasonQuery(season, year));
  usePageTitle(`${SEASON_LABEL[season]} ${year}`);
  const now = useNow();

  return (
    <div className="px-10 pb-16">
      <header className="relative -mx-10 mb-2 overflow-hidden px-10 pt-24 pb-10">
        <span
          aria-hidden
          className="screentone screentone-fade absolute inset-0 text-sakura opacity-20"
        />
        <div className="relative flex items-end gap-7">
          <motion.span
            aria-hidden
            initial={{ scale: 1.6, rotate: -18, opacity: 0 }}
            animate={{ scale: 1, rotate: -6, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            className="font-display grid size-36 shrink-0 place-items-center rounded-[2rem] border-4 border-sakura text-[6.5rem] leading-none text-sakura select-none"
          >
            {SEASON_KANJI[season]}
          </motion.span>
          <div className="pb-2">
            <h1 className="font-display text-6xl">
              {SEASON_LABEL[season]} {year}
            </h1>
            <p className="mt-2 max-w-prose text-paper-muted">
              Lo que se emite esta temporada, de más a menos popular. Pasa el ratón por una portada
              para añadirla a tu lista.
            </p>
          </div>
        </div>
      </header>

      {query.isPending && (
        <div className={GRID}>
          {Array.from({ length: 18 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: placeholders estáticos
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      )}

      {query.isError && (
        <div className="max-w-prose rounded-lg border border-ink-line p-6">
          <p className="font-medium">No se ha podido cargar la temporada desde AniList.</p>
          <p className="mt-1 text-sm text-paper-muted">{query.error.message}</p>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="mt-4 rounded-md bg-paper px-4 py-2 text-sm font-medium text-ink hover:bg-white"
          >
            Reintentar
          </button>
        </div>
      )}

      {query.isSuccess && (
        <div className={GRID}>
          {query.data.map((media) => (
            <MediaCard key={media.id} media={media} now={now} />
          ))}
        </div>
      )}
    </div>
  );
}
