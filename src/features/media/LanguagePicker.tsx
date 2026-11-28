import { languageLabel } from "@/catalog/labels";
import { cn } from "@/lib/cn";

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
