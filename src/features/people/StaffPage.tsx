import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { type CSSProperties, useMemo, useState } from "react";
import { usePageTitle } from "@/app/history";
import { CHARACTER_ROLE_LABEL, languageLabel, staffRoleLabel } from "@/catalog/labels";
import { type ProductionRole, staffQuery, type VoiceRole } from "@/catalog/staff";
import { formatFuzzyDate } from "@/domain/media";
import type { ListStatus } from "@/domain/status";
import { cn } from "@/lib/cn";
import { readableAccent } from "@/lib/color";
import { useStatusMap } from "@/library/hooks";
import { MEDIA_GRID, MediaCard } from "@/ui/MediaCard";
import { RichText } from "@/ui/RichText";
import { SectionTitle } from "@/ui/SectionTitle";
import { StatusIcon } from "@/ui/StatusIcon";
import { ErrorState, LoadMore } from "@/ui/states";
import { genderLabel, occupationLabel } from "./labels";
import { PersonHero, PersonHeroSkeleton } from "./PersonHero";

/** Un personaje con varias temporadas sale una vez, con la más popular y cuántas más hay. */
function groupVoiceRoles(roles: VoiceRole[]): { role: VoiceRole; more: number }[] {
  const byCharacter = new Map<number, { role: VoiceRole; more: number }>();
  for (const r of roles) {
    const existing = byCharacter.get(r.character.id);
    if (existing) existing.more += 1;
    else byCharacter.set(r.character.id, { role: r, more: 0 });
  }
  return [...byCharacter.values()];
}

/** Un mismo anime puede aparecer varias veces (una por cargo): se agrupan los cargos. */
function groupProduction(roles: ProductionRole[]): ProductionRole[] {
  const byMedia = new Map<number, ProductionRole>();
  for (const r of roles) {
    const label = staffRoleLabel(r.role);
    const existing = byMedia.get(r.media.id);
    if (existing) existing.role = `${existing.role}, ${label}`;
    else byMedia.set(r.media.id, { ...r, role: label });
  }
  return [...byMedia.values()];
}

type Tab = "voice" | "production";

export function StaffPage({ id }: { id: number }) {
  const query = useInfiniteQuery(staffQuery(id));
  usePageTitle(query.data?.pages[0]?.info.name);
  const statuses = useStatusMap();
  const [tab, setTab] = useState<Tab | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);

  const pages = query.data?.pages;
  const voiceRoles = useMemo(
    () => groupVoiceRoles(pages?.flatMap((p) => p.voiceRoles) ?? []),
    [pages],
  );
  const production = useMemo(
    () => groupProduction(pages?.flatMap((p) => p.productionRoles) ?? []),
    [pages],
  );

  if (query.isPending) return <PersonHeroSkeleton />;
  if (query.isError) {
    return (
      <div className="px-14 pt-28">
        <ErrorState
          title="No se ha podido cargar esta persona."
          error={query.error}
          onRetry={() => query.refetch()}
        />
      </div>
    );
  }

  const info = pages?.[0]?.info;
  if (!info) return null;
  const known = voiceRoles[0]?.role.media ?? production[0]?.media;
  const accent = readableAccent(known?.cover.color);
  const activeTab: Tab = tab ?? (voiceRoles.length ? "voice" : "production");

  // Cuántas de sus series tienes en tu lista (entre las cargadas).
  const mediaIds = new Set([
    ...voiceRoles.map((v) => v.role.media.id),
    ...production.map((p) => p.media.id),
  ]);
  const seen = statuses ? [...mediaIds].filter((mid) => statuses.has(mid)).length : 0;

  const today = new Date();
  const isBirthday =
    info.dateOfBirth?.month === today.getMonth() + 1 && info.dateOfBirth?.day === today.getDate();
  const active = info.yearsActive[0]
    ? `${info.yearsActive[0]}${info.yearsActive[1] ? `–${info.yearsActive[1]}` : " – hoy"}`
    : null;
  const occupations = info.occupations.map(occupationLabel);

  const voiceShown = onlyMine
    ? voiceRoles.filter((v) => statuses?.has(v.role.media.id))
    : voiceRoles;
  const productionShown = onlyMine
    ? production.filter((p) => statuses?.has(p.media.id))
    : production;

  return (
    <article
      className="pb-24"
      style={accent ? ({ "--accent": accent } as CSSProperties) : undefined}
    >
      <PersonHero
        name={info.name}
        nativeName={info.nativeName}
        imageUrl={info.imageUrl}
        backdropUrl={known?.bannerUrl ?? known?.cover.url ?? null}
        backdropColor={known?.cover.color ?? null}
        kicker={occupations[0] ?? "Staff"}
        chips={occupations.slice(1)}
        facts={[
          { label: "Idioma", value: info.language ? languageLabel(info.language) : null },
          { label: "Edad", value: info.age ? `${info.age} años` : null },
          { label: "Género", value: genderLabel(info.gender) },
          {
            label: isBirthday ? "¡Hoy es su cumpleaños!" : "Nacimiento",
            value: formatFuzzyDate(info.dateOfBirth),
            highlight: isBirthday,
          },
          { label: "Ciudad natal", value: info.homeTown },
          { label: "En activo", value: active },
        ]}
      >
        {seen > 0 && (
          <p className="mt-6 inline-flex items-center gap-3 rounded-full bg-ink/60 py-1.5 pr-4 pl-1.5 text-sm backdrop-blur-sm">
            <StatusIcon status="completed" size="sm" />
            Tienes <span className="font-bold">{seen}</span> de sus series en tu lista
          </p>
        )}
      </PersonHero>

      <div className="space-y-16 px-14">
        {info.description && (
          <section>
            <SectionTitle kanji="人" title="Quién es" />
            <RichText
              source={info.description}
              clampLines={6}
              className="text-[1.05rem] [&_p]:max-w-[64ch] [&_p]:leading-[1.8]"
            />
          </section>
        )}

        <section>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex rounded-full border border-ink-line bg-ink-deep/70 p-1">
              {(
                [
                  ["voice", "Papeles de voz", voiceRoles.length],
                  ["production", "Producción", production.length],
                ] as const
              )
                .filter(([, , n]) => n > 0)
                .map(([key, label, n]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={activeTab === key}
                    onClick={() => setTab(key)}
                    className={cn(
                      "relative rounded-full px-5 py-2 text-sm font-bold transition-colors",
                      activeTab === key ? "text-ink" : "text-paper-muted hover:text-paper",
                    )}
                  >
                    {activeTab === key && (
                      <motion.span
                        layoutId="staff-tab"
                        className="absolute inset-0 rounded-full bg-[var(--accent)]"
                        transition={{ type: "spring", stiffness: 500, damping: 36 }}
                      />
                    )}
                    <span className="relative">
                      {label} <span className="font-normal opacity-70">{n}</span>
                    </span>
                  </button>
                ))}
            </div>
            {seen > 0 && (
              <label className="flex cursor-pointer items-center gap-3 text-sm select-none">
                <span className="text-paper-muted">Solo las de mi lista</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={onlyMine}
                  onClick={() => setOnlyMine((v) => !v)}
                  className={cn(
                    "relative h-6 w-11 rounded-full transition-colors",
                    onlyMine ? "bg-[var(--accent)]" : "bg-ink-line",
                  )}
                >
                  <motion.span
                    className="absolute top-1 left-1 size-4 rounded-full bg-paper shadow"
                    animate={{ x: onlyMine ? 20 : 0 }}
                    transition={{ type: "spring", stiffness: 600, damping: 30 }}
                  />
                </button>
              </label>
            )}
          </div>

          {activeTab === "voice" ? (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-x-6 gap-y-9">
              {voiceShown.map(({ role, more }, i) => (
                <motion.li
                  key={role.character.id}
                  layout="position"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-30px" }}
                  transition={{
                    type: "spring",
                    stiffness: 240,
                    damping: 26,
                    delay: (i % 6) * 0.04,
                  }}
                >
                  <RoleCard role={role} more={more} status={statuses?.get(role.media.id)} />
                </motion.li>
              ))}
            </ul>
          ) : (
            <div className={MEDIA_GRID}>
              {productionShown.map((r) => (
                <MediaCard key={r.media.id} media={r.media} subtitle={r.role} />
              ))}
            </div>
          )}
          {onlyMine && (activeTab === "voice" ? voiceShown : productionShown).length === 0 && (
            <p className="text-paper-muted">Ninguna de estas series está en tu lista.</p>
          )}

          <LoadMore
            hasMore={Boolean(query.hasNextPage)}
            loading={query.isFetchingNextPage}
            onLoadMore={() => query.fetchNextPage()}
          />
        </section>
      </div>
    </article>
  );
}

