import { useQuery } from "@tanstack/react-query";
import { seasonQuery } from "@/catalog/season";
import { SEASON_KANJI, SEASON_LABEL, seasonOf } from "@/domain/media";
import { useNow } from "@/lib/use-now";
import { MediaCard, MediaCardSkeleton } from "@/ui/MediaCard";

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-5 gap-y-8";

export function HomePage() {
  const { season, year } = seasonOf(new Date());
  const query = useQuery(seasonQuery(season, year));
  const now = useNow();

  return (
    <div className="px-10 pb-16">
      <header className="flex items-end gap-6 pt-12 pb-10">
        <span
          aria-hidden
          className="text-[8.5rem] leading-[0.8] font-black text-[var(--accent)] select-none"
        >
          {SEASON_KANJI[season]}
        </span>
        <div className="pb-1">
          <h1 className="text-4xl font-bold tracking-tight">
            {SEASON_LABEL[season]} {year}
          </h1>
          <p className="mt-2 max-w-prose text-paper-muted">
            Lo que se emite esta temporada, de más a menos popular.
          </p>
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
