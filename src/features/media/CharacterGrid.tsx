import { CHARACTER_ROLE_LABEL, languageLabel } from "@/catalog/labels";
import type { CharacterInMedia } from "@/catalog/types";
import { cn } from "@/lib/cn";
import { PersonCard } from "@/ui/PersonCard";
import { availableLanguages, voiceLanguage } from "./voice-language";

/** Personajes con su actor de voz en el idioma elegido, en dos columnas. */
export function CharacterGrid({ items }: { items: CharacterInMedia[] }) {
  const preferred = voiceLanguage.use();
  const languages = availableLanguages(items);
  const language = languages.includes(preferred) ? preferred : (languages[0] ?? preferred);

  return (
    <div>
      {languages.length > 1 && (
        <LanguagePicker languages={languages} value={language} onChange={voiceLanguage.set} />
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(22rem,1fr))] gap-3">
        {items.map(({ character, role, voiceActors }) => {
          const va = voiceActors.find((v) => v.language === language);
          return (
            <li
              key={character.id}
              className="flex items-center justify-between gap-4 rounded-lg bg-ink-raised/60 p-2 pr-3"
            >
              <PersonCard
                person={character}
                kind="character"
                subtitle={CHARACTER_ROLE_LABEL[role]}
              />
              {va && (
                <PersonCard
                  person={va}
                  kind="staff"
                  subtitle={languageLabel(va.language)}
                  align="right"
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface LanguagePickerProps {
  languages: string[];
  value: string;
  onChange: (language: string) => void;
}

export function LanguagePicker({ languages, value, onChange }: LanguagePickerProps) {
  return (
    <fieldset className="mb-4 flex flex-wrap gap-1.5">
      <legend className="sr-only">Idioma del doblaje</legend>
      {languages.map((lang) => (
        <button
          key={lang}
          type="button"
          aria-pressed={lang === value}
          onClick={() => onChange(lang)}
          className={cn(
            "rounded-full border px-3 py-1 text-xs transition-colors",
            lang === value
              ? "border-[var(--accent)] bg-[var(--accent)] font-medium text-ink"
              : "border-ink-line text-paper-muted hover:text-paper",
          )}
        >
          {languageLabel(lang)}
        </button>
      ))}
    </fieldset>
  );
}
