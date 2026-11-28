# Decisiones

| Fecha      | Decisión                                                                          | Motivo                                                                                                |
| ---------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 2026-11-28 | AniList es siempre el catálogo; la lista va detrás de una interfaz `ListProvider` | MAL no ofrece personajes/actores en su API oficial y así la experiencia es igual con cualquier cuenta |
| 2026-11-28 | Id canónico = id de AniList; MAL se traduce con `idMal`                           | Evita mantener una tabla de correspondencias propia                                                   |
| 2026-11-28 | Nota interna 0–100 (entero)                                                       | Cubre sin pérdida todos los formatos de AniList (`POINT_10_DECIMAL` incluido) y MAL (0–10)            |
| 2026-11-28 | Tauri 2 (última estable 2.x), no Tauri 3                                          | Tauri 3 está en alpha en crates.io                                                                    |
| 2026-11-28 | TypeScript 7 (compilador nativo)                                                  | Es la última estable; la app solo usa `tsc` como typecheck y Vite transpila                           |
| 2026-11-28 | AniList desde el webview con `fetch`                                              | AniList permite CORS y expone las cabeceras de rate limit; la UI funciona también en navegador        |
| 2026-11-28 | OAuth con servidor de loopback en Rust en vez de deep link                        | Los deep links en macOS solo funcionan con la app instalada, no en `tauri dev`                        |
| 2026-11-28 | Codegen con `documentMode: "string"`                                              | No hace falta el runtime de `graphql` en el bundle; se envía el string tal cual                       |
| 2026-11-28 | Proyecto de un solo paquete (no monorepo)                                         | Solo hay una app; se puede partir más adelante si hace falta                                          |
| 2026-11-28 | La app se llama Animeguri (`dev.nyhz.animeguri`) | Elegido por el usuario |
| 2026-11-28 | El Client Secret de AniList no se guarda en el repo ni en la app | El implicit grant solo necesita el Client ID; un secreto embebido en una app de escritorio no es secreto |
