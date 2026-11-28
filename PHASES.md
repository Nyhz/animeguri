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

- [x] Paleta `⌘K` con búsqueda en vivo (debounce, caché, navegación con teclado)
- [x] Ficha de anime: hero con banner y color, datos, géneros, estudios, emisión con cuenta atrás
- [x] Relaciones (precuela, secuela, spin-off…) navegables
- [x] Personajes con actores de voz (idioma seleccionable) y staff
- [x] Recomendaciones
- [x] Transición compartida portada → hero
- [x] Páginas de personaje y de actor/staff

**Hecho cuando:** se puede buscar cualquier anime y navegar ficha → secuela → personaje → actor
sin recargas visibles y sin superar el rate limit en un uso normal.

## Fase 2 — Cuenta y biblioteca (AniList)

- [x] Servidor de loopback OAuth en Rust y login con AniList
- [x] Token en el keychain; logout
- [x] `AniListListProvider`: viewer, biblioteca, guardar y borrar entradas
- [x] Biblioteca por estados (vista lista/cuadrícula) con contadores en la barra lateral
- [x] Añadir desde la paleta, la ficha y las tarjetas; mover de estado; +1/-1; nota; notas de texto
- [x] Optimistic updates con rollback y toast con "Deshacer"
- [x] Vista kanban con arrastrar y soltar entre estados
- [x] Atajos de teclado (SPEC §2.3) y menú contextual

Verificado con la cuenta real del usuario (login y guardado en anilist.co) el 2026-11-28.

**Hecho cuando:** con una cuenta real, todas las acciones de lista se reflejan al instante en la app
y en anilist.co, y se pueden deshacer.

## Fase 2.5 — Rediseño visual (adelantado a petición del usuario)

- [x] Dirección "estantería de tinta" (SPEC §8): paleta, Dela Gothic One, sellos hanko, screentone
- [x] Navegación por lomos y búsqueda flotante
- [x] Tooltips propios en forma de bocadillo
- [x] Portadas con inclinación 3D, tira de episodios, cuentakilómetros, "+1", estampado 完
- [x] Biblioteca en portadas y en tiras; cabeceras por estado
- [x] Tablero en el orden pedido, columnas reordenables y tarjetas nuevas
- [x] Ficha de anime rediseñada (estuche 3D, tira de episodios clicable, viñetas, ruta, cartas,
  créditos, estantería, barra fija)
- [x] Fichas de personaje y de staff, y páginas de "Ver todos" con el mismo lenguaje

## Fase 3 — Pulido, calendario, ajustes e icono

- [x] Auto-Completed al último episodio (con fecha) y paso a Watching al empezar
- [x] Tematizado por `coverImage.color`, animaciones de progreso y celebración
- [x] Pedir nota al completar
- [x] Sugerir secuela al completar
- [x] Filtros y orden en la biblioteca (nota, progreso, actualizado, temporada, formato)
- [x] Cola de cambios offline con reintentos
- [x] `prefers-reduced-motion` y revisión de accesibilidad
- [x] Calendario de emisiones (semana con lo que sale de tu lista, cuentas atrás, episodios nuevos)
- [x] Página de ajustes
- [x] Icono de la app

## Fase 4 — MyAnimeList como proveedor de listas

- [ ] Login con MAL (PKCE) por el loopback, refresh de token
- [ ] `MalListProvider` vía `tauri-plugin-http`, traducción `idMal` ↔ id de AniList
- [ ] Selector de proveedor de listas en ajustes
- [ ] Manejo de animes sin `idMal`

## Fase 5 — Detección de reproducción y Discord Rich Presence

- [x] Lector de reproducción (crate `playback`): controles multimedia de Windows, ventanas,
  servidor de Stremio, interfaz web de VLC; diagnóstico en Ajustes
- [x] Interpretar títulos (fichero, ventana, Stremio) y emparejarlos con la lista
- [x] "Viendo ahora" en la barra superior y marcado automático al terminar
- [x] Discord Rich Presence (crate `discord`, IPC propio)
- [ ] **Validar en Windows con Stremio + Real-Debrid** (diagnóstico del usuario) y ajustar

Todo lo de Windows compila (`cargo clippy --target x86_64-pc-windows-msvc`) pero no se ha podido
ejecutar en Windows: falta el informe de diagnóstico del usuario.

