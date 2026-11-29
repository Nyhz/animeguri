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
3. **Búsqueda siempre a mano.** Paleta `⌘K` / `Ctrl+K` (o `/`) para buscar desde cualquier
   sitio; `⌘↵` / `Ctrl+↵` añade el resultado a Plan to Watch sin salir de la búsqueda. Sin más
   atajos de lista (ver `DECISIONS.md`): todo se hace con un clic visible.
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
  tooltips propios en forma de bocadillo.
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

## 9. Primer arranque: bienvenida, paseo y pistas

Tres piezas, de más a menos intrusiva. Nada de librerías de tours (react-joyride, driver.js…):
todo hecho a mano con el lenguaje de §8.

- **Bienvenida** (solo al primer arranque, a pantalla completa sobre la app, 4 pasos). Todos con
  la misma composición, «el muro se vuelve tuyo»: un muro de portadas ladeado de fondo (la
  temporada; en «Tu lista», en cuanto hay lista, la tuya), el texto en una columna a la izquierda
  con títulos de cartel (calco rojo de sello) y un collage de pegatinas a la derecha. El collage
  escala con el ancho y el alto de la ventana y desaparece por debajo de 1024 px para no pisar
  nunca el texto. Al terminar se entra en Temporada.
  1. **Portada:** se estampa el sello 巡, el nombre y una frase. "Empezar".
  2. **Tu lista:** conectar con AniList. Al pulsar se abre el navegador y el paso espera con un
     estado animado y "Cancelar". Si sale bien, aparece el avatar y el nombre, "Hemos traído N
     animes de tu lista" y las portadas caen en una estantería. Si falla, se explica y se puede
     reintentar. "Ahora no" sigue sin cuenta y explica que el catálogo funciona igual y que la
     lista necesita cuenta. Al conectar: tu avatar, el número de animes registrados (cuenta
     hacia arriba), una barra por listas y tus tres portadas más recientes. Si la cuenta no tiene
     ningún anime: «Tu estantería empieza hoy / Aún no tienes animes registrados» y cómo empezar. Con la Fase 4 este paso pasa a ser "¿Dónde llevas tu lista?" con
     AniList y MyAnimeList; hasta entonces solo se muestra AniList, sin "próximamente".
  3. **Automatiza tu progreso:** qué detecta la app al reproducir (solo las fuentes que existen en esta
     plataforma) y los interruptores de marcado automático y de Discord, los mismos de Ajustes.
  4. **Listo:** se estampa 完 y se entra en Inicio. Ofrece "Enséñame lo básico" (paseo) o
     "Ya me apaño".
- **Paseo** (3 paradas sobre la app real). Un foco recortado sobre el elemento y un bocadillo
  como los tooltips, con "1/3". Cada parada **avanza al hacer la acción** y también tiene
  "Siguiente": nunca obliga a hacerla.
  1. **Búsqueda:** "Pulsa ⌘K / Ctrl+K" o clic en la píldora. Con sesión, una segunda parte:
     "⌘↵ / Ctrl+↵ lo añade a Plan to Watch".
  2. **Raíl:** las cinco listas con su contador; avanza al abrir una.
  3. **Ajustes:** dónde se cambia todo y se repite esta guía.
- **Pistas en contexto:** un bocadillo la primera vez que se llega a algo que no se ve a simple
  vista. Sale una vez y desaparece con "Entendido" o al hacer la acción.
  - Ficha: un clic en un fotograma de la tira marca hasta ese episodio.
  - Tarjetas: clic derecho para el menú.
  - "Viendo ahora": la primera vez que se detecta algo.
  - El tablero no lleva pista: su cabecera ya explica que se arrastra.
  - Nunca más de una a la vez, ni encima de la paleta, de la bienvenida o del paseo.
- **Reglas:**
  - "Saltar" siempre visible y `Esc` en la bienvenida y en el paseo. Saltar la bienvenida no
    lanza el paseo.
  - Se respeta el ajuste de animaciones (§2.6). Iconos funcionales y kanji solo decorativos (§8).
  - La bienvenida atrapa el foco del teclado y anuncia cada paso (`aria-live`).
  - El foco del paseo se ancla con `data-tour="…"` (y las pistas con `data-hint="…"`) y se
    vuelve a medir en cada fotograma: el objetivo se mueve al plegar el raíl (se contrae solo por
    debajo de 1240 px), al hacer scroll o al cambiar la ventana.
  - Sin peticiones extra (§4): las portadas de la estantería salen de la biblioteca recién
    cargada y el fondo, de consultas que ya hace Inicio.
- **Estado** (`animeguri:onboarding`, en este equipo como los ajustes): versión, estado de la
  bienvenida y del paseo (`pending | done | skipped`) y las pistas ya vistas.
  - Si al actualizar ya hay sesión, la bienvenida y el paseo cuentan como hechos; las pistas sí
    salen.
  - Subir la versión permite enseñar solo los pasos nuevos de una versión futura.
- **Ajustes → "Primeros pasos":** "Ver la bienvenida otra vez", "Repetir el paseo" y "Volver a
  mostrar las pistas". Con sesión, el paso "Tu lista" muestra "Conectado como …" y sigue.
