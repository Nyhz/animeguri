import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/app/query-client";
import type { MediaSummary } from "@/domain/media";
import { useEntry } from "@/library/hooks";
import { openInBrowser } from "@/platform/desktop";
import {
  type StremioAction,
  type StremioMatch,
  searchableInStremio,
  stremioAction,
  stremioMatchQuery,
} from "./find";
import { stremioUrl } from "./reverse";

/**
 * Qué abriría "Ver en Stremio" para este anime y cómo abrirlo. Busca en el catálogo de Stremio
 * al montar: úsalo solo donde se ve el botón (la ficha, el menú contextual abierto), nunca por
 * tarjeta.
 */
export function useStremio(media: MediaSummary): {
  action: StremioAction;
  /** Aún se está buscando: el botón dirá qué abre cuando termine. */
  pending: boolean;
  open: () => Promise<void>;
} {
  const entry = useEntry(media.id);
  const searchable = searchableInStremio(media);
  const match = useQuery({ ...stremioMatchQuery(media), enabled: searchable });
  const pending = searchable && match.isPending;

  async function open() {
    let found: StremioMatch | undefined = match.data;
    if (searchable && !found) {
      // Si aún no se sabe, se espera (en el peor caso, se abre la búsqueda).
      found = await queryClient.query(stremioMatchQuery(media)).catch(() => undefined);
    }
    // `openInBrowser` abre cualquier enlace con el sistema: el de Stremio abre la app.
    await openInBrowser(stremioUrl(stremioAction(media, entry, found).link));
  }

  return { action: stremioAction(media, entry, match.data), pending, open };
}

/** Texto para el botón y para el menú: qué se abre. */
export function stremioLabel({ link, episode }: StremioAction): string {
  switch (link.kind) {
    case "episode":
      return `Episodio ${episode}`;
    case "series":
      return "La serie";
    case "movie":
      return "La película";
    case "search":
      return "Buscar";
  }
}

/** Explicación larga (tooltip). */
export function stremioHint({ link, episode }: StremioAction, title: string): string {
  switch (link.kind) {
    case "episode":
      return `Abrir el episodio ${episode} en Stremio: allí eliges desde dónde verlo`;
    case "series":
      return "Abrir la serie en Stremio";
    case "movie":
      return "Abrir la película en Stremio: allí eliges desde dónde verla";
    case "search":
      return `No la encuentro en Stremio: buscar «${title}»`;
  }
}
