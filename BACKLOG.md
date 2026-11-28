# Backlog

## Dónde estamos

**Fase 5 implementada el 2026-11-28** en la rama `fase-5-reproduccion` (sale de `fase-3-pulido`).
El usuario usa **Stremio oficial (v5) con Real-Debrid en Windows**; este Mac no tiene Stremio,
VLC ni Discord, así que nada de eso se ha podido probar de verdad.

- `src-tauri/playback`: lector de reproducción. Fuentes: SMTC de Windows (la apuesta principal),
  títulos de ventana (Windows), `127.0.0.1:11470/stats.json` de Stremio (probablemente vacío con
  Real-Debrid) e interfaz web de VLC. `cargo run --example snapshot -- --watch` para probarlo.
- `src/playback`: interpretar títulos (`parse.ts`), emparejar con la lista (`match.ts`), detección
  (`detect.ts` puro + `detector.ts`), "Viendo ahora" (`NowPlayingPill.tsx`) y Discord (`discord.ts`,
  `activity.ts`).
- `src-tauri/discord`: cliente IPC de Discord propio, probado contra un servidor falso.
- Verificado: tests, compilación para Windows, y en WebKit con una reproducción simulada en modo
  demo (`localStorage["animeguri:fake-playback"]`): detección, "Viendo ahora" y marcado al 85 %.

## Informe real de Windows (2026-11-28)

- **Stremio 5 (`stremio-shell-ng.exe`) publica en SMTC** el título con temporada y episodio
  ("The Apothecary Diaries S01E01 Maomao") y la posición y duración exactas. Es la fuente buena.
- El título de su ventana es solo "Stremio"; el servidor local devuelve `{}` (Real-Debrid).
- Casos añadidos a los tests (`parse.test.ts`, `detect.test.ts`).

## Siguiente paso

1. (Hecho: informe recibido.) Que el usuario ejecute la app en Windows, abra Ajustes → Reproducción → Diagnóstico mientras ve
   algo en Stremio y mande el informe ("Copiar informe"). Con eso: ajustar qué fuente se usa y el
   parser a los títulos reales de Stremio.
2. Que cree la aplicación de Discord y pruebe "Probar" en Ajustes → Discord.
3. Publicación lista (`pnpm publicar`, workflows, actualizador). Falta crear el repositorio
   `Nyhz/animeguri`, el secreto `TAURI_SIGNING_PRIVATE_KEY` y publicar la primera versión
   (`pnpm publicar actual` → 0.1.0).

## Pendiente de confirmar

- Rediseño "estantería de tinta" (SPEC §8): pendiente de la opinión del usuario.

## Notas técnicas

- Al filtrar la salida de `pnpm check`, incluir siempre `Test Files` y `FAIL`: un fichero de test
  que no llega a importarse no cuenta en "Tests" y pasaba desapercibido.
- Los módulos que importan `app/query-client` no se pueden importar en tests (usan
  `window.localStorage` al cargar): la lógica testeable va en módulos puros (`detect.ts`, `activity.ts`).

- **Verificar siempre en WebKit**, que es el motor del webview de Tauri en macOS: Chromium oculta
  fallos. Hay un WebKit de Playwright en `~/Library/Caches/ms-playwright/webkit-2359`; se lanza con
  `playwright-core` y `executablePath` apuntando a su `pw_run.sh`.
- WebKit: no usar `preserve-3d` + `backface-visibility` (pinta la cara trasera en espejo y aplana
  el 3D). Transformar cada pieza con su propia `perspective()` y pintar solo la cara visible.
  `line-clamp` rompe `writing-mode: vertical-rl`.

- Al editar con la app abierta, Vite recarga en caliente ficheros a medio escribir y la ventana
  puede quedarse con errores de importación: `touch index.html` fuerza una recarga completa.
- Los tests de Rust usan el puerto fijo del OAuth: `pnpm test:rust` los ejecuta en serie.
- En macOS, cada recompilación del binario de desarrollo puede hacer que el llavero pida permiso
  de nuevo para leer el token.

- App de AniList registrada (Client ID `58352`, redirect `http://localhost:47615/callback`), en
  `src/anilist/config.ts`. El Client Secret no se usa ni se guarda.
- Tailwind 4 elimina las variables de `@theme` que no aparecen en clases: las que solo se usan
  desde `style` van en `@theme static`.
- Biome 2.6 también formatea Markdown; está excluido en `biome.json` porque estropeaba los backticks.
- La caché del catálogo se persiste en `localStorage` (solo claves `["catalog", …]`).

## Ideas pendientes

- Virtualizar las columnas del tablero y la cuadrícula si la lista crece mucho (cientos de títulos
  en Completed).

## Futuro (fuera del MVP)

- Sincronizar dos cuentas (AniList + MAL) a la vez.
- Autodetección de lo que se reproduce (títulos de ventana + parser tipo Anitomy).
- Discord Rich Presence y mini-player en la bandeja del sistema.
- "Wrapped" anual con las estadísticas del usuario.
