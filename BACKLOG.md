# Backlog

## Dónde estamos

**Rediseño visual hecho el 2026-11-28** (Fase 2.5 en `PHASES.md`, SPEC §8) en la rama
`fase-1-catalogo`. Fase 2 verificada con la cuenta real del usuario.

- El usuario pidió: orden del tablero Plan to Watch, Watching, On Hold, Completed, Dropped;
  columnas reordenables; y un diseño mucho más visual (animaciones, microinteracciones, tooltips
  propios, nada de listas ni barras laterales genéricas). **El diseño es la prioridad del proyecto.**
- Verificado en modo demo con capturas: biblioteca (portadas y tiras), tablero (arrastre de tarjetas
  y de columnas, orden persistido), ficha, estampado 完, deshacer, menú contextual y paleta.
- Después, el usuario pidió rehacer la ficha de anime porque parecía la de AniList: rehecha con la
  idea de "sacar el tomo de la estantería" (SPEC §8). Verificada en demo: giro de cartas y clic en
  la tira de episodios.
- Segunda vuelta de la ficha tras feedback: fuera las viñetas de datos, los créditos de ending y
  los lomos de recomendaciones (ilegibles en WebKit); "Ramales" → "Del mismo universo".
- Rediseñadas también las fichas de personaje (voces por idioma, aviso de cumpleaños) y de staff
  (pestañas voz/producción, "tienes N de sus series", filtro "solo las de mi lista"), y las páginas
  de "Ver todos" (personajes por papel, equipo por departamentos). Verificadas en WebKit.
- Arreglado tras feedback: las cartas giraban al pasar el ratón por toda la carta y no se podía
  abrir el personaje; ahora solo gira el círculo del actor. Añadido botón "Volver" con nombre.

## Siguiente paso

1. Que el usuario revise el rediseño en la app y diga qué ajustar.
2. Resto de la Fase 3: pedir nota al completar, sugerir secuela, cola offline, filtros y orden.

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
