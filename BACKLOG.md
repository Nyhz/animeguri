# Backlog

## Dónde estamos

**Fase 1 (Catálogo) terminada el 2026-11-28** en la rama `fase-1-catalogo`, pendiente de
confirmación para empezar la fase 2. La fase 0 está en la misma rama (sin fusionar a `main`).

- Paleta `⌘K` / `Ctrl+K` (y `/`) con búsqueda en vivo, navegación con teclado y "vistos hace poco".
- Ficha de anime: hero con banner y color de portada, datos, etiquetas (spoilers ocultos), relaciones,
  personajes con actor de voz por idioma, staff, recomendaciones, dónde verlo y cuenta atrás.
- Reparto y staff completos paginados; fichas de personaje y de actor/staff.
- Peticiones: 1 por ficha, 1 por búsqueda (con debounce de 250 ms) y 1 por página de personaje/staff.
- Verificado con capturas en Chromium headless (incluida la paleta, con teclado simulado). La
  transición portada → ficha (Motion `layoutId`) **no se ha podido ver en movimiento**: revisarla
  a mano en la app.

## Siguiente paso

Fase 2 (Cuenta y biblioteca): servidor de loopback OAuth en Rust y login con AniList.

## Pendiente de confirmar

- Dirección visual: base violeta tinta, Zen Kaku Gothic New como única familia, el color lo ponen
  las portadas (`coverImage.color`) y el kanji de la estación como elemento gráfico.

## Notas técnicas

- App de AniList registrada (Client ID `58352`, redirect `http://localhost:47615/callback`), en
  `src/anilist/config.ts`. El Client Secret no se usa ni se guarda.
- Tailwind 4 elimina las variables de `@theme` que no aparecen en clases: las que solo se usan
  desde `style` van en `@theme static`.
- Biome 2.6 también formatea Markdown; está excluido en `biome.json` porque estropeaba los backticks.
- La caché del catálogo se persiste en `localStorage` (solo claves `["catalog", …]`).

## Futuro (fuera del MVP)

- Sincronizar dos cuentas (AniList + MAL) a la vez.
- Autodetección de lo que se reproduce (títulos de ventana + parser tipo Anitomy).
- Discord Rich Presence y mini-player en la bandeja del sistema.
- "Wrapped" anual con las estadísticas del usuario.
