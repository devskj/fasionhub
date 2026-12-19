import React from "react";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { InitialSSRData } from "@shared/types";
import { trpc } from "./lib/trpc";
import App from "./App";

/**
 * Request-time SSR entry for all public storefront routes.
 * Strictly free of browser-only globals (window, document, localStorage).
 */
export function render(url: string, initialData: InitialSSRData): string {
  const cleanPath =
    new URL(url, "http://ssr.internal").pathname.replace(/\/+$/, "") || "/";

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: Infinity,
      },
    },
  });

  const trpcClient = trpc.createClient({
    links: [
      httpBatchLink({
        url: "/api/trpc",
        transformer: superjson,
      }),
    ],
  });

  return renderToString(
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <App initialData={initialData} ssrPath={cleanPath} />
      </QueryClientProvider>
    </trpc.Provider>
  );
}
