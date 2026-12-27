import {
  createHashHistory,
  createRouter as createTanStackRouter,
} from "@tanstack/react-router";
import { Route as rootRoute } from "./routes/__root";
import { Route as computeRoute } from "./routes/_panel/compute";
import { Route as indexRoute } from "./routes/_panel/index";
import { Route as networkRoute } from "./routes/_panel/network";
import { Route as panelRoute } from "./routes/_panel/route";
import { Route as servicesRoute } from "./routes/_panel/services";
import { Route as serviceDetailRoute } from "./routes/_panel/services.$serviceId";
import { Route as loginRoute } from "./routes/_public/login";
import { Route as publicRoute } from "./routes/_public/route";

const routeTree = rootRoute.addChildren([
  publicRoute.addChildren([loginRoute]),
  panelRoute.addChildren([
    indexRoute,
    computeRoute,
    servicesRoute,
    serviceDetailRoute,
    networkRoute,
  ]),
]);

export function getRouter() {
  return createTanStackRouter({
    routeTree,
    history: createHashHistory(),
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