/** Personaje doblado como carta, con la portada del anime encima y su sello si está en tu lista. */
function RoleCard({
  role,
  more,
  status,
}: {
  role: VoiceRole;
  more: number;
  status: ListStatus | undefined;
}) {
  const { character, media } = role;
  const style = { "--accent": readableAccent(media.cover.color) ?? undefined } as CSSProperties;
  return (
    <div className="group" style={style}>
      <div className="relative">
        <Link
          to="/character/$id"
          params={{ id: character.id }}
          className="block overflow-hidden rounded-2xl shadow-lg shadow-black/40 ring-1 ring-white/10 outline-none transition-shadow group-hover:ring-2 group-hover:ring-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <motion.div
            whileHover={{ scale: 1.04 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
          >
            {character.imageUrl ? (
              <img
                src={character.imageUrl}
                alt=""
                loading="lazy"
                draggable={false}
                className="aspect-[3/4.2] w-full bg-ink-raised object-cover"
              />
            ) : (
              <span className="font-display grid aspect-[3/4.2] w-full place-items-center bg-ink-raised text-5xl text-paper-muted/40">
                {character.name.slice(0, 1)}
              </span>
            )}
          </motion.div>
        </Link>
        <Link
          to="/anime/$id"
          params={{ id: media.id }}
          aria-label={media.title.display}
          className="absolute -right-2 -bottom-3 block w-14 rotate-3 overflow-hidden rounded-lg shadow-xl shadow-black/60 ring-2 ring-ink transition-transform hover:rotate-0 hover:scale-110"
          style={{ backgroundColor: media.cover.color ?? "var(--color-ink-line)" }}
        >
          {media.cover.url && (
            <img
              src={media.cover.url}
              alt=""
              loading="lazy"
              className="aspect-[2/3] w-full object-cover"
            />
          )}
          {status && (
            <span className="absolute top-1 left-1">
              <StatusIcon status={status} size="xs" />
            </span>
          )}
        </Link>
      </div>
      <p className="mt-4 text-xs font-bold text-[var(--accent)]">
        {CHARACTER_ROLE_LABEL[role.role]}
      </p>
      <Link
        to="/character/$id"
        params={{ id: character.id }}
        tabIndex={-1}
        className="line-clamp-1 text-sm font-bold hover:text-[var(--accent)]"
      >
        {character.name}
      </Link>
      <Link
        to="/anime/$id"
        params={{ id: media.id }}
        tabIndex={-1}
        className="line-clamp-1 text-xs text-paper-muted hover:text-paper"
      >
        {media.title.display}
        {more > 0 && ` y ${more} más`}
      </Link>
    </div>
  );
}
