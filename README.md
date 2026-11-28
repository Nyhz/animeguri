# Animeguri

App de escritorio para seguir tu anime, con AniList como catálogo y como lista. Hecha con Tauri 2,
React y TypeScript.

- Biblioteca por estados, tablero, calendario de emisiones, fichas completas de anime, personajes y
  staff.
- Detecta lo que ves en Stremio o VLC, marca los episodios al terminarlos y lo muestra en Discord.
- Se actualiza sola desde las [versiones publicadas](https://github.com/Nyhz/animeguri/releases).

## Instalar

Descarga el instalador de la [última versión](https://github.com/Nyhz/animeguri/releases/latest):
`-setup.exe` para Windows o `.dmg` para macOS. No está firmada con certificados de pago, así que la
primera vez el sistema avisa (en las notas de cada versión se explica cómo continuar).

## Desarrollo

```sh
pnpm install
pnpm app          # app de escritorio en desarrollo
pnpm demo         # la interfaz en el navegador con una lista de prueba
pnpm check        # tipos, lint y tests
pnpm publicar     # publica una versión nueva (parche | minor | major | actual)
```

Más detalles en `CLAUDE.md`, `SPEC.md` y `PHASES.md`.
