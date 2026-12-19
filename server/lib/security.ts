import crypto from "node:crypto";
import { parse as parseCookieHeader } from "cookie";
import { eq } from "drizzle-orm";
import type { Request, Response } from "express";
import { rateLimitBuckets } from "../../drizzle/schema";
import { getDb } from "../db";
import { ENV } from "../_core/env";

export const CART_COOKIE_NAME = "nori_cart";
export const CSRF_COOKIE_NAME = "nori_csrf";
export const DEMO_ADMIN_COOKIE_NAME = "nori_demo_sid";

const FALLBACK_DEV_SECRET = "nori-dev-ephemeral-signing-key-2026";

function getSigningSecret(): string {
  return ENV.cookieSecret || process.env.MANUS_JWT_SECRET || FALLBACK_DEV_SECRET;
}

/**
 * Determines whether the public visitor request arrived over HTTPS.
 * Respects X-Forwarded-Proto and published X-Original-Host without blindly relying on req.secure.
 */
export function isPublicHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers["x-forwarded-proto"];
  if (typeof forwardedProto === "string") {
    const first = forwardedProto.split(",")[0]?.trim().toLowerCase();
    if (first === "https") return true;
    if (first === "http") return false;
  }
  const originalHost = req.headers["x-original-host"];
  if (typeof originalHost === "string" && originalHost.trim().length > 0) {
    return true;
  }
  const forwardedHost = req.headers["x-forwarded-host"];
  if (
    typeof forwardedHost === "string" &&
    forwardedHost.includes("manus") &&
    !forwardedHost.includes("localhost")
  ) {
    return true;
  }
  return Boolean(req.secure);
}

/**
 * Formats a Set-Cookie header explicitly supporting CHIPS `Partitioned` on HTTPS cross-site Preview,
 * while keeping plain-HTTP localhost development functional.
 */
