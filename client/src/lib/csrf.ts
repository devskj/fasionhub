import type { InitialSSRData } from "@shared/types";

declare global {
  interface Window {
    __NORI_INITIAL_DATA__?: InitialSSRData;
  }
}

let cachedCsrfToken: string | null = null;

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map(c => c.trim())
    .find(c => c.startsWith(`${name}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(name.length + 1));
}

export function getCsrfTokenSync(): string {
  if (typeof window === "undefined") return "";
  const fromCookie = readCookie("nori_csrf");
  if (fromCookie) {
    cachedCsrfToken = fromCookie;
    return fromCookie;
  }
  if (window.__NORI_INITIAL_DATA__?.csrfToken) {
    cachedCsrfToken = window.__NORI_INITIAL_DATA__.csrfToken;
    return cachedCsrfToken;
  }
  return cachedCsrfToken ?? "";
}

export async function ensureClientCsrfToken(): Promise<string> {
  const sync = getCsrfTokenSync();
  if (sync) return sync;
  if (typeof window === "undefined") return "";
  try {
    const res = await fetch("/api/csrf", { credentials: "include" });
    if (res.ok) {
      const data = (await res.json()) as { csrfToken?: string };
      if (data.csrfToken) {
        cachedCsrfToken = data.csrfToken;
        return data.csrfToken;
      }
    }
  } catch {
    // Ignore transient network errors
  }
  return "";
}
