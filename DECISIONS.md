# Decisiones

| Fecha      | Decisión                                                                          | Motivo                                                                                                |
| ---------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 2026-11-28 | AniList es siempre el catálogo; la lista va detrás de una interfaz `ListProvider` | MAL no ofrece personajes/actores en su API oficial y así la experiencia es igual con cualquier cuenta |
| 2026-11-28 | Id canónico = id de AniList; MAL se traduce con `idMal`                           | Evita mantener una tabla de correspondencias propia                                                   |
| 2026-11-28 | Nota interna 0–100 (entero)                                                       | Cubre sin pérdida todos los formatos de AniList (`POINT_10_DECIMAL` incluido) y MAL (0–10)            |
| 2026-11-28 | Tauri 2 (última estable 2.x), no Tauri 3                                          | Tauri 3 está en alpha en crates.io                                                                    |
| 2026-11-28 | TypeScript 7 (compilador nativo)                                                  | Es la última estable; la app solo usa `tsc` como typecheck y Vite transpila                           |
| 2026-11-28 | AniList desde el webview con `fetch`                                              | AniList permite CORS y expone las cabeceras de rate limit; la UI funciona también en navegador        |
| 2026-11-28 | OAuth con servidor de loopback en Rust en vez de deep link                        | Los deep links en macOS solo funcionan con la app instalada, no en `tauri dev`                        |
| 2026-11-28 | Codegen con `documentMode: "string"`                                              | No hace falta el runtime de `graphql` en el bundle; se envía el string tal cual                       |
| 2026-11-28 | Proyecto de un solo paquete (no monorepo)                                         | Solo hay una app; se puede partir más adelante si hace falta                                          |
| 2026-11-28 | La app se llama Animeguri (`dev.nyhz.animeguri`) | Elegido por el usuario |
| 2026-11-28 | El Client Secret de AniList no se guarda en el repo ni en la app | El implicit grant solo necesita el Client ID; un secreto embebido en una app de escritorio no es secreto |
| 2026-11-28 | Sin precarga al pasar el ratón por los enlaces | Con 30 peticiones/min, precargar fichas al pasar por encima agotaría el cupo |
| 2026-11-28 | Actores de voz de todos los idiomas en la misma petición y filtro en cliente | Cambiar de idioma no cuesta peticiones; el idioma elegido se recuerda |
| 2026-11-28 | Papeles de un actor por popularidad y agrupados por personaje | Lo que se busca es "qué más ha hecho" y un personaje con 3 temporadas no debe salir 3 veces |
| 2026-11-28 | Descripciones de AniList con un parser propio, sin `innerHTML` | Mezclan HTML, markdown y spoilers `~!…!~`; así no hay riesgo de inyección y los spoilers se revelan al pulsar |
| 2026-11-28 | Manga y novelas solo aparecen como relación, sin ficha propia | La app es de anime; se muestran para que se vea la obra original |
| 2026-11-28 | `saveEntry` recibe el `MediaSummary` completo en vez de un `MediaRef` | Las entradas nuevas necesitan los datos del anime (el proveedor en memoria y MAL no los devuelven como AniList) |
| 2026-11-28 | Cambios de lista encadenados por anime; solo la respuesta del último se escribe en caché | Varios +1 seguidos no deben "rebotar" a valores intermedios cuando llegan las respuestas |
| 2026-11-28 | Si un guardado falla, se recarga la lista real en vez de revertir a mano | Con varios cambios en vuelo, revertir uno a mano puede dejar la caché incoherente |
| 2026-11-28 | La biblioteca también se persiste en la caché local (nunca el token) | Arranque instantáneo; el token va al llavero del sistema |
| 2026-11-28 | `keyring` 4 (feature `v1` por defecto) para el llavero | API simple multiplataforma; la alternativa (Stronghold) es mucho más pesada |
| 2026-11-28 | Sumar un episodio a un anime que no está en la lista lo añade a Watching | Es lo que significa empezar a verlo |
| 2026-11-28 | Atajos de estado con letras (W/C/H/D/P) y de nota con números | Los números ya eran la nota; ver SPEC §2.3 |
| 2026-11-28 | `@dnd-kit/core` para el tablero | Usa eventos de puntero, así que no choca con el drag & drop de ficheros de Tauri en Windows |
| 2026-11-28 | Modo demo con proveedor en memoria (`pnpm demo`) | Permite trabajar y verificar la UI de la lista sin cuenta ni gastar rate limit |
| 2026-11-28 | Orden de estados: Plan to Watch, Watching, On Hold, Completed, Dropped | Pedido por el usuario; es el orden por defecto en raíl, menús y tablero |
| 2026-11-28 | Rediseño "estantería de tinta" con sellos hanko y Dela Gothic One | El usuario pidió un diseño mucho más visual y nada genérico (SPEC §8) |
| 2026-11-28 | Auto-Completed y paso a Watching adelantados de la Fase 3 | Forman parte de las microinteracciones (estampado 完) que pidió el usuario |
| 2026-11-28 | Orden de columnas del tablero en `localStorage` | Es una preferencia de esta app, no de la cuenta de AniList |
| 2026-11-28 | El giro de las cartas solo se dispara desde el círculo del actor | Girar con el hover de toda la carta impedía abrir al personaje |
| 2026-11-28 | Historial con nombre basado en `__TSR_index` del router | Permite que "Volver" diga a dónde vuelve sin pasar estado en cada enlace |
| 2026-11-28 | "Volver" solo en las fichas y dentro de la cabecera, no en la barra superior | Petición del usuario: no lo quiere siempre ni compartiendo espacio con la búsqueda |
| 2026-11-28 | "Volver" de una ficha también lleva a la pantalla desde la que se entró (Temporada, listas…) | El usuario se quedaba sin salida al abrir un anime desde Temporada |
| 2026-11-28 | Lector de reproducción y Discord en crates propios (`playback`, `discord`) | Se pueden compilar para Windows desde macOS sin arrastrar Tauri |
| 2026-11-28 | SMTC (controles multimedia de Windows) como fuente principal para Stremio | Stremio 5 reproduce con mpv, que publica en SMTC; con Real-Debrid el servidor local no ve el fichero |
| 2026-11-28 | Cliente IPC de Discord propio en vez de un crate | El protocolo es pequeño; evita depender de crates poco mantenidos y controla la reconexión |
| 2026-11-28 | Una sola aplicación de Discord ("Animeguri") para todos, sin opción de cambiarla | El id es público y cada usuario la conecta a su propio Discord; repartir la app entre amigos sin pasar por el portal de desarrolladores |
| 2026-11-28 | Marcado automático al 85 % del episodio o al pasar al siguiente (desactivable) | Evita marcar episodios abandonados al principio; siempre con "Deshacer" |
| 2026-11-28 | Publicación y auto-actualización copiadas de Numo (workflow + `latest.json` firmado) | Probar versiones en Windows sin compilar allí; mismo sistema que ya usa el usuario |
| 2026-11-28 | En desarrollo, tokens en un fichero 0600 en vez del llavero | El "Permitir siempre" del llavero va ligado a la firma del binario, que cambia en cada recompilación |
| 2026-11-28 | Repositorio público en GitHub (Nyhz/animeguri) | El actualizador descarga `latest.json` sin autenticación, como Numo |
| 2026-11-28 | Iconos dentro de sellos hanko en vez de sellos kanji en lo funcional | El usuario no lee japonés; los kanji quedan junto a títulos y como decoración (SPEC §8) |
| 2026-11-28 | Raíl desplegable con el comportamiento de Numo (`src/app/menu.ts`) | Pedido por el usuario; se contrae solo con la ventana estrecha |
| 2026-11-28 | Discord muestra también lo que no está en la lista (título del reproductor) | El usuario no veía nada al poner un anime que no tenía en la lista |
| 2026-11-28 | Zonas con scroll con `overflow-y: scroll` (carril siempre reservado) | WebKit no respeta `scrollbar-gutter` con barras propias; así el contenido no salta |
| 2026-11-28 | Avisos (sonner) arriba a la derecha bajo la barra superior | Preferencia del usuario |
| 2026-11-28 | Sin atajos de lista (P/W/H/C/D, +/−, 1–9, N); quedan ⌘K, ⌘[/Alt+← y el botón atrás del ratón | Petición del usuario: añadían complejidad y la app no los necesita |
| 2026-11-28 | Las acciones de lista esperan a que la lista haya cargado | Sin la lista, un "+1" creaba la entrada de cero y pisaba el progreso real |
| 2026-11-28 | Cambios pendientes ligados a la cuenta que los hizo | No deben enviarse a otra cuenta que se conecte después |
| 2026-11-29 | Bienvenida, paseo y pistas hechos a mano, sin librería de tours | Las librerías se ven genéricas (SPEC §8) y hay que controlar el foco en WebKit y con el raíl plegable |
| 2026-11-29 | El paseo avanza al hacer la acción, pero siempre con "Siguiente" | Se aprende haciendo, sin que nadie se quede atascado |
| 2026-11-29 | Quien ya tiene sesión al actualizar no ve la bienvenida (sí las pistas) | Ya conoce la app; las pistas enseñan lo que no se ve |
| 2026-11-29 | Fase 6 (bienvenida) adelantada a la Fase 4 (MAL) | Pedido por el usuario; el paso "Tu lista" queda listo para añadir MAL |
| 2026-11-29 | Sin pista en el tablero | Su cabecera ya explica que se arrastra |
| 2026-11-29 | El foco del paseo y las pistas se miden en cada fotograma | El objetivo se mueve sin cambiar de tamaño (raíl, scroll) y `ResizeObserver` no lo ve |

| 2026-11-29 | La ventana se abre centrada al 60 % de la pantalla la primera vez y luego recuerda tamaño, posición y maximizado (`tauri-plugin-window-state`) | Con 1320×860 fijo salía pequeña y arriba a la izquierda en pantallas grandes |
| 2026-12-01 | Un episodio está visto con 10 min reproducidos y el 75 % alcanzado, y solo se decide al cerrar, al pasar al siguiente o al llegar el vídeo a su final (`src/playback/watch.ts`). Sustituye a la regla del 85 % | La app marcaba el episodio en pleno ending, antes de terminarlo. Regla pedida por el usuario |
| 2026-12-01 | Lo visto se acumula por episodio en disco (`animeguri:watch-log`), entre sentadas y reinicios | Terminar otro día un episodio dejado a medias, o apagarlo todo al acabar, no debe dejarlo sin marcar |
| 2026-12-01 | Si se llegó al 75 % pero la app apenas lo vio reproducirse, pregunta en vez de marcar | Retomar un episodio casi al final no demuestra haberlo visto, pero callar lo dejaría sin marcar |
| 2026-12-01 | Episodios cortos: basta la mitad de su duración. Sin posición: 15 min reproducidos. Cerrado = 20 s sin verse | Los cortos nunca llegarían a 10 min; recargar el vídeo lo hace desaparecer unos segundos |
| 2026-12-01 | Experimento: addon local de Stremio (`src-tauri/playback/src/addon.rs`, 127.0.0.1:47616, apagado por defecto) que solo apunta lo que Stremio le pide | Stremio publica el título incrustado en cada fichero ("Proyecto Apple", nombres de escena…): con los 4 informes reales la app no acertó ninguno. Al reproducir, Stremio pide subtítulos a los addons con el id exacto (`tt…:1:13`) |
| 2026-12-01 | El addon declara también `stream` (lista vacía) durante el experimento | Ver qué llega al abrir las fuentes, por si la petición de subtítulos no bastara |
| 2026-12-01 | Con Stremio, qué se ve lo dice su addon (id de IMDb + temporada + episodio) y cuánto se ha visto lo dicen los controles multimedia. El título queda de respaldo | El experimento funcionó en el equipo del usuario: la petición llega al empezar cada vídeo, también en el salto automático |
| 2026-12-01 | El id de Stremio se traduce a AniList por fechas de emisión (`src/playback/stremio/resolve.ts`): la entrada que se emitía ese día y la posición del episodio dentro de ella | Stremio agrupa temporadas distinto que AniList (Spy x Family T1 = 25 episodios, en AniList 12 + 13). Sin tablas de terceros; el usuario aceptó consultar el catálogo público de Stremio (Cinemeta) |
| 2026-12-01 | Solo cuenta como anime lo que IMDb clasifica como "Animation" | El One Piece de imagen real se resolvía como el anime |
| 2026-12-01 | Saltarse episodios pregunta en vez de marcar; un número mayor que el total de la entrada no marca nada; una película sin número es el episodio 1 | Salvaguardas tomadas de Taiga, aprobadas por el usuario |
| 2026-12-01 | El addon deja de declarar `stream` | Solo llegaba al abrir la lista de fuentes, no al reproducir |
| 2026-12-03 | Notas decimales con coma y sin ",0" (7 y 7,5) | Como las escribe el usuario |
| 2026-12-03 | Botón "Ver en Stremio": abre `stremio:///detail/…` con el siguiente episodio sin ver (la lista de fuentes, sin reproducir); si no hay episodio que traducir, la serie; si no se encuentra la serie, la búsqueda de Stremio. En la ficha ("Dónde verlo") y en el menú contextual. Completado o al día → la serie | Elegido por el usuario; ruta probada en su Windows |
| 2026-12-03 | Nota sobre 10 y sobre 100 con una "cinta washi" (`ScorePicker.tsx`): regla de cinta con rayas en cada medio punto y una pegatina con la nota que se arrastra o se lleva con un clic. Estrellas y caras siguen con un botón por valor. En la ficha, la fila de acciones se alinea abajo para hacer sitio a la pegatina | Elegida por el usuario entre varias propuestas (prototipo: https://claude.ai/artifact/JDj2Mh2Km2c9RaAcMhtNjQ). Con "Sobre 10" la cinta salta de entero en entero (AniList no guarda el ,5) |
| 2026-12-03 | "Ver en Stremio" busca el anime por título en el catálogo de Stremio (Cinemeta) y lo confirma por fechas (`src/playback/stremio/reverse.ts`, `find.ts`); el episodio es el N-ésimo emitido en las fechas de la entrada, la misma regla que la ida. A Cinemeta se le envía el título (antes solo ids de IMDb). Se busca al abrir la ficha o el menú contextual, una vez por anime (6 h en caché) | Sin tablas de terceros, como la ida. AniList casi nunca trae el id de IMDb |
