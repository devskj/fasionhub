import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { ensureDemoSeed } from "../../seed/demo";
import {
  getEffectiveLookbooks,
  getEffectiveMerchandising,
} from "../lib/cmsStore";
import { ensureCsrfToken } from "../lib/security";
import {
  buildManusRoutesManifest,
  buildRobotsTxt,
  buildSitemapXml,
  resolveSafePublicOrigin,
} from "../lib/seo";
import { shopifyAdapter } from "../lib/shopifyAdapter";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Configure body parser with reasonable limit
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ limit: "2mb", extended: true }));

  // Basic security headers safe for cross-site Manus Preview iframe (never set X-Frame-Options DENY)
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.get("/api/health", (_req, res) =>
    res.json({
      status: "ok",
      shopifyMode: shopifyAdapter.getStatus().mode,
    })
  );

  app.get("/api/platform/config.js", (_req, res) => {
    res
      .set("Cache-Control", "no-store")
      .type("application/javascript")
      .send(publicPlatformScript());
  });

  app.get("/api/csrf", (req, res) => {
    const token = ensureCsrfToken(req, res);
    res.set("Cache-Control", "no-store").json({ csrfToken: token });
  });

  // SEO & route registry endpoints driven from single shared route registry
  app.get("/robots.txt", (req, res) => {
    const origin = resolveSafePublicOrigin(req);
    res
      .status(200)
      .set("Cache-Control", "public, max-age=300")
      .type("text/plain; charset=utf-8")
      .send(buildRobotsTxt(origin));
  });

  app.get("/sitemap.xml", async (req, res) => {
    const origin = resolveSafePublicOrigin(req);
    const merchandising = await getEffectiveMerchandising(req);
    const [collections, products, lookbooks] = await Promise.all([
      shopifyAdapter.getCollections(merchandising.featuredCollectionOrder),
      shopifyAdapter.getProducts(),
      getEffectiveLookbooks(req),
    ]);
    const xml = buildSitemapXml({ origin, collections, products, lookbooks });
    res
      .status(200)
      .set("Cache-Control", "public, max-age=300")
      .type("application/xml; charset=utf-8")
      .send(xml);
  });

  app.get("/manus-routes.json", (_req, res) => {
    res
      .status(200)
      .set("Cache-Control", "public, max-age=300")
      .type("application/json; charset=utf-8")
      .json(buildManusRoutesManifest());
  });

  registerOAuthRoutes(app);

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // True JSON 404 for unknown /api/* endpoints
  app.all("/api/*", (_req, res) => {
    res.status(404).json({
      error: "Not Found",
      status: 404,
      message: "The requested API endpoint does not exist.",
    });
  });

  // Kick off idempotent non-commerce DB seeding without blocking startup
  void ensureDemoSeed();

  // development mode uses Vite SSR, production mode uses prebuilt SSR + static assets
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid PORT");
  }
  server.on("error", error => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () =>
    console.log(`Server listening on port ${port}`)
  );
}

startServer().catch(error => {
  console.error(error);
  process.exit(1);
});
