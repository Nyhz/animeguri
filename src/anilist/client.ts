/**
 * Cliente GraphQL de AniList con control del rate limit (SPEC §4).
 *
 * - Lee `X-RateLimit-Remaining` / `X-RateLimit-Reset` y, si se ha agotado el cupo, espera antes de
 *   enviar la siguiente petición en vez de provocar un 429.
 * - Ante un 429 espera lo que diga `Retry-After` y reintenta.
 * - Ante errores de red o 5xx reintenta con espera exponencial.
 */

export const ANILIST_ENDPOINT = "https://graphql.anilist.co";

/** Compatible con el `TypedDocumentString` que genera graphql-codegen. */
export interface TypedDocument<TResult, TVariables> {
  __apiType?: (variables: TVariables) => TResult;
  toString(): string;
}

export interface GraphQLErrorItem {
  message: string;
  status?: number;
}

/** AniList ha respondido con errores (no encontrado, token inválido, validación…). */
export class AniListError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors: GraphQLErrorItem[] = [],
  ) {
    super(message);
    this.name = "AniListError";
  }

  /**
   * Sin sesión válida. AniList responde 401 si falta el token, pero con un token revocado o
   * caducado responde 400 con el mensaje "Invalid token".
   */
  get isUnauthorized(): boolean {
    return (
      this.status === 401 ||
      this.errors.some((e) => e.status === 401 || /invalid token/i.test(e.message))
    );
  }

  get isNotFound(): boolean {
    return this.status === 404 || this.errors.some((e) => e.status === 404);
  }
}

/** Se ha agotado el rate limit y no quedan reintentos. */
export class RateLimitError extends Error {
  constructor(readonly retryAfterMs: number) {
    super(`AniList ha limitado las peticiones; reintenta en ${Math.ceil(retryAfterMs / 1000)} s`);
    this.name = "RateLimitError";
  }
}

export interface AniListClientOptions {
  fetch?: typeof fetch;
  /** Token OAuth del usuario, si hay sesión. Se consulta en cada petición. */
  getToken?: () => string | null;
  /** Reintentos ante 429, 5xx o error de red. */
  maxRetries?: number;
  /** Se llama cuando el cliente va a esperar por el rate limit, para avisar en la UI. */
  onRateLimitWait?: (waitMs: number) => void;
  /** Inyectables para tests. */
  now?: () => number;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
}

export interface RequestOptions {
  signal?: AbortSignal;
}

export interface AniListClient {
  request<TResult, TVariables>(
    document: TypedDocument<TResult, TVariables>,
    variables: TVariables,
    options?: RequestOptions,
  ): Promise<TResult>;
}

const WINDOW_MS = 60_000;
const BASE_BACKOFF_MS = 1_000;

export function abortableSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(signal?.reason);
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function headerNumber(headers: Headers, name: string): number | null {
  const raw = headers.get(name);
  if (raw === null) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export function createAniListClient(options: AniListClientOptions = {}): AniListClient {
  const doFetch = options.fetch ?? globalThis.fetch.bind(globalThis);
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? abortableSleep;
  const maxRetries = options.maxRetries ?? 3;

  // Estado del rate limit compartido por todas las peticiones de este cliente.
  let remaining: number | null = null;
  let resetAt: number | null = null;

  async function waitForQuota(signal?: AbortSignal): Promise<void> {
    if (remaining === null || remaining > 0 || resetAt === null) return;
    const wait = resetAt - now();
    if (wait <= 0) {
      remaining = null;
      resetAt = null;
      return;
    }
    options.onRateLimitWait?.(wait);
    await sleep(wait, signal);
    remaining = null;
    resetAt = null;
  }

  function updateQuota(headers: Headers): void {
    const left = headerNumber(headers, "X-RateLimit-Remaining");
    if (left === null) return;
    remaining = left;
    const reset = headerNumber(headers, "X-RateLimit-Reset");
    if (reset !== null) resetAt = reset * 1000;
    else if (left <= 0) resetAt = now() + WINDOW_MS;
  }

  async function request<TResult, TVariables>(
    document: TypedDocument<TResult, TVariables>,
    variables: TVariables,
    { signal }: RequestOptions = {},
  ): Promise<TResult> {
    const token = options.getToken?.() ?? null;
    const body = JSON.stringify({ query: document.toString(), variables });

    for (let attempt = 0; ; attempt++) {
      await waitForQuota(signal);

      let response: Response;
      try {
        response = await doFetch(ANILIST_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body,
          signal: signal ?? null,
        });
      } catch (error) {
        if (signal?.aborted || attempt >= maxRetries) throw error;
        await sleep(BASE_BACKOFF_MS * 2 ** attempt, signal);
        continue;
      }

      updateQuota(response.headers);

      if (response.status === 429) {
        const retryAfterS = headerNumber(response.headers, "Retry-After");
        const wait = retryAfterS !== null ? retryAfterS * 1000 : WINDOW_MS;
        remaining = 0;
        resetAt = now() + wait;
        if (attempt >= maxRetries) throw new RateLimitError(wait);
        continue; // waitForQuota hará la espera
      }

      if (response.status >= 500 && attempt < maxRetries) {
        await sleep(BASE_BACKOFF_MS * 2 ** attempt, signal);
        continue;
      }

      let payload: { data?: TResult | null; errors?: GraphQLErrorItem[] };
      try {
        payload = await response.json();
      } catch {
        throw new AniListError(
          `Respuesta no válida de AniList (${response.status})`,
          response.status,
        );
      }

      // AniList puede responder 200 con `data` y errores parciales: en ese caso nos quedamos con
      // `data`. Si el status no es 2xx (p. ej. 404 con `data: { Media: null }`) es un error.
      if (!response.ok || !payload.data) {
        const errors = payload.errors ?? [];
        const message = errors.length
          ? errors.map((e) => e.message).join("; ")
          : `AniList respondió ${response.status}`;
        throw new AniListError(message, response.status, errors);
      }
      return payload.data;
    }
  }

  return { request };
}
