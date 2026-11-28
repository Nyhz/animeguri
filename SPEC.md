# Animeguri — SPEC

App de escritorio (Tauri 2) para llevar el seguimiento de anime, inspirada en Taiga pero mucho más
visual y animada. El objetivo principal es un **UX excepcional**: añadir, mover entre listas, puntuar
y anotar tiene que ser instantáneo y requerir el mínimo de clics.

## 1. Alcance del MVP

- Buscar anime en el catálogo de AniList.
- Ficha completa: sinopsis, datos, géneros, estudios, emisión, **precuelas/secuelas y otras
  relaciones**, **personajes con sus actores de voz**, **staff**, recomendaciones.
- Login con una cuenta de AniList y sincronización de su lista.
- Biblioteca con los 5 estados: **Plan to Watch, Watching, On Hold, Dropped, Completed**.
- Añadir a una lista, mover entre listas, +1/-1 episodio, puntuar y escribir notas.

Fuera del MVP (ver `BACKLOG.md` → Futuro): MyAnimeList como proveedor de listas, sincronizar dos
cuentas a la vez, autodetección de lo que se reproduce, Discord Rich Presence, "Wrapped" anual.

## 2. Principios de UX

1. **Nada espera a la red.** Toda acción sobre la lista se aplica en local al momento (optimistic
   update) y se envía en segundo plano. Si falla, se revierte con un aviso claro.
2. **Todo se puede deshacer.** Cada cambio de la lista muestra un toast con "Deshacer".
3. **Teclado primero, ratón también.** Paleta `⌘K` / `Ctrl+K` (o `/`) para buscar desde cualquier
   sitio; `⌘↵` / `Ctrl+↵` añade el resultado a Plan to Watch sin salir de la búsqueda. Atajos sobre la tarjeta enfocada o la ficha abierta:
   - `P` Plan to Watch · `W` Watching · `H` On Hold · `C` Completed · `D` Dropped
   - `+` / `-` episodio · `1`–`9` nota sobre 10 (`0` = 10, `Retroceso` la borra) · `N` notas
4. **Mover entre listas sin abrir menús:** arrastrar y soltar (vista kanban), menú contextual con
   clic derecho, selector de estado en la propia tarjeta.
5. **Flujos que se adelantan:** al llegar al último episodio se pasa a Completed y se pide nota;
   al completar una temporada se ofrece añadir la secuela a Plan to Watch con un clic.
6. **Visual y animado, pero nunca bloqueante.** El diseño es lo principal de la app: nada de
   componentes genéricos. Las animaciones acompañan, nunca retrasan una acción, y se respeta
   `prefers-reduced-motion`. Ver §8.

## 3. Arquitectura

```
UI (React) ──► features/* ──► catalog/ (AniList, siempre)
                         └──► library/ ──► ListProvider (AniList | MAL en el futuro)
```

- **Catálogo y lista son cosas distintas.** El catálogo (búsqueda, fichas, relaciones, personajes,
  staff) es **siempre AniList**, sea cual sea la cuenta del usuario. La lista del usuario vive en un
  `ListProvider` intercambiable.
- **Identidad de un anime:** la app usa el id de AniList como id canónico (`MediaId`). Las fichas de
  AniList traen `idMal`, que es lo que usará el proveedor de MAL para traducir ids.
- **Modelo de dominio propio** (`src/domain`), independiente de AniList y de MAL:
  - `ListStatus`: `planning | watching | on_hold | dropped | completed`. Re-ver es un flag
    `rewatching` sobre `watching` (AniList lo tiene como estado `REPEATING`, MAL como
    `is_rewatching`).
  - `Score`: entero 0–100 (0 = sin nota). Cada proveedor convierte a su formato:
    AniList según el `scoreFormat` del usuario (100, 10 con decimal, 10, 5, 3), MAL a 0–10.
  - `LibraryEntry`: `mediaId, status, progress, score, notes, startedAt, completedAt, rewatches,
    updatedAt`.
- **`ListProvider`** (interfaz en `src/providers/types.ts`): `getViewer` (incluye la escala de nota
  del usuario), `getLibrary`, `saveEntry(media, patch)`, `deleteEntry(media)`. Recibe un `MediaRef`
  (`id` + `idMal`) para que MAL pueda traducir ids. La UI nunca habla con AniList/MAL directamente
  para la lista.

## 4. AniList

- GraphQL en `https://graphql.anilist.co`. Schema versionado en `src/graphql/anilist.schema.graphql`
  y tipos generados con `graphql-codegen` (`pnpm codegen`).
- **Rate limit: 30 peticiones/min** (degradado; el oficial es 90). Verificado el 2026-11-28 con la
  cabecera `X-RateLimit-Limit: 30`. Diseño:
  - Caché persistente de TanStack Query (las fichas cambian poco: `staleTime` largo).
  - La biblioteca se carga con **una sola** `MediaListCollection`.
  - El cliente lee `X-RateLimit-Remaining` / `Retry-After` y reintenta con espera ante un 429.
  - Búsqueda con debounce y resultados cacheados por término.
- CORS permitido: las peticiones a AniList se hacen desde el webview con `fetch`. Así la UI también
  funciona en un navegador con `pnpm dev`.
