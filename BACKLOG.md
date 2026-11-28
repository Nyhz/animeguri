# Backlog

## Dónde estamos

**Fase 0 (Cimientos) terminada el 2026-11-28**, pendiente de confirmación para empezar la fase 1.

- `pnpm check` pasa (typecheck, Biome y 29 tests).
- `pnpm app` abre la ventana. La pantalla de temporada carga datos reales de AniList y las páginas
  de cada lista muestran un estado vacío hasta que haya login (fase 2).

## Siguiente paso

Fase 1 (Catálogo): empezar por la paleta `⌘K` y la ficha de anime.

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
