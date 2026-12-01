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
  keychain, HTTP para MAL); la lectura de reproducción y Discord van en crates aparte
  (`src-tauri/playback`, `src-tauri/discord`).
- **Verificar la UI en WebKit** (motor del webview en macOS), no solo en Chromium.
- **El diseño es la prioridad del proyecto**: nada de componentes genéricos (SPEC §8).
- Respeta el rate limit de AniList (SPEC §4): nada de peticiones por cada tarjeta.
- Commits pequeños en formato convencional (`feat:`, `fix:`, `chore:`…).

## Comandos

- `pnpm app` — app de escritorio en desarrollo (Tauri + Vite).
- `pnpm dev` — solo la UI en el navegador (`http://localhost:1420`), útil para iterar rápido.
- `pnpm demo` — la UI en el navegador con una lista en memoria (sin cuenta), para la biblioteca.
- `pnpm check` — typecheck + Biome + Vitest.
- `pnpm test:rust` — tests de `src-tauri` y de los crates `playback` y `discord`.
- `cd src-tauri/playback && cargo run --example snapshot -- --watch` — qué ve el lector de reproducción.
- `cd src-tauri/playback && cargo run --example addon` — el addon local de Stremio sin abrir la app:
  enseña lo que Stremio le pide.
- `cargo clippy --manifest-path src-tauri/playback/Cargo.toml --target x86_64-pc-windows-msvc` —
  comprobar que lo de Windows compila (igual con `discord/`).
- `pnpm codegen` — regenera los tipos de las operaciones GraphQL.
- `pnpm publicar [parche|minor|major|actual]` — publica una versión en GitHub (compila macOS y
  Windows en Actions). La app instalada se actualiza sola. Requiere `main` subido y sin cambios.
- `pnpm schema:pull` — actualiza el schema de AniList desde la red.

## Publicación y actualizaciones

- La versión vive solo en `package.json` (`tauri.conf.json` apunta ahí).
- `.github/workflows/release.yml` publica: comprueba, sube el número, etiqueta, compila y sube los
  instaladores con un `latest.json` firmado. La app lo consulta (`src-tauri/src/updates.rs`).
- La clave privada de firma de actualizaciones está en `~/.tauri/animeguri.key` (fuera del repo) y
  en el secreto `TAURI_SIGNING_PRIVATE_KEY` del repositorio. Nunca se imprime ni se commitea. Si se
  pierde, las apps instaladas no aceptarán más actualizaciones.
- En desarrollo los tokens van a un fichero local (`dev-secrets.json`, 0600) en vez del llavero:
  el llavero de macOS pediría la contraseña tras cada recompilación.
