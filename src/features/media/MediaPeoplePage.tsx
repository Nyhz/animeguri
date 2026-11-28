import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { motion } from "motion/react";
import { type CSSProperties, type ReactNode, useState } from "react";
import { usePageTitle } from "@/app/history";
import {
  DEPARTMENT_LABEL,
  DEPARTMENT_ORDER,
  type Department,
  departmentOf,
  staffRoleLabel,
} from "@/catalog/labels";
import { mediaDetailQuery } from "@/catalog/media-detail";
import { mediaCharactersQuery, mediaStaffQuery } from "@/catalog/media-people";
import type { CharacterInMedia, CharacterRoleType, PersonRef, StaffInMedia } from "@/catalog/types";
import { readableAccent } from "@/lib/color";
import { SectionTitle } from "@/ui/SectionTitle";
import { ErrorState, LoadMore } from "@/ui/states";
import { CharacterDeck } from "./detail/CharacterDeck";
import { LanguagePicker } from "./LanguagePicker";
import { availableLanguages, voiceLanguage } from "./voice-language";

/**
 * Cabecera de las subpáginas de un anime: su banner de fondo, la portada pequeña y el camino de
 * vuelta. Usa la ficha ya cacheada, así que no cuesta peticiones.
 */
function SubpageLayout({
  id,
  title,
  hint,
  children,
}: {
  id: number;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  const detail = useQuery(mediaDetailQuery(id));
  const m = detail.data?.summary;
  usePageTitle(m ? `${title} de ${m.title.display}` : title);
  const accent = readableAccent(m?.cover.color);
  const color = m?.cover.color ?? "#2f2a4a";
  const backdrop = m?.bannerUrl ?? m?.cover.url;

  return (
    <article
      className="pb-24"
      style={accent ? ({ "--accent": accent } as CSSProperties) : undefined}
    >
      <header className="relative isolate overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10">
          {backdrop && (
            <img src={backdrop} alt="" className="size-full object-cover opacity-35 blur-md" />
          )}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(100deg, var(--color-ink) 25%, color-mix(in oklab, ${color} 25%, transparent) 70%, transparent), linear-gradient(0deg, var(--color-ink) 2%, transparent 60%)`,
            }}
          />
          <span className="screentone absolute inset-0 text-ink opacity-30" />
        </div>
        <div className="flex items-end gap-8 px-14 pt-28 pb-10">
          {m && (
            <Link to="/anime/$id" params={{ id }} className="group shrink-0">
              <motion.span
                className="block w-24 overflow-hidden rounded-lg shadow-xl shadow-black/60 ring-2 ring-[var(--accent)]"
                initial={{ rotate: -8, opacity: 0 }}
                animate={{ rotate: -4, opacity: 1 }}
                whileHover={{ rotate: 0, scale: 1.05 }}
                style={{ backgroundColor: color }}
              >
                {m.cover.url && (
                  <img src={m.cover.url} alt="" className="aspect-[2/3] w-full object-cover" />
                )}
              </motion.span>
            </Link>
          )}
          <div className="min-w-0">
            {/* La misma píldora que el "Volver" de las fichas. */}
            <Link
              to="/anime/$id"
              params={{ id }}
              className="group inline-flex h-9 max-w-80 items-center gap-2 rounded-full border border-white/15 bg-ink/60 pr-4 pl-3 text-sm font-bold whitespace-nowrap backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <ArrowLeft
                className="size-4 shrink-0 transition-transform group-hover:-translate-x-0.5"
                aria-hidden
              />
              <span className="truncate">{m?.title.display ?? "Volver a la ficha"}</span>
            </Link>
            <h1 className="font-display mt-3 text-5xl">{title}</h1>
            <p className="mt-2 text-paper-muted">{hint}</p>
          </div>
        </div>
      </header>
      <div className="px-14">{children}</div>
    </article>
  );
}

const ROLE_ORDER: CharacterRoleType[] = ["MAIN", "SUPPORTING", "BACKGROUND"];
const ROLE_SECTION: Record<CharacterRoleType, { kanji: string; title: string }> = {
  MAIN: { kanji: "主", title: "Principales" },
  SUPPORTING: { kanji: "脇", title: "Secundarios" },
  BACKGROUND: { kanji: "端", title: "De fondo" },
};

export function MediaCharactersPage({ id }: { id: number }) {
  const query = useInfiniteQuery(mediaCharactersQuery(id));
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const preferred = voiceLanguage.use();
  const languages = availableLanguages(items);
  const language = languages.includes(preferred) ? preferred : (languages[0] ?? preferred);
  const byRole = new Map<CharacterRoleType, CharacterInMedia[]>();
  for (const item of items) byRole.set(item.role, [...(byRole.get(item.role) ?? []), item]);

  return (
    <SubpageLayout
      id={id}
      title="Personajes"
      hint="Pasa el ratón por el círculo de cada carta para ver a su actor de voz."
    >
      {query.isError && (
        <ErrorState
          title="No se han podido cargar los personajes."
          error={query.error}
          onRetry={() => query.refetch()}
        />
      )}
      {query.isPending && <p className="text-paper-muted">Cargando personajes…</p>}
      {languages.length > 1 && (
        <div className="mb-10">
          <LanguagePicker languages={languages} value={language} onChange={voiceLanguage.set} />
        </div>
      )}
      <div className="space-y-16">
        {ROLE_ORDER.filter((r) => byRole.get(r)?.length).map((role) => (
          <section key={role}>
            <SectionTitle
              kanji={ROLE_SECTION[role].kanji}
              title={ROLE_SECTION[role].title}
              hint={`${byRole.get(role)?.length ?? 0} personajes`}
            />
            <CharacterDeck items={byRole.get(role) ?? []} hideLanguagePicker />
          </section>
        ))}
      </div>
      <LoadMore
        hasMore={Boolean(query.hasNextPage)}
        loading={query.isFetchingNextPage}
        onLoadMore={() => query.fetchNextPage()}
      />
    </SubpageLayout>
  );
}

/** Personas por departamento; una persona con varios cargos en el mismo departamento sale una vez. */
function groupByDepartment(items: StaffInMedia[]) {
  const departments = new Map<Department, Map<number, { staff: PersonRef; roles: string[] }>>();
  for (const s of items) {
    const dep = departmentOf(s.role);
    const people = departments.get(dep) ?? new Map();
    const current = people.get(s.staff.id);
    const label = staffRoleLabel(s.role);
    if (current) {
      if (!current.roles.includes(label)) current.roles.push(label);
    } else {
      people.set(s.staff.id, { staff: s.staff, roles: [label] });
    }
    departments.set(dep, people);
  }
  return DEPARTMENT_ORDER.flatMap((dep) => {
    const people = departments.get(dep);
    return people ? [{ department: dep, people: [...people.values()] }] : [];
  });
}

const DEPARTMENT_KANJI: Record<Department, string> = {
  direction: "監",
  story: "脚",
  design: "美",
  animation: "動",
  sound: "音",
  photography: "撮",
  production: "製",
  other: "他",
};

export function MediaStaffPage({ id }: { id: number }) {
  const query = useInfiniteQuery(mediaStaffQuery(id));
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const groups = groupByDepartment(items);
  const [open, setOpen] = useState<Department | null>(null);

  return (
    <SubpageLayout id={id} title="Equipo" hint="Quién hizo este anime, por departamentos.">
      {query.isError && (
        <ErrorState
          title="No se ha podido cargar el equipo."
          error={query.error}
          onRetry={() => query.refetch()}
        />
      )}
      {query.isPending && <p className="text-paper-muted">Cargando el equipo…</p>}

      {groups.length > 1 && (
        <nav
          aria-label="Departamentos"
          className="sticky top-16 z-10 -mx-2 mb-10 flex flex-wrap gap-2 px-2 py-2"
        >
          {groups.map(({ department, people }) => (
            <a
              key={department}
              href={`#dep-${department}`}
              onClick={(e) => {
                // Sin cambiar el hash: si no, cada chip sería una entrada más del historial y
                // "Volver" recorrería los chips antes de salir de la página.
                e.preventDefault();
                setOpen(department);
                document
                  .getElementById(`dep-${department}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="rounded-full border border-ink-line bg-ink-deep/80 px-4 py-1.5 text-sm font-bold backdrop-blur-md transition-colors hover:border-[var(--accent)] aria-[current=true]:border-[var(--accent)] aria-[current=true]:text-[var(--accent)]"
              aria-current={open === department}
            >
              {DEPARTMENT_LABEL[department]}{" "}
              <span className="font-normal text-paper-muted">{people.length}</span>
            </a>
          ))}
        </nav>
      )}

      <div className="space-y-16">
        {groups.map(({ department, people }) => (
          <section key={department} id={`dep-${department}`} className="scroll-mt-32">
            <SectionTitle
              kanji={DEPARTMENT_KANJI[department]}
              title={DEPARTMENT_LABEL[department]}
            />
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-3">
              {people.map(({ staff, roles }, i) => (
                <motion.li
                  key={staff.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-20px" }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 26,
                    delay: (i % 8) * 0.03,
                  }}
                >
                  <Link
                    to="/staff/$id"
                    params={{ id: staff.id }}
                    className="group flex items-center gap-4 rounded-2xl border border-ink-line/60 bg-ink-raised/40 p-3 outline-none transition-colors hover:border-[var(--accent)]/60 focus-visible:border-[var(--accent)]"
                  >
                    {staff.imageUrl ? (
                      <img
                        src={staff.imageUrl}
                        alt=""
                        loading="lazy"
                        className="size-14 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <span className="font-display grid size-14 shrink-0 place-items-center rounded-xl bg-ink text-lg text-paper-muted">
                        {staff.name.slice(0, 1)}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-bold group-hover:text-[var(--accent)]">
                        {staff.name}
                      </span>
                      <span className="line-clamp-2 text-xs text-paper-muted">
                        {roles.join(", ")}
                      </span>
                    </span>
                  </Link>
                </motion.li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <LoadMore
        hasMore={Boolean(query.hasNextPage)}
        loading={query.isFetchingNextPage}
        onLoadMore={() => query.fetchNextPage()}
      />
    </SubpageLayout>
  );
}
