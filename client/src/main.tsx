import { trpc } from "@/lib/trpc";
import { getCsrfTokenSync } from "@/lib/csrf";
import { COOKIE_NAME } from "@shared/const";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { createRoot, hydrateRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      headers() {
        const headers: Record<string, string> = {};

        const csrfToken = getCsrfTokenSync();
        if (csrfToken) {
          headers["X-CSRF-Token"] = csrfToken;
        }

        // Preview auto-login fallback when third-party cookies are blocked in an iframe
        try {
          const raw = sessionStorage.getItem("manus-cookie");
          if (raw) {
            const prefix = `${COOKIE_NAME}=`;
            const pair = raw
              .split(";")
              .find(s => s.trim().startsWith(prefix));
            const token = pair?.trim().slice(prefix.length);
            if (token) {
              headers.Authorization = `Bearer ${token}`;
            }
          }
        } catch {
          // sessionStorage unavailable
        }

        return headers;
      },
      fetch(input, init) {
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
        });
      },
    }),
  ],
});

const initialData =
  typeof window !== "undefined" ? window.__NORI_INITIAL_DATA__ ?? null : null;

const rootElement = document.getElementById("root")!;
const tree = (
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App initialData={initialData} />
    </QueryClientProvider>
  </trpc.Provider>
);

// Use hydrateRoot when the server rendered public SSR HTML into #root;
// fall back to createRoot for CSR-only routes (/cart, /admin/*).
if (rootElement.hasChildNodes() && rootElement.innerHTML.trim().length > 0) {
  hydrateRoot(rootElement, tree);
} else {
  createRoot(rootElement).render(tree);
}
