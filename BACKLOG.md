# Backlog

## Dónde estamos

**Publicada la 0.1.7 (2026-11-29)** en `main`. Fases 1, 2, 3 y 5 hechas; falta la Fase 4 (MAL).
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
calendario, tablero, listas y fichas; después detector, Discord, actualizador, caché, estados
de error, raíl sin sesión, nota en las Tiras y subpáginas. Ver commits `01c813c`..`117a714`.

**Marcado de episodios rehecho (2026-12-01, sin publicar ni commitear):** ya no marca mientras
se ve. Motor puro en `src/playback/watch.ts` (regla, acumulado por episodio, decisión al cerrar /
siguiente / final del vídeo), con sesiones simuladas en `watch.test.ts`; `detector.ts` solo le da
lecturas y aplica lo que decide. Probado de punta a punta en WebKit con `pnpm demo` y
`localStorage["animeguri:fake-playback"]`. Falta que el usuario lo confirme en Windows con Stremio.

**Stremio (2026-12-01):** informes reales del usuario (Stremio 5.0.28 + Real-Debrid) en
`src/playback` → conclusiones:
- Los controles multimedia dan el título incrustado en el fichero, no uno de Stremio: "Proyecto
  Apple" (Spy x Family S01E13), "Kusuriya no Hitorigoto 2nd Season - 01", "Demon Slayer: Kimetsu no
  Yaiba S03E01 …", "Your.Name.2016.2160p.BluRay…". Con esos cuatro la app no acierta ninguno.
- Sí son fiables: pausa (`playing: false`, posición congelada), posición cada segundo, la sesión
  desaparece al salir al menú, y el salto automático al siguiente se ve como cambio de título.
- Stremio fusionó (19–25 nov) publicar "Serie - Título (1x13)" (`force-media-title`); aún no está
  en la 5.0.28. Usará la numeración de Stremio (Spy x Family T1 = 25 episodios), no la de AniList.
- **Addon local** (Ajustes → Reproducción → Addon de Stremio): confirmado en el equipo del usuario.
  Llega `tt13706018:1:13` al empezar cada vídeo (dos veces), también en el salto automático y desde
  "Continue watching"; siempre ids de IMDb, también en los de título en japonés.
- **Hecho (sin publicar):** identidad por addon + progreso por controles multimedia
  (`src/playback/stremio/`: `resolve.ts` traduce por fechas de emisión, `lookup.ts` pide Cinemeta y
  AniList una vez por serie, `session.ts` ata el vídeo del addon a lo que suena). Probado con 30
  casos reales en `resolve.test.ts` y de punta a punta en WebKit. Falta que el usuario lo pruebe en
  Windows.
- Para regenerar `src/playback/stremio/fixtures.json`: pedir `v3-cinemeta.strem.io/meta/{series|movie}/{tt}.json`
  y la búsqueda `StremioFranchise` de AniList para cada id, y recortar a lo que usa `resolve.ts`.
- **Pendiente:** botón "Ver en Stremio" (`stremio:///detail/…`, necesita la traducción inversa);
  variantes de diseño de "ya cuenta" en Viendo ahora; sinónimos de AniList y recordar asociaciones
  manuales para el respaldo por título; analizador propio de nombres de fichero (hoy 50 % frente al
  91 % de Anitomy en sus 251 casos) y ficheros abiertos, para reproductores locales. Especiales de
  Stremio (temporada 0) no se traducen.

**Nota con medio punto (2026-12-03, sin publicar ni commitear):** cinta washi en `ScorePicker.tsx`
(ficha, fila de la lista, panel de completado); notas decimales con coma. Probado en WebKit con
`pnpm demo` (la demo usa ahora "Sobre 10 con decimales"; otra escala con
`localStorage["animeguri:demo-score-format"]`). Falta que el usuario lo pruebe en la app.

**Ver en Stremio (2026-12-03, sin publicar):** botón en "Dónde verlo" de la ficha y opción en el
menú contextual (`src/playback/stremio/find.ts`, `reverse.ts`, `use-stremio.ts`). Probado en WebKit
con `pnpm demo` y Cinemeta real (Spy x Family Parte 2 → `tt13706018:1:13`, Your Name → película,
completado → la serie). Falta que el usuario lo pruebe en Windows, y en especial que
`stremio:///search?search=…` (cuando no se encuentra la serie) abre la búsqueda de Stremio.
Los OVA y especiales siempre van a la búsqueda.

## Siguiente paso

0. Que el usuario pruebe la 0.1.7 en Windows: revisión completa, IndexedDB, Discord con la
   aplicación Animeguri para todos y etiquetas/episodios/ficha en estilo pegatina
   (`src/ui/sticker.ts`).
1. Esperar la opinión del usuario sobre los sellos hanko con iconos (0.1.5).
2. Que confirme el marcado automático al terminar un episodio en Stremio (pasa a Watching desde
   Plan to Watch).
3. Fase 4: proveedor de MyAnimeList.
4. Fase 6 hecha (2026-11-29, sin publicar): bienvenida, paseo y pistas (SPEC §9,
   `src/features/onboarding`). Rediseñada el 2026-11-29 con el estilo «el muro se vuelve tuyo»
   (canvas de diseño: https://claude.ai/artifact/NLkCTHg54b95qRxrNWETGE). Falta que el usuario
   pruebe el login desde la bienvenida en la app y el caso de una cuenta sin animes. Para verla otra vez: Ajustes → Primeros pasos, o `?bienvenida` en
   `pnpm demo`.

## Pendiente de confirmar

- Sellos hanko con iconos en el raíl y en la app (0.1.5).

## Notas técnicas

- Al filtrar la salida de `pnpm check`, incluir siempre `Test Files` y `FAIL`: un fichero de test
  que no llega a importarse no cuenta en "Tests" y pasaba desapercibido.
- En modo demo, quitar `animeguri:fake-playback` es "no hay lectura" (el detector no avanza),
  no "no suena nada": para simular que se cierra el reproductor hay que dejar un snapshot sin items.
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

## Rendimiento (medido 2026-11-28, WebKit sin GPU, compilación de producción en modo demo)

- Un +1: caché optimista escrita en 1–3 ms, cambio visible en el DOM en ~10–17 ms y el peor
  fotograma ~35–42 ms (en reposo ~19 ms).
- IndexedDB frente a `localStorage`: misma cifra de arranque (~450 ms hasta la primera tarjeta) y
  +1–2 ms en la lista; se queda por fiabilidad.
- Probado y descartado (sin mejora o peor): `React.memo` en tarjetas, que la tira de episodios se
  suscriba por su cuenta, `notifyManager.setScheduler(queueMicrotask)`. Con listas de cientos de
  títulos habría que volver a medir (ver "Virtualizar").
- Para medir: `vite build` con `VITE_DEMO=1` + `vite preview`, y parar el servidor por puerto
  (`lsof -ti tcp:PUERTO | xargs kill`): `pkill -f "vite preview"` no lo encuentra y deja un
  servidor viejo sirviendo la compilación anterior.

## Ideas pendientes

- Virtualizar las columnas del tablero y la cuadrícula si la lista crece mucho (cientos de títulos
  en Completed).

## Futuro (fuera del MVP)

- Sincronizar dos cuentas (AniList + MAL) a la vez.
- Autodetección de lo que se reproduce (títulos de ventana + parser tipo Anitomy).
- Discord Rich Presence y mini-player en la bandeja del sistema.
- "Wrapped" anual con las estadísticas del usuario.
