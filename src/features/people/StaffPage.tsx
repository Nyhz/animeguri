import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CHARACTER_ROLE_LABEL, languageLabel } from "@/catalog/labels";
import { type ProductionRole, staffQuery, type VoiceRole } from "@/catalog/staff";
import { formatFuzzyDate } from "@/domain/media";
import { MEDIA_GRID_SMALL, MediaCard } from "@/ui/MediaCard";
import { Section } from "@/ui/Section";
import { ErrorState, LoadMore } from "@/ui/states";
import { PersonHeader } from "./PersonHeader";

/** Un mismo anime puede aparecer varias veces (una por cargo): se agrupan los cargos. */
function groupProduction(roles: ProductionRole[]): ProductionRole[] {
  const byMedia = new Map<number, ProductionRole>();
  for (const r of roles) {
    const existing = byMedia.get(r.media.id);
    if (existing) existing.role = `${existing.role}, ${r.role}`;
    else byMedia.set(r.media.id, { ...r });
  }
  return [...byMedia.values()];
}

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

export function StaffPage({ id }: { id: number }) {
  const query = useInfiniteQuery(staffQuery(id));

  if (query.isPending) return <p className="px-10 pt-16 text-paper-muted">Cargando…</p>;
  if (query.isError) {
    return (
      <div className="px-10 pt-16">
        <ErrorState
          title="No se ha podido cargar esta persona."
          error={query.error}
          onRetry={() => query.refetch()}
        />
      </div>
    );
  }

  const info = query.data.pages[0]?.info;
  if (!info) return null;
  const voiceRoles = groupVoiceRoles(query.data.pages.flatMap((p) => p.voiceRoles));
  const production = groupProduction(query.data.pages.flatMap((p) => p.productionRoles));
  const active = info.yearsActive[0]
    ? `Desde ${info.yearsActive[0]}${info.yearsActive[1] ? ` hasta ${info.yearsActive[1]}` : ""}`
    : null;

  return (
    <div className="px-10 pt-14 pb-20">
      <PersonHeader
        name={info.name}
        nativeName={info.nativeName}
        imageUrl={info.imageUrl}
        tagline={info.occupations.join(", ") || undefined}
        description={info.description}
        facts={[
          { label: "Idioma", value: info.language && languageLabel(info.language) },
          { label: "Edad", value: info.age },
          { label: "Nacimiento", value: formatFuzzyDate(info.dateOfBirth) },
          { label: "Ciudad natal", value: info.homeTown },
          { label: "En activo", value: active },
        ]}
      />

      {voiceRoles.length > 0 && (
        <Section title="Papeles de voz">
          <div className={MEDIA_GRID_SMALL}>
            {voiceRoles.map(({ role, more }) => (
              <VoiceRoleCard key={role.character.id} role={role} more={more} />
            ))}
          </div>
        </Section>
      )}

      {production.length > 0 && (
        <Section title="Producción">
          <div className={MEDIA_GRID_SMALL}>
            {production.map((r) => (
              <MediaCard key={r.media.id} media={r.media} subtitle={r.role} />
            ))}
          </div>
        </Section>
      )}

      <LoadMore
        hasMore={Boolean(query.hasNextPage)}
        loading={query.isFetchingNextPage}
        onLoadMore={() => query.fetchNextPage()}
      />
    </div>
  );
}

/** Personaje doblado, con el anime en el que aparece debajo. */
function VoiceRoleCard({ role, more }: { role: VoiceRole; more: number }) {
  return (
    <div>
      <Link to="/character/$id" params={{ id: role.character.id }} className="group block">
        <img
          src={role.character.imageUrl ?? undefined}
          alt=""
          loading="lazy"
          draggable={false}
          className="aspect-[2/3] w-full rounded-lg bg-ink-raised object-cover ring-1 ring-ink-line group-hover:ring-2 group-hover:ring-[var(--accent)]"
        />
        <p className="mt-2.5 text-xs font-medium text-[var(--accent)]">
          {CHARACTER_ROLE_LABEL[role.role]}
        </p>
        <p className="mt-0.5 line-clamp-1 text-sm font-medium">{role.character.name}</p>
      </Link>
      <Link
        to="/anime/$id"
        params={{ id: role.media.id }}
        className="mt-0.5 line-clamp-1 text-xs text-paper-muted hover:text-paper"
      >
        {role.media.title.display}
        {more > 0 && ` y ${more} más`}
      </Link>
    </div>
  );
}
