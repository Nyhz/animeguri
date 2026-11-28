# Backlog

## Dónde estamos

**Publicada la 0.1.5 (2026-11-28)** en `main`. Fases 1, 2, 3 y 5 hechas; falta la Fase 4 (MAL).
El usuario prueba en **Windows** con Stremio 5 + Real-Debrid y la app instalada (se actualiza sola).

- Confirmado por el usuario: detección de Stremio (SMTC), Discord Rich Presence con portada y barra
  de tiempo, actualizaciones desde la app.
- 0.1.3–0.1.5: raíl desplegable (Numo), iconos en sellos hanko en vez de kanji funcionales, Discord
  para anime fuera de la lista, diagnóstico "Qué ha reconocido", tablero en ventana estrecha,
  barras de desplazamiento propias sin salto, avisos arriba a la derecha, marcado al salir con el
  ending por delante, "Sin nota" en las tiras.

**Revisión completa (2026-11-28, sin publicar aún):** carátula, botón Volver desde cualquier
pantalla, cursor de mano, fallos de datos (token revocado, lista sin cargar, cola de pendientes,
progreso que retrocedía, clics rápidos, notas), atajos de lista eliminados y usabilidad de
calendario, tablero, listas y fichas. Ver commits `01c813c`..`f8bfe9c`.

## Siguiente paso

0. Publicar una versión con la revisión y que el usuario la pruebe en Windows.
1. Esperar la opinión del usuario sobre los sellos hanko con iconos (0.1.5).
2. Que confirme el marcado automático al terminar un episodio en Stremio (pasa a Watching desde
   Plan to Watch).
3. Fase 4: proveedor de MyAnimeList.

## Pendiente de confirmar

- Sellos hanko con iconos en el raíl y en la app (0.1.5).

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
- La caché se persiste en `localStorage` (claves `["catalog", …]` y `["library", …]`).

## Pendiente de la revisión (2026-11-28)

Datos:
- El detector cuenta minutos de reloj sin posición: una pausa larga o el Mac dormido marcan el
  episodio (`src/playback/detector.ts`). Acumular tiempo por lectura, solo con `playing`.
- `unwatchedCount` no cuenta el episodio cuyo `airingAt` ya pasó hasta que se refresca la lista.
- Un refetch de la lista (tras un fallo) puede pisar un guardado en vuelo: reaplicar en `queryFn`.
- Cuota de `localStorage` (caché persistida + cola): sin `retry` en el persister; mover la cola
  a un store de Tauri.
- Discord: los `invoke` en paralelo pueden aplicar una actividad vieja; serializarlos.
- Actualizador: un fallo al comprobar dice "No se ha podido actualizar"; el buster de caché
  podría incluir la versión de la app.

Usabilidad (baja):
- Confirmar al cerrar sesión si hay cambios pendientes.
- Chips de departamento en Equipo (`MediaPeoplePage`) cambian el hash y llenan el historial.
- `ErrorState`/`LoadMore` (`src/ui/states.tsx`) son genéricos; `HomePage` duplica el error.
- Botón de iniciar sesión del raíl sin texto con el raíl desplegado.
- Volver de las subpáginas (personajes/equipo) con enlace de texto en vez de la píldora.
- "Ver todos" en personajes es píldora y en equipo texto suelto.
- Nota de las Tiras no editable desde la fila; panel 完 no pausa su cierre con el foco.

## Ideas pendientes

- Virtualizar las columnas del tablero y la cuadrícula si la lista crece mucho (cientos de títulos
  en Completed).

## Futuro (fuera del MVP)

- Sincronizar dos cuentas (AniList + MAL) a la vez.
- Autodetección de lo que se reproduce (títulos de ventana + parser tipo Anitomy).
- Discord Rich Presence y mini-player en la bandeja del sistema.
- "Wrapped" anual con las estadísticas del usuario.
