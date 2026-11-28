import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { motion } from "motion/react";
import type { CSSProperties } from "react";
import { usePageTitle } from "@/app/history";
import { type CharacterAppearance, characterQuery } from "@/catalog/character";
import { CHARACTER_ROLE_LABEL, languageLabel } from "@/catalog/labels";
import type { VoiceActor } from "@/catalog/types";
import { formatBirthday } from "@/domain/media";
import { readableAccent } from "@/lib/color";
import { MEDIA_GRID, MediaCard } from "@/ui/MediaCard";
import { RichText } from "@/ui/RichText";
import { SectionTitle } from "@/ui/SectionTitle";
import { ErrorState, LoadMore } from "@/ui/states";
import { genderLabel } from "./labels";
import { PersonHero, PersonHeroSkeleton } from "./PersonHero";

export function CharacterPage({ id }: { id: number }) {
  const query = useInfiniteQuery(characterQuery(id));
  usePageTitle(query.data?.pages[0]?.info.name);

  if (query.isPending) return <PersonHeroSkeleton />;
  if (query.isError) {
    return (
      <div className="px-14 pt-28">
        <ErrorState
          title="No se ha podido cargar el personaje."
          error={query.error}
          onRetry={() => query.refetch()}
        />
      </div>
    );
  }

  const info = query.data.pages[0]?.info;
  if (!info) return null;
  const appearances = query.data.pages.flatMap((p) => p.appearances);
  const known = appearances[0]?.media;
  const accent = readableAccent(known?.cover.color);
  const birthday = formatBirthday(info.dateOfBirth.month, info.dateOfBirth.day);
  const today = new Date();
  const isBirthday =
    info.dateOfBirth.month === today.getMonth() + 1 && info.dateOfBirth.day === today.getDate();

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
        kicker={known ? `Personaje de ${known.title.display}` : "Personaje"}
        chips={info.alternativeNames.slice(0, 5)}
        facts={[
          { label: "Edad", value: info.age },
          { label: "Género", value: genderLabel(info.gender) },
          {
            label: isBirthday ? "¡Hoy es su cumpleaños!" : "Cumpleaños",
            value: birthday,
            highlight: isBirthday,
          },
          { label: "Grupo sanguíneo", value: info.bloodType },
        ]}
      >
        {info.favourites ? (
          <p className="mt-6 flex items-center gap-2 text-sm text-paper-muted">
            <Heart className="size-4 fill-hanko text-hanko" aria-hidden />
            <span>
              Favorito de{" "}
              <span className="font-bold text-paper">{info.favourites.toLocaleString("es")}</span>{" "}
              personas en AniList
            </span>
          </p>
        ) : null}
      </PersonHero>

      <div className="space-y-20 px-14">
        <section className="grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-14">
          <div className="min-w-0">
            <SectionTitle kanji="人" title="Quién es" />
            {info.description ? (
              <RichText
                source={info.description}
                clampLines={10}
                className="text-[1.05rem] [&_p]:max-w-[64ch] [&_p]:leading-[1.8]"
              />
            ) : (
              <p className="text-paper-muted">
                AniList aún no tiene descripción de este personaje.
              </p>
            )}
          </div>
          <Voices appearances={appearances} />
        </section>

        <section>
          <SectionTitle
            kanji="出"
            title="Aparece en"
            hint={`${appearances.length}${query.hasNextPage ? "+" : ""} anime, de más a menos popular.`}
          />
          <div className={MEDIA_GRID}>
            {appearances.map((a, i) => (
              <motion.div
                key={a.media.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ type: "spring", stiffness: 240, damping: 26, delay: (i % 6) * 0.04 }}
              >
                <MediaCard media={a.media} label={CHARACTER_ROLE_LABEL[a.role]} />
              </motion.div>
            ))}
          </div>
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

/** Todas las voces del personaje, por idioma (japonés primero), con en cuántos anime le dobla. */
function Voices({ appearances }: { appearances: CharacterAppearance[] }) {
  const byLanguage = new Map<string, Map<number, { actor: VoiceActor; count: number }>>();
  for (const a of appearances) {
    for (const va of a.voiceActors) {
      const lang = byLanguage.get(va.language) ?? new Map();
      const current = lang.get(va.id);
      lang.set(va.id, { actor: va, count: (current?.count ?? 0) + 1 });
      byLanguage.set(va.language, lang);
    }
  }
  const languages = [...byLanguage.keys()].sort((a, b) =>
    a === "Japanese"
      ? -1
      : b === "Japanese"
        ? 1
        : (byLanguage.get(b)?.size ?? 0) - (byLanguage.get(a)?.size ?? 0),
  );
  if (!languages.length) return null;

  return (
    <aside className="sticky top-24 rounded-3xl border border-ink-line bg-ink-raised/50 p-6">
      <h3 className="font-display text-lg">Sus voces</h3>
      <div className="mt-4 max-h-[60vh] space-y-5 overflow-y-auto pr-1">
        {languages.map((lang) => (
          <div key={lang}>
            <p className="mb-2 text-xs text-paper-muted">{languageLabel(lang)}</p>
            <ul className="space-y-2">
              {[...(byLanguage.get(lang)?.values() ?? [])]
                .sort((a, b) => b.count - a.count)
                .map(({ actor, count }) => (
                  <li key={actor.id}>
                    <Link
                      to="/staff/$id"
                      params={{ id: actor.id }}
                      className="group flex items-center gap-3 rounded-xl p-1 outline-none hover:bg-ink-line/50 focus-visible:bg-ink-line/50"
                    >
                      {actor.imageUrl ? (
                        <img
                          src={actor.imageUrl}
                          alt=""
                          loading="lazy"
                          className="size-10 rounded-full object-cover"
                        />
                      ) : (
                        <span className="font-display grid size-10 place-items-center rounded-full bg-ink text-sm text-paper-muted">
                          {actor.name.slice(0, 1)}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold group-hover:text-[var(--accent)]">
                          {actor.name}
                        </span>
                        <span className="block text-xs text-paper-muted">
                          {count === 1 ? "En 1 anime" : `En ${count} anime`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}
