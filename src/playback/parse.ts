/**
 * Saca el título y el número de episodio de lo que dicen los reproductores: nombres de fichero
 * ("[SubsPlease] Sousou no Frieren - 07 (1080p) [ABCD1234].mkv"), títulos de ventana
 * ("Frieren - 07.mkv - VLC media player") o títulos de Stremio ("Frieren (2023) - S01E07").
 */

export interface ParsedEpisode {
  title: string;
  episode: number | null;
  season: number | null;
}

// Sufijos que añaden los reproductores y navegadores al título de la ventana.
const WINDOW_SUFFIX =
  /\s+[-–—|]\s+(vlc media player|vlc|mpv|stremio|mpc-hc|mpc-be|potplayer|google chrome|microsoft edge|mozilla firefox|brave|opera)\s*$/i;
const EXTENSION = /\.(mkv|mp4|avi|webm|m4v|mov|ts|flv|wmv)$/i;
// Etiquetas técnicas entre paréntesis o sueltas.
const TECH =
  /\b(\d{3,4}p|[xh]\.?26[45]|hevc|avc|aac\d?(\.\d)?|flac|opus|ddp?\d?(\.\d)?|10-?bit|8-?bit|web-?(dl|rip)?|bd(rip)?|blu-?ray|dual[- ]audio|multi[- ]subs?|hdr|sdr|repack|v\d)\b/gi;

export function parseEpisodeTitle(raw: string): ParsedEpisode | null {
  let text = raw.trim();
  if (!text) return null;
  text = text.replace(WINDOW_SUFFIX, "");
  text = text.split(/[\\/]/).pop() ?? text; // ruta → fichero
  text = text.replace(EXTENSION, "");
  // Nombres tipo escena: puntos o guiones bajos en vez de espacios.
  if (!text.includes(" ") && /[._]/.test(text)) text = text.replace(/[._]/g, " ");
  // Grupos y hashes entre corchetes, y etiquetas técnicas entre paréntesis.
  text = text.replace(/\[[^\]]*\]/g, " ").replace(/\{[^}]*\}/g, " ");
  text = text.replace(/\(([^)]*)\)/g, (match, inner: string) =>
    /^(19|20)\d{2}$/.test(inner.trim()) || TECH.test(inner) || /^[0-9a-f]{8}$/i.test(inner.trim())
      ? " "
      : match,
  );
  TECH.lastIndex = 0;

  const patterns: [RegExp, (m: RegExpMatchArray) => { season: number | null; episode: number }][] =
    [
      [/\bS(\d{1,2})\s*E(\d{1,4})\b/i, (m) => ({ season: Number(m[1]), episode: Number(m[2]) })],
      [/\b(\d{1,2})x(\d{1,4})\b/i, (m) => ({ season: Number(m[1]), episode: Number(m[2]) })],
      [/(?:^|\s)第\s*(\d{1,4})\s*[話话集]/, (m) => ({ season: null, episode: Number(m[1]) })],
      [
        /\b(?:episodio|episode|ep|e)\.?\s*(\d{1,4})\b/i,
        (m) => ({ season: null, episode: Number(m[1]) }),
      ],
      [
        /\s[-–—]\s*(\d{1,4})(?:v\d)?(?=\s|$|\s*[-–—])/,
        (m) => ({ season: null, episode: Number(m[1]) }),
      ],
      [/\s(\d{1,4})(?:v\d)?\s*$/, (m) => ({ season: null, episode: Number(m[1]) })],
    ];

  for (const [re, read] of patterns) {
    const m = text.match(re);
    if (!m || m.index === undefined) continue;
    const { season, episode } = read(m);
    // Un año o una resolución no son un episodio.
    if (/^(19|20)\d{2}$/.test(String(episode)) || episode === 0) continue;
    const before = text.slice(0, m.index);
    const title = cleanTitle(before);
    if (!title) continue;
    return { title, episode, season };
  }
  const title = cleanTitle(text);
  return title ? { title, episode: null, season: null } : null;
}

function cleanTitle(text: string): string {
  return text
    .replace(TECH, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—|:,.]+|[\s\-–—|:,.]+$/g, "")
    .trim();
}
