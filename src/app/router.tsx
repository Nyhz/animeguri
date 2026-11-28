import { createRootRoute, createRoute, createRouter, notFound } from "@tanstack/react-router";
import { CalendarPage } from "@/features/calendar/CalendarPage";
import { HomePage } from "@/features/home/HomePage";
import { BoardPage } from "@/features/library/BoardPage";
import { StatusPage } from "@/features/library/StatusPage";
import { MediaPage } from "@/features/media/MediaPage";
import { MediaCharactersPage, MediaStaffPage } from "@/features/media/MediaPeoplePage";
import { CharacterPage } from "@/features/people/CharacterPage";
import { StaffPage } from "@/features/people/StaffPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { ErrorState } from "@/ui/states";
import { MAIN_SCROLL_ID } from "./constants";
import { Layout } from "./Layout";

/** Parámetro `$id` numérico; cualquier otra cosa es un 404. */
const idParam = {
  parse: ({ id }: { id: string }) => {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0) throw notFound();
    return { id: n };
  },
  stringify: ({ id }: { id: number }) => ({ id: String(id) }),
};

const rootRoute = createRootRoute({
  component: Layout,
  notFoundComponent: () => <p className="px-10 pt-16 text-paper-muted">Esta página no existe.</p>,
  errorComponent: ({ error, reset }) => (
    <div className="px-10 pt-16">
      <ErrorState
        title="Algo ha fallado al mostrar esta pantalla."
        error={error instanceof Error ? error : new Error(String(error))}
        onRetry={reset}
      />
    </div>
  ),
});

const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage });

const statusRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/list/$status",
  component: StatusPage,
});

const calendarRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/calendar",
  component: CalendarPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});

const boardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/board",
  component: BoardPage,
});

const mediaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/anime/$id",
  params: idParam,
  component: function MediaRoute() {
    const { id } = mediaRoute.useParams();
    // `key` para que al saltar de un anime a otro (secuela, recomendación) el estado se reinicie.
    return <MediaPage key={id} id={id} />;
  },
});

const mediaCharactersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/anime/$id/characters",
  params: idParam,
  component: function MediaCharactersRoute() {
    const { id } = mediaCharactersRoute.useParams();
    return <MediaCharactersPage key={id} id={id} />;
  },
});

const mediaStaffRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/anime/$id/staff",
  params: idParam,
  component: function MediaStaffRoute() {
    const { id } = mediaStaffRoute.useParams();
    return <MediaStaffPage key={id} id={id} />;
  },
});

const characterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/character/$id",
  params: idParam,
  component: function CharacterRoute() {
    const { id } = characterRoute.useParams();
    return <CharacterPage key={id} id={id} />;
  },
});

const staffRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/staff/$id",
  params: idParam,
  component: function StaffRoute() {
    const { id } = staffRoute.useParams();
    return <StaffPage key={id} id={id} />;
  },
});

const routeTree = rootRoute.addChildren([
  homeRoute,
  statusRoute,
  boardRoute,
  calendarRoute,
  settingsRoute,
  mediaRoute,
  mediaCharactersRoute,
  mediaStaffRoute,
  characterRoute,
  staffRoute,
]);

export const router = createRouter({
  routeTree,
  // Sin precarga: las páginas no tienen loaders y no queremos gastar rate limit al pasar el ratón.
  defaultPreload: false,
  scrollRestoration: true,
  scrollToTopSelectors: [`#${MAIN_SCROLL_ID}`],
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
