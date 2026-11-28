import { toast } from "sonner";
import { createAniListClient } from "./client";
import { getAniListToken } from "./token";

/**
 * Cliente de AniList compartido por toda la app, para que el control del rate limit sea global.
 * Con sesión iniciada envía el token, así AniList respeta las preferencias del usuario
 * (idioma de los títulos, contenido adulto).
 */
export const anilist = createAniListClient({
  getToken: getAniListToken,
  onRateLimitWait: (ms) => {
    toast.message("AniList está limitando las peticiones", {
      id: "anilist-rate-limit",
      description: `Se reanudan solas en ${Math.ceil(ms / 1000)} s.`,
    });
  },
});
