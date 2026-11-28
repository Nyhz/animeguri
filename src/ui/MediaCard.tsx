import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { FORMAT_LABEL, type MediaSummary } from "@/domain/media";
import { cn } from "@/lib/cn";
import { readableAccent } from "@/lib/color";
import { formatCountdown } from "@/lib/time";
import { setStatus } from "@/library/actions";
import { useEntry } from "@/library/hooks";
import { CompletionStamp } from "@/library/ui/CompletionStamp";
import { EntryContextMenu } from "@/library/ui/EntryContextMenu";
import { StatusPicker } from "@/library/ui/StatusPicker";
import { TiltCover } from "./TiltCover";
import { Tooltip } from "./Tooltip";

interface MediaCardProps {
  media: MediaSummary;
  /** Hora actual para la cuenta atrás; la pasa el padre para no tener un timer por tarjeta. */
  now?: number;
  /** Contexto de la tarjeta encima del título: "Secuela", "Principal"… */
  label?: string | undefined;
  /** Sustituye a la línea de estudio y formato. */
  subtitle?: ReactNode;
}

/** `layoutId` compartido entre la portada de la tarjeta y la de la ficha (transición). */
export function coverLayoutId(id: number): string {
  return `cover-${id}`;
}

/*
 * Portada "en mano": al pulsar una tarjeta se apunta su portada para que el esqueleto de la ficha
 * (mientras carga) la muestre ya. Si no, la primera vez la transición movía un recuadro vacío y
 * la imagen aparecía después. Es la misma URL, así que el navegador ya la tiene.
 */
const handedOff = new Map<number, MediaSummary["cover"]>();

export function handOffCover(media: MediaSummary): void {
  handedOff.set(media.id, media.cover);
}

export function handedOffCover(id: number): MediaSummary["cover"] | undefined {
  return handedOff.get(id);
}

/**
 * Tarjeta de catálogo: portada que se inclina con el ratón, sello si ya está en tu lista y un
 * botón para añadirla a Plan to Watch sin abrir la ficha. Clic derecho para el resto.
 */
export function MediaCard({ media, now, label, subtitle }: MediaCardProps) {
  const [loaded, setLoaded] = useState(false);
  const isAnime = media.type === "ANIME";
  const entry = useEntry(media.id);
  const defaultSubtitle = [
    media.studio,
    media.format ? FORMAT_LABEL[media.format] : null,
    media.seasonYear,
  ]
    .filter(Boolean)
    .join(", ");

  const cover = (
    <TiltCover
      layoutId={isAnime ? coverLayoutId(media.id) : undefined}
      className="aspect-[2/3] rounded-xl shadow-lg shadow-black/40 ring-1 ring-white/5 transition-shadow group-focus-within:ring-2 group-focus-within:ring-[var(--accent)] group-hover:shadow-2xl group-hover:shadow-black/60"
      style={{ backgroundColor: media.cover.color ?? "var(--color-ink-raised)" }}
    >
      {media.cover.url && (
        <img
          src={media.cover.url}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          className={cn(
            "size-full object-cover transition-opacity duration-300 motion-reduce:transition-none",
            loaded ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      {now !== undefined && media.nextAiring && (
        <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/70 to-transparent px-3 pt-10 pb-2.5 text-xs font-bold">
          Ep {media.nextAiring.episode}
          <span className="font-normal text-paper/75">
            {" "}
            en {formatCountdown(media.nextAiring.airingAt - now)}
          </span>
        </p>
      )}
      {isAnime && <CompletionStamp mediaId={media.id} />}
    </TiltCover>
  );

  const text = (
    <>
      {label && <p className="mt-3 text-xs font-bold text-[var(--accent)]">{label}</p>}
      <Tooltip label={media.title.display} whenTruncated>
        <h3
          className={cn("line-clamp-2 text-sm leading-snug font-bold", label ? "mt-0.5" : "mt-3")}
        >
          {media.title.display}
        </h3>
      </Tooltip>
      {(subtitle ?? defaultSubtitle) && (
        <p className="mt-0.5 truncate text-xs text-paper-muted">{subtitle ?? defaultSubtitle}</p>
      )}
    </>
  );

  const style = { "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties;

  if (!isAnime) {
    // Manga y novelas solo aparecen como relación; no tienen ficha en la app.
    return (
      <article className="group opacity-75" style={style}>
        {cover}
        {text}
      </article>
    );
  }

  return (
    <EntryContextMenu media={media} entry={entry}>
      <article className="group relative" style={style}>
        <Link
          to="/anime/$id"
          params={{ id: media.id }}
          onClick={() => handOffCover(media)}
          className="block rounded-xl outline-none"
        >
          {cover}
          {text}
        </Link>

        {entry ? (
          // El sello de tu lista también sirve para cambiarla, sin entrar en la ficha.
          <span className="absolute top-2.5 left-2.5 rounded-full bg-ink/80 p-1 backdrop-blur-sm">
            <StatusPicker media={media} entry={entry} variant="seal" />
          </span>
        ) : (
          <Tooltip label="Añadir a Plan to Watch">
            <motion.button
              type="button"
              aria-label={`Añadir ${media.title.display} a Plan to Watch`}
              onClick={() => setStatus(media, "planning")}
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.85 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="absolute top-2.5 right-2.5 grid size-9 place-items-center rounded-full bg-ink/80 text-paper opacity-0 shadow-lg backdrop-blur-sm transition-[opacity,background-color,color] group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-[var(--accent)] hover:text-ink focus-visible:opacity-100"
            >
              <Plus className="size-4" strokeWidth={3} />
            </motion.button>
          </Tooltip>
        )}
      </article>
    </EntryContextMenu>
  );
}

export function MediaCardSkeleton() {
  return (
    <div aria-hidden>
      <div className="aspect-[2/3] animate-pulse rounded-xl bg-ink-raised motion-reduce:animate-none" />
      <div className="mt-3 h-3.5 w-4/5 rounded bg-ink-raised" />
      <div className="mt-1.5 h-3 w-1/2 rounded bg-ink-raised" />
    </div>
  );
}

export const MEDIA_GRID = "grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-6 gap-y-9";
export const MEDIA_GRID_SMALL =
  "grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-4 gap-y-6";
