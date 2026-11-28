import { toast } from "sonner";
import { createAniListClient } from "./client";

/**
 * Cliente de AniList compartido por toda la app, para que el control del rate limit sea global.
 * El token se conectará en la fase 2 (login).
 */
export const anilist = createAniListClient({
  onRateLimitWait: (ms) => {
    toast.message("AniList está limitando las peticiones", {
      id: "anilist-rate-limit",
      description: `Se reanudan solas en ${Math.ceil(ms / 1000)} s.`,
    });
  },
});
