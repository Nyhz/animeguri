import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import type { CSSProperties } from "react";
import { RELATION_LABEL } from "@/catalog/labels";
import type { RelatedMedia } from "@/catalog/types";
import { FORMAT_LABEL, type MediaSummary } from "@/domain/media";
import type { ListStatus } from "@/domain/status";
import { cn } from "@/lib/cn";
import { readableAccent } from "@/lib/color";
import { useStatusMap } from "@/library/hooks";
import { SectionTitle } from "@/ui/SectionTitle";
import { StatusIcon } from "@/ui/StatusIcon";

/**
 * Relaciones: precuelas → este anime → secuelas sobre una línea (el orden para verlo), y el resto
 * (historias paralelas, obra original, spin-offs…) debajo como "del mismo universo".
 */
export function FranchiseRoute({
  media,
  relations,
}: {
  media: MediaSummary;
  relations: RelatedMedia[];
}) {
  const statuses = useStatusMap();
  if (!relations.length) return null;
  const prequels = relations.filter((r) => r.relation === "PREQUEL");
  const sequels = relations.filter((r) => r.relation === "SEQUEL");
  const branches = relations.filter((r) => r.relation !== "PREQUEL" && r.relation !== "SEQUEL");
  const line = [
    ...prequels.map((r) => ({ ...r, current: false })),
    { relation: null, media, current: true },
    ...sequels.map((r) => ({ ...r, current: false })),
  ];

  const hasOrder = prequels.length > 0 || sequels.length > 0;

  return (
    <section>
      {hasOrder ? (
        <SectionTitle kanji="巡" title="Orden para verlo" hint="Qué va antes y qué va después." />
      ) : (
        <SectionTitle
          kanji="巡"
          title="Del mismo universo"
          hint="Otras historias relacionadas con esta."
        />
      )}

      {hasOrder && (
        <div className="relative overflow-x-auto pb-2">
          <ol className="relative flex min-w-max items-start gap-0 px-1">
            {line.map((node, i) => (
              <li key={node.media.id} className="relative flex items-start">
                {i > 0 && <Track />}
                <RouteNode
                  media={node.media}
                  label={node.current ? "Estás aquí" : RELATION_LABEL[node.relation ?? "OTHER"]}
                  current={node.current}
                  status={statuses?.get(node.media.id)}
                  delay={i * 0.08}
                />
              </li>
            ))}
          </ol>
        </div>
      )}

      {branches.length > 0 && (
        <div className={hasOrder ? "mt-10" : undefined}>
          {hasOrder && <h3 className="font-display mb-4 text-lg">Del mismo universo</h3>}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-3">
            {branches.map((r) => (
              <li key={`${r.relation}-${r.media.id}`}>
                <Branch relation={r} status={statuses?.get(r.media.id)} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Track() {
  return (
    <motion.span
      aria-hidden
      className="mt-[6.5rem] block h-1 w-14 origin-left rounded-full bg-[repeating-linear-gradient(90deg,var(--accent)_0_10px,transparent_10px_16px)]"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    />
  );
}

interface RouteNodeProps {
  media: MediaSummary;
  label: string;
  current: boolean;
  status: ListStatus | undefined;
  delay: number;
}

function RouteNode({ media, label, current, status, delay }: RouteNodeProps) {
  const body = (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ type: "spring", stiffness: 240, damping: 24, delay }}
      whileHover={current ? undefined : { y: -4 }}
      className="w-36"
    >
      <p
        className={cn(
          "mb-2 text-xs font-bold",
          current ? "text-[var(--accent)]" : "text-paper-muted",
        )}
      >
        {label}
      </p>
      <div
        className={cn(
          "relative aspect-[2/3] overflow-hidden rounded-xl shadow-lg shadow-black/40",
          current ? "ring-4 ring-[var(--accent)]" : "ring-1 ring-white/10",
        )}
        style={{ backgroundColor: media.cover.color ?? "var(--color-ink-raised)" }}
      >
        {media.cover.url && (
          <img
            src={media.cover.url}
            alt=""
            loading="lazy"
            className="size-full object-cover"
            draggable={false}
          />
        )}
        {status && (
          <span className="absolute top-2 left-2 rounded-full bg-ink/80 p-0.5">
            <StatusIcon status={status} size="xs" />
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-sm leading-snug font-bold">{media.title.display}</p>
      <p className="text-xs text-paper-muted">
        {[media.format && FORMAT_LABEL[media.format], media.seasonYear].filter(Boolean).join(", ")}
      </p>
    </motion.div>
  );
  if (current || media.type !== "ANIME") return body;
  return (
    <Link to="/anime/$id" params={{ id: media.id }} className="rounded-xl outline-none">
      {body}
    </Link>
  );
}

function Branch({ relation, status }: { relation: RelatedMedia; status: ListStatus | undefined }) {
  const { media } = relation;
  const style = { "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties;
  const body = (
    <motion.div
      whileHover={{ x: 4 }}
      className="group flex items-center gap-3 rounded-xl border border-ink-line bg-ink-raised/50 p-2 pr-4 transition-colors hover:border-[var(--accent)]/60"
      style={style}
    >
      <span
        className="relative block h-16 w-11 shrink-0 overflow-hidden rounded-md"
        style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
      >
        {media.cover.url && (
          <img
            src={media.cover.url}
            alt=""
            loading="lazy"
            className="size-full object-cover"
            draggable={false}
          />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-[var(--accent)]">
          {RELATION_LABEL[relation.relation]}
        </span>
        <span className="line-clamp-1 text-sm font-bold">{media.title.display}</span>
        <span className="block text-xs text-paper-muted">
          {[media.format && FORMAT_LABEL[media.format], media.seasonYear]
            .filter(Boolean)
            .join(", ")}
        </span>
      </span>
      {status && <StatusIcon status={status} size="xs" />}
    </motion.div>
  );
  return media.type === "ANIME" ? (
    <Link to="/anime/$id" params={{ id: media.id }} className="block rounded-xl outline-none">
      {body}
    </Link>
  ) : (
    <div className="opacity-80">{body}</div>
  );
}
