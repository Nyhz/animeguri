/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `1` con `pnpm demo`: lista en memoria, sin cuenta (ver `src/library/demo.ts`). */
  readonly VITE_DEMO?: string;
  /** `0` desactiva los fallos aleatorios del modo demo (para pruebas automáticas). */
  readonly VITE_DEMO_FAILURES?: string;
}

/** Versión de la app (de package.json), inyectada por Vite. */
declare const __APP_VERSION__: string;
