# Icono de Animeguri

El sello 巡 (de *meguri*, "recorrer") en rosa sakura sobre el violeta tinta de la app.

- `icon.html` es la fuente: se renderiza a 1024×1024 con fondo transparente y la fuente
  Dela Gothic One de `node_modules`. Respeta la cuadrícula de iconos de macOS (cuerpo de 824 px).
- `icon.png` es el resultado. Para regenerar los iconos de la app:

```sh
pnpm tauri icon design/icon/icon.png
```
