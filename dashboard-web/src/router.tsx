import { createHashHistory, createRouter as createTanStackRouter } from "@tanstack/react-router";
import { Route as rootRoute } from "./routes/__root";
import { Route as computeRoute } from "./routes/compute";
import { Route as indexRoute } from "./routes/index";
import { Route as networkRoute } from "./routes/network";
import { Route as servicesRoute } from "./routes/services";
import { Route as serviceDetailRoute } from "./routes/services.$serviceId";

const routeTree = rootRoute.addChildren([
  indexRoute,
  computeRoute,
  servicesRoute,
  serviceDetailRoute,
  networkRoute,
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
