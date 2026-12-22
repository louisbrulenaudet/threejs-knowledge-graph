import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { lazy, Suspense, type ReactNode } from "react";
import { NotFoundFallback } from "#/components/feedback/NotFoundFallback";

export interface RouterContext {
  queryClient: QueryClient;
}

const LazyAppDevtools = import.meta.env.DEV
  ? lazy(() => import("#/components/devtools/AppDevtools"))
  : null;

function RootLayout(): ReactNode {
  return (
    <>
      <main>
        <Outlet />
      </main>
      {LazyAppDevtools ? (
        <Suspense fallback={null}>
          <LazyAppDevtools />
        </Suspense>
      ) : null}
    </>
  );
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFoundFallback,
});
