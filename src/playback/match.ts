import type { LibraryEntry } from "@/domain/library";
import type { ParsedEpisode } from "./parse";

/**
 * Empareja un título leído del reproductor con un anime de tu lista. Compara contra todos los
 * títulos del anime (el que se muestra, romaji, inglés y japonés) por palabras en común, y usa la
 * temporada (S2, "2nd Season"…) para desempatar entre temporadas de la misma serie.
 */

export interface Match {
  entry: LibraryEntry;
  episode: number | null;
  /** 0–1: cuánto se parece el título. */
  score: number;
}

const MIN_SCORE = 0.6;

export function normalizeTitle(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Palabras del título; en japonés (sin espacios), bigramas de caracteres. */
function tokens(text: string): string[] {
  const norm = normalizeTitle(text);
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(norm) && !norm.includes(" ")) {
    return Array.from({ length: Math.max(1, norm.length - 1) }, (_, i) => norm.slice(i, i + 2));
  }
  return norm.split(" ").filter(Boolean);
}

/** Coeficiente de Dice entre conjuntos de palabras, con premio si un título contiene al otro. */
export function titleSimilarity(a: string, b: string): number {
  const ta = new Set(tokens(a));
  const tb = new Set(tokens(b));
  if (!ta.size || !tb.size) return 0;
  let common = 0;
  for (const t of ta) if (tb.has(t)) common++;
  const dice = (2 * common) / (ta.size + tb.size);
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  const contained = na.length >= 4 && nb.length >= 4 && (na.includes(nb) || nb.includes(na));
  return Math.min(1, contained ? Math.max(dice, 0.85) : dice);
}

const ORDINAL: Record<number, string[]> = {
  2: ["2nd", "second", "ii", "2"],
  3: ["3rd", "third", "iii", "3"],
  4: ["4th", "fourth", "iv", "4"],
  5: ["5th", "fifth", "v", "5"],
};

/** Número de temporada que dice el título del anime ("2nd Season", "Season 2", "II"…), o 1. */
function seasonOfTitle(title: string): number {
  const words = normalizeTitle(title).split(" ");
  for (const [n, marks] of Object.entries(ORDINAL)) {
    if (
      marks.some((m) => words.includes(m)) &&
      (words.includes("season") ||
        words.includes("part") ||
        marks.slice(0, 3).some((m) => words.includes(m)))
    ) {
      return Number(n);
    }
  }
  return 1;
}

export function matchToLibrary(
  parsed: ParsedEpisode,
  entries: readonly LibraryEntry[],
): Match | null {
  let best: Match | null = null;
  for (const entry of entries) {
    const { title } = entry.media;
    const candidates = [title.display, title.romaji, title.english, title.native].filter(
      (t): t is string => Boolean(t),
    );
    let score = Math.max(...candidates.map((t) => titleSimilarity(parsed.title, t)));
    if (score <= 0) continue;

    // Temporada: premia la que coincide y penaliza las que no.
    const wanted = parsed.season ?? 1;
    const has = Math.max(...candidates.map(seasonOfTitle));
    if (parsed.season !== null || has > 1) score += has === wanted ? 0.1 : -0.15;
    // Lo que estás viendo gana a lo demás en caso de duda.
    if (entry.status === "watching") score += 0.05;
    // Un episodio fuera de rango no puede ser de este anime.
    if (
      parsed.episode !== null &&
      entry.media.episodes !== null &&
      parsed.episode > entry.media.episodes
    )
      score -= 0.3;

    if (!best || score > best.score)
      best = { entry, episode: parsed.episode, score: Math.min(1, score) };
  }
  return best && best.score >= MIN_SCORE ? best : null;
}
