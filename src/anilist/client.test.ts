import { describe, expect, it, vi } from "vitest";
import { AniListError, createAniListClient, RateLimitError, type TypedDocument } from "./client";

const QUERY: TypedDocument<{ Media: { id: number } }, { id: number }> = {
  toString: () => "query ($id: Int) { Media(id: $id) { id } }",
};

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function setup(responses: Array<Response | Error>) {
  let clock = 1_000_000;
  const sleeps: number[] = [];
  const fetch = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => {
    const next = responses.shift();
    if (!next) throw new Error("no quedan respuestas");
    if (next instanceof Error) throw next;
    return next;
  });
  const onRateLimitWait = vi.fn();
  const client = createAniListClient({
    fetch: fetch as unknown as typeof globalThis.fetch,
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
    getToken: () => "tok",
    onRateLimitWait,
  });
  return { client, fetch, sleeps, onRateLimitWait };
}

describe("createAniListClient", () => {
  it("envía la query, las variables y el token", async () => {
    const { client, fetch } = setup([json({ data: { Media: { id: 1 } } })]);
    await expect(client.request(QUERY, { id: 1 })).resolves.toEqual({ Media: { id: 1 } });

    const init = fetch.mock.calls[0]?.[1];
    expect(JSON.parse(String(init?.body))).toEqual({
      query: QUERY.toString(),
      variables: { id: 1 },
    });
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer tok");
  });

  it("ante un 429 espera Retry-After y reintenta", async () => {
    const { client, sleeps, onRateLimitWait } = setup([
      json({ errors: [{ message: "Too Many Requests." }] }, 429, {
        "Retry-After": "7",
        "X-RateLimit-Remaining": "0",
      }),
      json({ data: { Media: { id: 1 } } }),
    ]);
    await expect(client.request(QUERY, { id: 1 })).resolves.toEqual({ Media: { id: 1 } });
    expect(sleeps).toEqual([7000]);
    expect(onRateLimitWait).toHaveBeenCalledWith(7000);
  });

  it("si se agota el cupo, espera al reset antes de la siguiente petición", async () => {
    const { client, sleeps, fetch } = setup([
      json({ data: { Media: { id: 1 } } }, 200, { "X-RateLimit-Remaining": "0" }),
      json({ data: { Media: { id: 2 } } }, 200, { "X-RateLimit-Remaining": "29" }),
    ]);
    await client.request(QUERY, { id: 1 });
    expect(sleeps).toEqual([]);
    await client.request(QUERY, { id: 2 });
    expect(sleeps).toEqual([60_000]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("con cupo disponible no espera", async () => {
    const { client, sleeps } = setup([
      json({ data: { Media: { id: 1 } } }, 200, { "X-RateLimit-Remaining": "5" }),
      json({ data: { Media: { id: 2 } } }),
    ]);
    await client.request(QUERY, { id: 1 });
    await client.request(QUERY, { id: 2 });
    expect(sleeps).toEqual([]);
  });

  it("lanza RateLimitError al agotar los reintentos", async () => {
    const limited = () => json({}, 429, { "Retry-After": "1" });
    const { client } = setup([limited(), limited(), limited(), limited()]);
    await expect(client.request(QUERY, { id: 1 })).rejects.toBeInstanceOf(RateLimitError);
  });

  it("reintenta errores de red y 5xx con espera exponencial", async () => {
    const { client, sleeps } = setup([
      new TypeError("Failed to fetch"),
      json({}, 502),
      json({ data: { Media: { id: 1 } } }),
    ]);
    await expect(client.request(QUERY, { id: 1 })).resolves.toEqual({ Media: { id: 1 } });
    expect(sleeps).toEqual([1000, 2000]);
  });

  it("convierte los errores de GraphQL en AniListError", async () => {
    const { client } = setup([
      json({ data: { Media: null }, errors: [{ message: "Not Found.", status: 404 }] }, 404),
    ]);
    const error = await client.request(QUERY, { id: 999 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AniListError);
    expect((error as AniListError).isNotFound).toBe(true);
    expect((error as AniListError).message).toBe("Not Found.");
  });

  it("un token revocado (400 'Invalid token') cuenta como sesión no válida", async () => {
    const { client } = setup([
      json({ data: null, errors: [{ message: "Invalid token", status: 400 }] }, 400),
    ]);
    const error = await client.request(QUERY, { id: 1 }).catch((e: unknown) => e);
    expect((error as AniListError).isUnauthorized).toBe(true);
    expect(
      new AniListError("validación", 400, [{ message: "x", status: 400 }]).isUnauthorized,
    ).toBe(false);
  });

  it("devuelve data aunque haya errores parciales con 200", async () => {
    const { client } = setup([
      json({ data: { Media: { id: 1 } }, errors: [{ message: "campo deprecado" }] }),
    ]);
    await expect(client.request(QUERY, { id: 1 })).resolves.toEqual({ Media: { id: 1 } });
  });
});
