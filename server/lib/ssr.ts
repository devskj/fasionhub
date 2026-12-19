import type { Request, Response } from "express";
import { STATIC_PUBLIC_ROUTES } from "../../shared/routes";
import type { InitialSSRData } from "../../shared/types";
import {
  getEffectiveLookbooks,
  getEffectiveMerchandising,
  getEffectiveStudios,
} from "./cmsStore";
import { ensureCsrfToken } from "./security";
import {
  buildRouteSeoMetadata,
  escapeJsonForScript,
  renderHeadTags,
  resolveSafePublicOrigin,
} from "./seo";
import { shopifyAdapter } from "./shopifyAdapter";

const STATIC_PUBLIC_SET = new Set(STATIC_PUBLIC_ROUTES.map(r => r.path));

const CSR_ROUTE_SET = new Set([
  "/cart",
  "/admin",
  "/admin/overview",
  "/admin/studios",
  "/admin/merchandising",
  "/admin/inquiries",
  "/admin/shopify-setup",
]);

export interface ResolvedPagePayload {
  statusCode: number;
  shouldSsrBody: boolean;
  headTags: string;
  initialData: InitialSSRData;
}

export async function resolvePageRequest(
  req: Request,
  res: Response
): Promise<ResolvedPagePayload> {
  const rawUrl = req.originalUrl || req.url || "/";
  const parsedUrl = new URL(rawUrl, "http://internal.local");
  const cleanPath = parsedUrl.pathname.replace(/\/+$/, "") || "/";

  const csrfToken = ensureCsrfToken(req, res);

  const [merchandising, studios, lookbooks] = await Promise.all([
    getEffectiveMerchandising(req),
    getEffectiveStudios(req),
    getEffectiveLookbooks(req),
  ]);
  const [collections, products] = await Promise.all([
    shopifyAdapter.getCollections(merchandising.featuredCollectionOrder),
    shopifyAdapter.getProducts(),
  ]);

  let statusCode = 200;
  let shouldSsrBody = true;

  if (cleanPath === "/404") {
    statusCode = 404;
    shouldSsrBody = true;
  } else if (CSR_ROUTE_SET.has(cleanPath)) {
    statusCode = 200;
    shouldSsrBody = false;
  } else if (STATIC_PUBLIC_SET.has(cleanPath)) {
    statusCode = 200;
    shouldSsrBody = true;
  } else if (cleanPath.startsWith("/collections/")) {
    const handle = decodeURIComponent(cleanPath.slice("/collections/".length));
    const exists =
      !handle.includes("/") && collections.some(c => c.handle === handle);
    statusCode = exists ? 200 : 404;
    shouldSsrBody = true;
  } else if (cleanPath.startsWith("/products/")) {
    const handle = decodeURIComponent(cleanPath.slice("/products/".length));
    const exists =
      !handle.includes("/") && products.some(p => p.handle === handle);
    statusCode = exists ? 200 : 404;
    shouldSsrBody = true;
  } else if (cleanPath.startsWith("/lookbook/")) {
    const slug = decodeURIComponent(cleanPath.slice("/lookbook/".length));
    const exists =
      !slug.includes("/") && lookbooks.some(l => l.slug === slug && l.published);
    statusCode = exists ? 200 : 404;
    shouldSsrBody = true;
  } else {
    statusCode = 404;
    shouldSsrBody = true;
  }

  const origin = resolveSafePublicOrigin(req);
  const seo = buildRouteSeoMetadata({
    pathname: cleanPath,
    statusCode,
    origin,
    studios,
    collections,
    products,
    lookbooks,
  });

  const initialData: InitialSSRData = {
    pathname: cleanPath,
    statusCode,
    shopifyStatus: shopifyAdapter.getStatus(),
    merchandising,
    studios,
    collections,
    products,
    lookbooks,
    csrfToken,
    renderedAtIso: new Date().toISOString(),
  };

  return {
    statusCode,
    shouldSsrBody,
    headTags: renderHeadTags(seo),
    initialData,
  };
}

export function injectSsrIntoHtml(
  templateHtml: string,
  payload: ResolvedPagePayload,
  appHtml: string
): string {
  const initialDataScript = `<script>window.__NORI_INITIAL_DATA__=${escapeJsonForScript(
    payload.initialData
  )};</script>`;

  let html = templateHtml;

  // Replace default <title>...</title> and <!--ssr-head--> placeholder with route-specific head tags
  if (html.includes("<!--ssr-head-->")) {
    html = html.replace("<!--ssr-head-->", payload.headTags);
  } else {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, payload.headTags);
  }

  if (html.includes("<!--ssr-outlet-->")) {
    html = html.replace("<!--ssr-outlet-->", appHtml);
  } else {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${appHtml}</div>`
    );
  }

  if (html.includes("<!--ssr-state-->")) {
    html = html.replace("<!--ssr-state-->", initialDataScript);
  } else {
    html = html.replace("</body>", `${initialDataScript}\n  </body>`);
  }

  return html;
}
