# Backlog

## Dónde estamos

**Fase 3 terminada el 2026-11-28** en la rama `fase-3-pulido` (`main` tiene hasta la fase 2.5 y
las fichas). Pendiente de que el usuario la revise.

- Panel al completar (nota, secuela, deshacer), filtros y orden en la biblioteca, cola de cambios
  sin conexión, calendario de emisiones ("Nuevos para ti" + semana), página de ajustes (títulos,
  doblaje, animaciones, datos, atajos) e icono de la app (`design/icon`).
- Todo verificado en WebKit en modo demo (incluido cortar la red para la cola offline).

## Siguiente paso

Fase 5: detección de lo que se reproduce (Stremio prioritario, VLC) y Discord Rich Presence.
Hay que investigar cómo exponer lo que reproduce Stremio (título de ventana, servidor local en
127.0.0.1:11470…) antes de diseñar.

## Pendiente de confirmar

- Rediseño "estantería de tinta" (SPEC §8): pendiente de la opinión del usuario.

## Notas técnicas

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