export function appendCrossSiteCookie(
  res: Response,
  req: Request,
  name: string,
  value: string,
  options: {
    httpOnly: boolean;
    maxAgeSeconds: number;
  }
): void {
  const https = isPublicHttpsRequest(req);
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`,
  ];
  if (options.httpOnly) {
    parts.push("HttpOnly");
  }
  if (https) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.append("Set-Cookie", parts.join("; "));
}

export function getCookieValue(req: Request, name: string): string | null {
  const rawHeader = req.headers.cookie;
  if (!rawHeader) return null;
  const parsed = parseCookieHeader(rawHeader);
  const value = parsed[name];
  return typeof value === "string" && value.length > 0 ? value : null;
}

/**
 * Sign a JSON payload with HMAC-SHA256 for tamper-proof HttpOnly cookies.
 */
export function signPayload<T>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedPayload<T>(token: string | null): T | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

/**
 * Ensures every visitor has a CSRF token cookie and returns the token value for SSR/header injection.
 */
export function ensureCsrfToken(req: Request, res: Response): string {
  const existing = getCookieValue(req, CSRF_COOKIE_NAME);
  if (existing && /^[a-f0-9]{32,64}$/.test(existing)) {
    return existing;
  }
  const token = crypto.randomBytes(24).toString("hex");
  appendCrossSiteCookie(res, req, CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    maxAgeSeconds: 60 * 60 * 24 * 7,
  });
  return token;
}

function extractRequestAllowedHosts(req: Request): Set<string> {
  const hosts = new Set<string>();
  const addHost = (val: string | string[] | undefined) => {
    if (!val) return;
    const raw = Array.isArray(val) ? val[0] : val;
    const first = raw.split(",")[0]?.trim().toLowerCase();
    if (!first) return;
    hosts.add(first);
    hosts.add(first.replace(/:(80|443)$/, ""));
  };
  addHost(req.headers["x-original-host"]);
  addHost(req.headers["x-forwarded-host"]);
  addHost(req.headers.host);
  return hosts;
}

/**
 * Validates Origin/Referer against the request host AND enforces double-submit CSRF token
 * on cookie-authenticated mutations.
 */
export function validateOriginAndCsrf(
  req: Request
): { ok: true } | { ok: false; reason: string } {
  const allowedHosts = extractRequestAllowedHosts(req);

  const originHeader = req.headers.origin;
  if (typeof originHeader === "string" && originHeader.length > 0) {
    try {
      const originUrl = new URL(originHeader);
      const originHost = originUrl.host.toLowerCase();
      const originHostNoPort = originHost.replace(/:(80|443)$/, "");
      if (!allowedHosts.has(originHost) && !allowedHosts.has(originHostNoPort)) {
        return { ok: false, reason: "Untrusted request Origin" };
      }
    } catch {
      return { ok: false, reason: "Malformed Origin header" };
    }
  } else if (typeof req.headers.referer === "string" && req.headers.referer.length > 0) {
    try {
      const refUrl = new URL(req.headers.referer);
      const refHost = refUrl.host.toLowerCase();
      const refHostNoPort = refHost.replace(/:(80|443)$/, "");
      if (!allowedHosts.has(refHost) && !allowedHosts.has(refHostNoPort)) {
        return { ok: false, reason: "Untrusted request Referer" };
      }
    } catch {
      return { ok: false, reason: "Malformed Referer header" };
    }
  }

  const headerToken = req.headers["x-csrf-token"];
  const csrfFromHeader =
    typeof headerToken === "string" ? headerToken.trim() : "";
  const csrfFromCookie = getCookieValue(req, CSRF_COOKIE_NAME) ?? "";

  if (!csrfFromHeader || !csrfFromCookie) {
    return { ok: false, reason: "Missing CSRF token" };
  }

  const a = Buffer.from(csrfFromHeader, "utf8");
  const b = Buffer.from(csrfFromCookie, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: "Invalid CSRF token" };
  }

  return { ok: true };
}

export function getClientIpHash(req: Request): string {
  const xff = req.headers["x-forwarded-for"];
  const rawIp =
    typeof xff === "string"
      ? xff.split(",")[0]?.trim() || "unknown"
      : req.socket?.remoteAddress || "unknown";
  return crypto
    .createHash("sha256")
    .update(`${rawIp}:${getSigningSecret()}`)
    .digest("hex")
    .slice(0, 24);
}

/**
 * Durable MySQL rate limiter backed by `rate_limit_buckets`.
 * Gracefully degrades to in-memory map if DB is temporarily unavailable.
 */
const fallbackMemoryBuckets = new Map<string, { count: number; resetAt: number }>();

export async function consumeRateLimit(
  scope: string,
  identifier: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const bucketKey = `${scope}:${identifier}`.slice(0, 190);
  const now = Date.now();
  const nextReset = new Date(now + windowMs);

  const db = await getDb();
  if (!db) {
    const cur = fallbackMemoryBuckets.get(bucketKey);
    if (!cur || cur.resetAt <= now) {
      fallbackMemoryBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: maxRequests - 1, resetAt: nextReset };
    }
    if (cur.count >= maxRequests) {
      return { allowed: false, remaining: 0, resetAt: new Date(cur.resetAt) };
    }
    cur.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - cur.count),
      resetAt: new Date(cur.resetAt),
    };
  }

  const rows = await db
    .select()
    .from(rateLimitBuckets)
    .where(eq(rateLimitBuckets.bucketKey, bucketKey))
    .limit(1);

  if (rows.length === 0 || rows[0].resetAt.getTime() <= now) {
    await db
      .insert(rateLimitBuckets)
      .values({ bucketKey, count: 1, resetAt: nextReset })
      .onDuplicateKeyUpdate({ set: { count: 1, resetAt: nextReset } });
    return { allowed: true, remaining: maxRequests - 1, resetAt: nextReset };
  }

  const current = rows[0];
  if (current.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: current.resetAt };
  }

  const updatedCount = current.count + 1;
  await db
    .update(rateLimitBuckets)
    .set({ count: updatedCount })
    .where(eq(rateLimitBuckets.bucketKey, bucketKey));

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - updatedCount),
    resetAt: current.resetAt,
  };
}
