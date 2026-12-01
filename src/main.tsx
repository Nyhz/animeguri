import "./styles.css";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import { trackHistory } from "./app/history";
import { AppMotion } from "./app/motion";
import { CACHE_VERSION, PERSIST_MAX_AGE, persister, queryClient } from "./app/query-client";
import { router } from "./app/router";
import { startUpdateChecks } from "./app/updates";
import { startOfflineSync } from "./library/actions";
import { loadPendingQueue } from "./library/offline-queue";
import { restoreSession } from "./library/session";
import { startPlaybackDetection } from "./playback/detector";
import { startDiscordPresence } from "./playback/discord";
import { startStremioAddon } from "./playback/stremio-addon";
import { TooltipProvider } from "./ui/Tooltip";

// La cola de cambios pendientes tiene que estar cargada antes de que llegue la lista.
void loadPendingQueue().then(restoreSession);
trackHistory(router);
startOfflineSync();
startPlaybackDetection();
startDiscordPresence();
startStremioAddon();
startUpdateChecks();

const root = document.getElementById("root");
if (!root) throw new Error("Falta #root en index.html");

createRoot(root).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: PERSIST_MAX_AGE,
        // Cambiarlo invalida la caché guardada cuando cambia la forma de los datos.
        buster: CACHE_VERSION,
        dehydrateOptions: {
          // Catálogo y lista del usuario, para arrancar al instante; nunca el token (va al llavero).
          shouldDehydrateQuery: (q) =>
            (q.queryKey[0] === "catalog" || q.queryKey[0] === "library") &&
            q.state.status === "success",
        },
      }}
    >
      <AppMotion>
        <TooltipProvider delayDuration={350} skipDelayDuration={200}>
          <RouterProvider router={router} />
        </TooltipProvider>
        <Toaster
          theme="dark"
          position="top-right"
          // Debajo de la barra superior (búsqueda y avisos), no encima.
          offset={{ top: 76, right: 24 }}
          style={
            {
              "--normal-bg": "var(--color-ink-raised)",
              "--normal-border": "var(--color-ink-line)",
              "--normal-text": "var(--color-paper)",
            } as React.CSSProperties
          }
        />
      </AppMotion>
    </PersistQueryClientProvider>
  </StrictMode>,
);
