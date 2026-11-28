# Backlog

## Dónde estamos

**Fase 2 (Cuenta y biblioteca) implementada el 2026-11-28** en la rama `fase-1-catalogo` (también
contiene las fases 0 y 1; sin fusionar a `main`). Pendiente de que el usuario la pruebe con su
cuenta de AniList.

- Login: servidor de loopback en Rust (`src-tauri/src/oauth.rs`, con tests) + implicit grant de
  AniList. Token en el llavero del sistema (`src-tauri/src/secrets.rs`, crate `keyring` 4).
- `AniListListProvider` (`src/providers/anilist`): biblioteca en 1 petición, guardar, borrar.
- Acciones de lista (`src/library/actions.ts`): optimistas, en orden por anime, con "Deshacer".
- UI: biblioteca por estado (cuadrícula/filas, filtro por título), tablero con arrastrar y soltar,
  acciones en la ficha, botón "+" y marca de estado en las tarjetas del catálogo, clic derecho,
  atajos (W/C/H/D/P, +/-, 1–9/0, Retroceso, N) y ⌘↵ en la búsqueda para añadir a Plan to Watch.
- `pnpm demo`: la UI en el navegador con una lista en memoria (latencia y 10 % de fallos simulados).
- Verificado en modo demo con Chromium headless: +1, nota, deshacer, menú contextual, paleta con
  estados y arrastre entre columnas. **No verificado**: login real, llavero y guardado en AniList.

## Siguiente paso

1. Que el usuario pruebe el login y algunas acciones con su cuenta real.
2. Fase 3 (Pulido de UX), cuando lo confirme.

## Pendiente de confirmar

- Dirección visual: base violeta tinta, Zen Kaku Gothic New como única familia, el color lo ponen
  las portadas (`coverImage.color`) y el kanji de la estación como elemento gráfico.

## Notas técnicas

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
