import { queryClient } from "@/app/query-client";
import { seasonQuery } from "@/catalog/season";
import type { LibraryEntry, Viewer } from "@/domain/library";
import { seasonOf } from "@/domain/media";
import type { ScoreFormat } from "@/domain/score";
import { LIST_STATUSES } from "@/domain/status";
import { createMemoryProvider } from "@/providers/memory";
import { newEntry } from "./entry-logic";

/**
 * Sesión de demostración (`pnpm demo`): lista en memoria con anime reales de la temporada,
 * latencia simulada y algún fallo ocasional para ver la UI optimista y el rollback.
 */
export async function createDemoSession() {
  const { season, year } = seasonOf(new Date());
  const media = await queryClient.fetchQuery(seasonQuery(season, year));
  const now = Date.now();
  const entries: LibraryEntry[] = media.slice(0, 20).map((m, i) => {
    const status = LIST_STATUSES[i % LIST_STATUSES.length] ?? "planning";
    const episodes = m.episodes ?? 12;
    return newEntry(
      m,
      {
        status,
        progress:
          status === "completed" ? episodes : status === "planning" ? 0 : (i % episodes) + 1,
        score: status === "completed" || status === "dropped" ? 50 + ((i * 7) % 50) : 0,
      },
      now - i * 3_600_000,
    );
  });
  const viewer: Viewer = { id: 0, name: "Demo", avatarUrl: null, scoreFormat: demoScoreFormat() };
  return {
    provider: createMemoryProvider({
      viewer,
      entries,
      latencyMs: 600,
      failureRate: import.meta.env.VITE_DEMO_FAILURES === "0" ? 0 : 0.1,
    }),
    viewer,
  };
}

const SCORE_FORMATS: readonly ScoreFormat[] = [
  "POINT_100",
  "POINT_10_DECIMAL",
  "POINT_10",
  "POINT_5",
  "POINT_3",
];

/** Escala de la demo: sobre 10 con decimales, o la de `localStorage["animeguri:demo-score-format"]`. */
function demoScoreFormat(): ScoreFormat {
  const chosen = localStorage.getItem("animeguri:demo-score-format");
  return SCORE_FORMATS.find((f) => f === chosen) ?? "POINT_10_DECIMAL";
}
