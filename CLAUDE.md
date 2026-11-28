# Animeguri

App de escritorio (Tauri 2) para seguir anime con AniList como catálogo y listas intercambiables
(AniList ahora, MyAnimeList en el futuro). La fuente de verdad del producto es `SPEC.md`, el plan
es `PHASES.md` y el punto de retomada es `BACKLOG.md`.

## Cómo trabajar

- Antes de una tarea, lee las secciones relevantes de `SPEC.md` y `PHASES.md`.
- Al retomar en una sesión nueva, lee primero `BACKLOG.md` y mantenlo al día al pausar o cerrar fase.
- Trabaja **fase a fase y en orden**. Marca los checkboxes de `PHASES.md` al terminar cada tarea.
- Al terminar una fase, verifica su "Hecho cuando", resume y espera confirmación antes de seguir.
- Si algo del SPEC es ambiguo o inviable, pregunta. Las decisiones menores van a `DECISIONS.md`.
- Usa siempre la última versión estable de cada librería (compruébala con `npm view` / `cargo search`).

## Convenciones

- TypeScript estricto. Nada de `any` sin justificar.
- `src/domain`: tipos y lógica pura sin dependencias de AniList/MAL. Con tests.
- `src/providers`: implementaciones de `ListProvider`. La UI nunca llama a AniList/MAL para la lista
  directamente, solo a través de `src/library`.
- `src/catalog`: consultas de catálogo a AniList (siempre AniList).
- `src/graphql/generated` es generado (`pnpm codegen`): no se edita a mano.
- Operaciones GraphQL con la función `graphql()` de `src/graphql/generated`; después de añadir o
  cambiar una, ejecuta `pnpm codegen`.
- React con componentes funcionales y Tailwind. Rust mínimo en `src-tauri` (ventana, OAuth loopback,
  keychain, HTTP para MAL).
- Respeta el rate limit de AniList (SPEC §4): nada de peticiones por cada tarjeta.
- Commits pequeños en formato convencional (`feat:`, `fix:`, `chore:`…).

## Comandos

- `pnpm app` — app de escritorio en desarrollo (Tauri + Vite).
- `pnpm dev` — solo la UI en el navegador (`http://localhost:1420`), útil para iterar rápido.
- `pnpm demo` — la UI en el navegador con una lista en memoria (sin cuenta), para la biblioteca.
- `pnpm check` — typecheck + Biome + Vitest.
- `pnpm test:rust` — tests de `src-tauri` (en serie: el OAuth usa un puerto fijo).
- `pnpm codegen` — regenera los tipos de las operaciones GraphQL.
- `pnpm schema:pull` — actualiza el schema de AniList desde la red.
