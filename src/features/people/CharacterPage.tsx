import { useInfiniteQuery } from "@tanstack/react-query";
import { characterQuery } from "@/catalog/character";
import { CHARACTER_ROLE_LABEL, languageLabel } from "@/catalog/labels";
import { formatBirthday } from "@/domain/media";
import { MEDIA_GRID_SMALL, MediaCard } from "@/ui/MediaCard";
import { Section } from "@/ui/Section";
import { ErrorState, LoadMore } from "@/ui/states";
import { LanguagePicker } from "../media/CharacterGrid";
import { availableLanguages, voiceLanguage } from "../media/voice-language";
import { PersonHeader } from "./PersonHeader";

export function CharacterPage({ id }: { id: number }) {
  const query = useInfiniteQuery(characterQuery(id));
  const preferred = voiceLanguage.use();

  if (query.isPending) return <p className="px-10 pt-16 text-paper-muted">Cargando personaje…</p>;
  if (query.isError) {
    return (
      <div className="px-10 pt-16">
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
  const languages = availableLanguages(appearances);
  const language = languages.includes(preferred) ? preferred : (languages[0] ?? preferred);

  return (
    <div className="px-10 pt-14 pb-20">
      <PersonHeader
        name={info.name}
        nativeName={info.nativeName}
        imageUrl={info.imageUrl}
        tagline={info.alternativeNames.length ? info.alternativeNames.join(", ") : undefined}
        description={info.description}
        facts={[
          { label: "Edad", value: info.age },
          { label: "Género", value: info.gender },
          {
            label: "Cumpleaños",
            value: formatBirthday(info.dateOfBirth.month, info.dateOfBirth.day),
          },
          { label: "Grupo sanguíneo", value: info.bloodType },
          {
            label: "Favorito de",
            value: info.favourites ? `${info.favourites.toLocaleString("es")} usuarios` : null,
          },
        ]}
      />

      <Section title="Aparece en">
        {languages.length > 1 && (
          <LanguagePicker languages={languages} value={language} onChange={voiceLanguage.set} />
        )}
        <div className={MEDIA_GRID_SMALL}>
          {appearances.map((a) => {
            const va = a.voiceActors.find((v) => v.language === language);
            return (
              <MediaCard
                key={a.media.id}
                media={a.media}
                label={CHARACTER_ROLE_LABEL[a.role]}
                subtitle={va ? `${va.name} (${languageLabel(va.language)})` : undefined}
              />
            );
          })}
        </div>
        <LoadMore
          hasMore={Boolean(query.hasNextPage)}
          loading={query.isFetchingNextPage}
          onLoadMore={() => query.fetchNextPage()}
        />
      </Section>
    </div>
  );
}
