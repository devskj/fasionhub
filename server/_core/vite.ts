import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { pathToFileURL } from "url";
import { createServer as createViteServer } from "vite";
import type { InitialSSRData } from "../../shared/types";
import viteConfig from "../../vite.config";
import { injectSsrIntoHtml, resolvePageRequest } from "../lib/ssr";

type RenderFn = (url: string, initialData: InitialSSRData) => string;

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: { ...viteConfig.server, ...serverOptions },
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      template = await vite.transformIndexHtml(url, template);

      const payload = await resolvePageRequest(req, res);
      let appHtml = "";

      if (payload.shouldSsrBody) {
        const mod = (await vite.ssrLoadModule("/src/entry-server.tsx")) as {
          render: RenderFn;
        };
        appHtml = mod.render(url, payload.initialData);
      }

      const finalHtml = injectSsrIntoHtml(template, payload, appHtml);
      res
        .status(payload.statusCode)
        .set({
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        })
        .end(finalHtml);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

let cachedProdRender: RenderFn | null = null;
let cachedProdTemplate: string | null = null;

async function loadProdRender(): Promise<RenderFn | null> {
  if (cachedProdRender) return cachedProdRender;
  const ssrEntryPath = path.resolve(
    import.meta.dirname,
    "server",
    "entry-server.js"
  );
  if (!fs.existsSync(ssrEntryPath)) {
    console.warn(`[SSR] Production entry not found at ${ssrEntryPath}`);
    return null;
  }
  const mod = (await import(pathToFileURL(ssrEntryPath).href)) as {
    render?: RenderFn;
  };
  if (typeof mod.render === "function") {
    cachedProdRender = mod.render;
    return cachedProdRender;
  }
  return null;
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");

  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  // Serve static assets (JS/CSS/fonts/favicon) without hijacking `/` before SSR
  app.use(express.static(distPath, { index: false }));

  app.use("*", async (req, res, next) => {
    try {
      const indexPath = path.resolve(distPath, "index.html");
      if (!cachedProdTemplate) {
        cachedProdTemplate = await fs.promises.readFile(indexPath, "utf-8");
      }

      const payload = await resolvePageRequest(req, res);
      let appHtml = "";

      if (payload.shouldSsrBody) {
        const render = await loadProdRender();
        if (render) {
          appHtml = render(req.originalUrl || "/", payload.initialData);
        }
      }

      const finalHtml = injectSsrIntoHtml(cachedProdTemplate, payload, appHtml);
      res
        .status(payload.statusCode)
        .set({
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        })
        .end(finalHtml);
    } catch (err) {
      next(err);
    }
  });
}
