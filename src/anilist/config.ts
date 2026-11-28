/**
 * App registrada en https://anilist.co/settings/developer.
 *
 * El Client ID es público (va en la URL de autorización). El Client Secret NO se usa: el login es
 * un implicit grant (SPEC §6) y no debe estar nunca en el código ni en la app empaquetada.
 */
export const ANILIST_CLIENT_ID = "58352";

/** Debe coincidir exactamente con la redirect URL registrada en AniList. */
export const OAUTH_REDIRECT_URI = "http://localhost:47615/callback";

export const ANILIST_AUTHORIZE_URL = `https://anilist.co/api/v2/oauth/authorize?client_id=${ANILIST_CLIENT_ID}&response_type=token`;
