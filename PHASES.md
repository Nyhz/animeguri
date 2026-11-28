# Fases

Se trabaja fase a fase y en orden. Al cerrar una fase se verifica su "Hecho cuando" y se para.

## Fase 0 — Cimientos

- [x] Proyecto Tauri 2 + React + Vite + TypeScript estricto con las últimas versiones
- [x] Tailwind 4, Biome, Vitest, scripts `check` / `codegen` / `schema:pull`
- [x] Schema de AniList versionado y codegen de operaciones tipadas
- [x] Modelo de dominio (`ListStatus`, `Score`, `LibraryEntry`) e interfaz `ListProvider`
- [x] Conversión de notas entre formatos (tests)
- [x] Cliente de AniList con manejo de rate limit y reintento ante 429 (tests)
- [x] Shell de la app: ventana, barra lateral con las 5 listas, router, TanStack Query persistido
- [x] Documentación: SPEC, PHASES, BACKLOG, DECISIONS, CLAUDE.md

**Hecho cuando:** `pnpm check` pasa, `pnpm app` abre la ventana con el shell y la pantalla de
inicio muestra datos reales de AniList (anime en emisión esta temporada).

## Fase 1 — Catálogo

- [ ] Paleta `⌘K` con búsqueda en vivo (debounce, caché, navegación con teclado)
- [ ] Ficha de anime: hero con banner y color, datos, géneros, estudios, emisión con cuenta atrás
- [ ] Relaciones (precuela, secuela, spin-off…) navegables
- [ ] Personajes con actores de voz (idioma seleccionable) y staff
- [ ] Recomendaciones
- [ ] Transición compartida portada → hero
- [ ] Páginas de personaje y de actor/staff

**Hecho cuando:** se puede buscar cualquier anime y navegar ficha → secuela → personaje → actor
sin recargas visibles y sin superar el rate limit en un uso normal.

## Fase 2 — Cuenta y biblioteca (AniList)

- [ ] Servidor de loopback OAuth en Rust y login con AniList
- [ ] Token en el keychain; logout
- [ ] `AniListListProvider`: viewer, biblioteca, guardar y borrar entradas
- [ ] Biblioteca por estados (vista lista/cuadrícula) con contadores en la barra lateral
- [ ] Añadir desde la paleta, la ficha y las tarjetas; mover de estado; +1/-1; nota; notas de texto
- [ ] Optimistic updates con rollback y toast con "Deshacer"
- [ ] Vista kanban con arrastrar y soltar entre estados
- [ ] Atajos de teclado (SPEC §2.3) y menú contextual

**Hecho cuando:** con una cuenta real, todas las acciones de lista se reflejan al instante en la app
y en anilist.co, y se pueden deshacer.

## Fase 3 — Pulido de UX

- [ ] Cola de cambios offline con reintentos
- [ ] Auto-Completed al último episodio + petición de nota
- [ ] Sugerir secuela al completar
- [ ] Tematizado dinámico por `coverImage.color`, animaciones de progreso y celebración
- [ ] Filtros y orden en la biblioteca (nota, progreso, actualizado, temporada)
- [ ] `prefers-reduced-motion` y revisión de accesibilidad

## Fase 4 — MyAnimeList como proveedor de listas

- [ ] Login con MAL (PKCE) por el loopback, refresh de token
- [ ] `MalListProvider` vía `tauri-plugin-http`, traducción `idMal` ↔ id de AniList
- [ ] Selector de proveedor de listas en ajustes
- [ ] Manejo de animes sin `idMal`
