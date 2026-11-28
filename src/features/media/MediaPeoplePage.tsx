import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { mediaDetailQuery } from "@/catalog/media-detail";
import { mediaCharactersQuery, mediaStaffQuery } from "@/catalog/media-people";
import { readableAccent } from "@/lib/color";
import { PersonCard } from "@/ui/PersonCard";
import { ErrorState, LoadMore } from "@/ui/states";
import { CharacterGrid } from "./CharacterGrid";

/** Cabecera común: vuelve a la ficha y usa su color (ya está en caché, no cuesta peticiones). */
function PeopleLayout({ id, title, children }: { id: number; title: string; children: ReactNode }) {
  const detail = useQuery(mediaDetailQuery(id));
  const summary = detail.data?.summary;
  const accent = readableAccent(summary?.cover.color);
  return (
    <div
      className="px-10 pt-12 pb-20"
      style={accent ? ({ "--accent": accent } as CSSProperties) : undefined}
    >
      <Link
        to="/anime/$id"
        params={{ id }}
        className="inline-flex items-center gap-1.5 text-sm text-paper-muted hover:text-paper"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {summary?.title.display ?? "Volver a la ficha"}
      </Link>
      <h1 className="mt-3 mb-8 text-4xl font-bold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

export function MediaCharactersPage({ id }: { id: number }) {
  const query = useInfiniteQuery(mediaCharactersQuery(id));
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <PeopleLayout id={id} title="Personajes">
      {query.isError && (
        <ErrorState
          title="No se han podido cargar los personajes."
          error={query.error}
          onRetry={() => query.refetch()}
        />
      )}
      {query.isPending && <p className="text-paper-muted">Cargando personajes…</p>}
      {items.length > 0 && <CharacterGrid items={items} />}
      <LoadMore
        hasMore={Boolean(query.hasNextPage)}
        loading={query.isFetchingNextPage}
        onLoadMore={() => query.fetchNextPage()}
      />
    </PeopleLayout>
  );
}

export function MediaStaffPage({ id }: { id: number }) {
  const query = useInfiniteQuery(mediaStaffQuery(id));
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <PeopleLayout id={id} title="Staff">
      {query.isError && (
        <ErrorState
          title="No se ha podido cargar el staff."
          error={query.error}
          onRetry={() => query.refetch()}
        />
      )}
      {query.isPending && <p className="text-paper-muted">Cargando staff…</p>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-x-6 gap-y-4">
        {items.map((s) => (
          <PersonCard
            key={`${s.staff.id}-${s.role}`}
            person={s.staff}
            kind="staff"
            subtitle={s.role}
          />
        ))}
      </div>
      <LoadMore
        hasMore={Boolean(query.hasNextPage)}
        loading={query.isFetchingNextPage}
        onLoadMore={() => query.fetchNextPage()}
      />
    </PeopleLayout>
  );
}
