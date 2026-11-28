import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { HomePage } from "@/features/home/HomePage";
import { StatusPage } from "@/features/library/StatusPage";
import { Layout } from "./Layout";

const rootRoute = createRootRoute({ component: Layout });

const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage });

const statusRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/list/$status",
  component: StatusPage,
});

const routeTree = rootRoute.addChildren([homeRoute, statusRoute]);

export const router = createRouter({ routeTree, defaultPreload: "intent" });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