- **Auth:** implicit grant. El token dura 1 año. Ver §6.

## 5. MyAnimeList (futuro, pero condiciona el diseño)

- API v2 oficial: lista con los mismos 5 estados, nota 0–10, `comments` para notas,
  `num_times_rewatched`, `is_rewatching`.
- OAuth2 con PKCE (`code_challenge_method=plain`), token de acceso que caduca y refresh token.
- **No permite CORS** → sus peticiones irán por Rust (`tauri-plugin-http`).
- Animes sin `idMal` en AniList (pocos) no se pueden guardar en una lista de MAL: la UI lo indica.

## 6. Autenticación

- Servidor de loopback en Rust en un puerto fijo (`http://localhost:47615/callback`) que recoge el
  redirect del OAuth. Funciona igual en `tauri dev` y en la app empaquetada (los deep links en macOS
  solo funcionan con la app instalada). Para el implicit grant de AniList, la página servida lee el
  `#fragment` con JS y lo reenvía al servidor.
- El token se guarda en el keychain del sistema, nunca en texto plano ni en `localStorage`.
- App registrada en https://anilist.co/settings/developer (Client ID en `src/anilist/config.ts`). El Client Secret no se usa ni se guarda.

## 7. Stack

Tauri 2 · React 19 · Vite 8 · TypeScript 7 (estricto) · Tailwind 4 · TanStack Query 5 ·
TanStack Router · Motion · cmdk · sonner · graphql-codegen · Biome · Vitest. pnpm como gestor.
Siempre la última versión estable de cada librería.

## 8. Dirección visual: "estantería de tinta"

Lenguaje del manga y de las colecciones físicas de anime.

- **Paleta:** base violeta tinta (`ink` #13101f, `ink-deep` #0d0b16), texto `paper` #f2eef9, marca
  `sakura` #ff9ec4, rojo de sello `hanko` #ff4d5e. Cada estado tiene su color fijo. Dentro de un
  anime, el acento es su `coverImage.color` aclarado hasta ser legible (`readableAccent`).
- **Tipografía:** Dela Gothic One (cartel de anime) para títulos, sellos y números grandes;
  Zen Kaku Gothic New para el resto.
- **Sellos hanko:** en lo funcional cada estado es un **icono dentro de un sello** (la forma del
  logo 巡) con su color: marcador Plan to Watch, play Watching, pausa On Hold, check Completed,
  X Dropped. Se estampan al cambiar de estado.
- **Kanji solo como identidad:** el usuario no lee japonés. Los kanji (予 視 休 完 断, temporada,
  暦, 設…) solo aparecen donde su significado ya está reforzado: junto al título de una página,
  como marca de agua de fondo, en el logo y en el estampado 完 al completar. Nunca como único
  indicador de algo.
- **Navegación:** raíl lateral desplegable (como el de Numo): contraído solo sellos (contador en
  una pestañita), desplegado con nombre y contador en una fila; se recuerda la preferencia y se
  contrae solo por debajo de 1240 px. Búsqueda como píldora flotante arriba.
- **Texturas:** trama de puntos (screentone) en cabeceras y celebraciones.
- **Microinteracciones:** portadas con inclinación 3D y brillo, contador de episodios tipo
  cuentakilómetros con "+1" que sube, tira de episodios por fotogramas, estampado 完 al completar,
  tooltips propios en forma de bocadillo con el atajo dentro.
- **Tablero:** orden por defecto Plan to Watch, Watching, On Hold, Completed, Dropped; las columnas
  se reordenan arrastrando su cabecera y el orden se recuerda.
- **Ficha de anime** ("sacar el tomo de la estantería"):
  - Cabecera inmersiva con el banner teñido y la portada como **estuche Blu-ray en 3D** con lomo y
    título nativo vertical.
  - **Tira de episodios** como rollo de película: un fotograma por episodio (visto, emitido sin
    ver, por emitir); un clic marca hasta ese episodio.
  - **De qué va**: sinopsis legible, etiquetas y equipo clave (cargos en español). Al lado, una
    **ficha fija** con la nota media y su reparto de votos, qué hace la gente con el anime
    (terminan/abandonan, o ven/pendiente si está en emisión) y los datos técnicos en filas.
  - **Orden para verlo**: precuela → este anime → secuela; el resto como "Del mismo universo".
  - **Personajes en cartas**: la carta lleva al personaje; el actor está en el círculo de la
    esquina (y en "Voz: …") y la carta solo gira al pasar por ese círculo; **recomendaciones** en una fila de
    portadas con cuánta gente las recomienda.
  - Barra compacta fija al hacer scroll con el título y el +1.
- **Volver:** al entrar en detalle desde un anime (personaje, actor, secuela…), un botón
  "← anime de origen" con su nombre en la esquina superior izquierda de la cabecera. Siempre
  vuelve a ese anime (Anime → Personaje → Actor vuelve al anime), no un paso atrás. `⌘[` / `Alt+←`
  y el botón "atrás" del ratón funcionan siempre. La búsqueda va centrada en la barra superior.
- **Lección aprendida:** la legibilidad manda sobre la metáfora. Nada de textos cortados ni de
  módulos grandes con poca información.
