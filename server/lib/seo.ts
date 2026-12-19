import type { Request } from "express";
import { MEDIA } from "../../shared/media";
import {
  ALL_MANIFEST_ROUTES,
  isNoindexRoute,
  STATIC_PUBLIC_ROUTES,
} from "../../shared/routes";
import type {
  LookbookEditorial,
  StorefrontCollection,
  StorefrontProduct,
  StudioLocation,
} from "../../shared/types";

const PREVIEW_HOST_SUFFIXES = [
  ".manus.computer",
  ".manuspre.computer",
  ".manus-asia.computer",
  ".manuscomputer.ai",
  ".manusvm.computer",
];

const IPV4_OR_IPV6_RE = /^(?:\d{1,3}\.){3}\d{1,3}$|^\[?[a-f0-9:]+\]?$/i;

export function isPreviewOrInternalHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase();
  if (!lower) return true;
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    IPV4_OR_IPV6_RE.test(lower)
  ) {
    return true;
  }
  return PREVIEW_HOST_SUFFIXES.some(
    suffix => lower.endsWith(suffix) || lower === suffix.slice(1)
  );
}

/**
 * Validates an explicit HTTPS public origin (rejecting localhost, IPs, and *.manus.computer preview hosts).
 */
export function validateCanonicalOrigin(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (isPreviewOrInternalHostname(parsed.hostname)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Resolves the safe public canonical origin for the current request:
 * 1. Explicit validated CANONICAL_ORIGIN env var
 * 2. Published public X-Original-Host (e.g. *.manus.space or custom domain — never *.manus.computer)
 * 3. Returns null on local dev / preview hosts so preview hosts never leak into canonicals or sitemaps.
 */
export function resolveSafePublicOrigin(req: Request): string | null {
  const configured = validateCanonicalOrigin(process.env.CANONICAL_ORIGIN);
  if (configured) return configured;

  const originalHostHeader = req.headers["x-original-host"];
  if (typeof originalHostHeader === "string") {
    const clean = originalHostHeader.trim().toLowerCase();
    if (clean && !clean.includes(",") && !clean.includes(" ")) {
      const stripped = clean.replace(/:443$/, "");
      const candidate = validateCanonicalOrigin(`https://${stripped}`);
      if (candidate) return candidate;
    }
  }

  return null;
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escapeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function toAbsoluteOrRelativeUrl(origin: string | null, assetPath: string): string {
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const normalized = assetPath.startsWith("/") ? assetPath : `/${assetPath}`;
  return origin ? `${origin}${normalized}` : normalized;
}

function studioOpeningHoursSpec(studio: StudioLocation) {
  const dayNames: Record<string, string> = {
    mon: "Monday",
    tue: "Tuesday",
    wed: "Wednesday",
    thu: "Thursday",
    fri: "Friday",
    sat: "Saturday",
    sun: "Sunday",
  };
  return Object.entries(studio.weeklyHours)
    .filter(([, h]) => !h.closed)
    .map(([key, h]) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: dayNames[key] ?? "Monday",
      opens: h.open,
      closes: h.close,
    }));
}

export interface RouteSeoMetadata {
  title: string;
  description: string;
  keywords: string;
  ogType: "website" | "product" | "article";
  ogImage: string;
  canonicalUrl: string | null;
  noindex: boolean;
  jsonLd: Record<string, unknown>[];
}

export function buildRouteSeoMetadata(params: {
  pathname: string;
  statusCode: number;
  origin: string | null;
  studios: StudioLocation[];
  collections: StorefrontCollection[];
  products: StorefrontProduct[];
  lookbooks: LookbookEditorial[];
}): RouteSeoMetadata {
  const { pathname, statusCode, origin, studios, collections, products, lookbooks } =
    params;
  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const noindex = statusCode === 404 || isNoindexRoute(cleanPath);
  const canonicalUrl = !noindex && origin ? `${origin}${cleanPath}` : null;

  const orgSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Tarin House",
    description:
      "Architectural wardrobe and minimalist home-objects label operating flagship pickup studios in Zurich and Copenhagen.",
    logo: toAbsoluteOrRelativeUrl(origin, "/brand-icon.png"),
    ...(origin ? { url: origin } : {}),
  };

  const websiteSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Tarin House",
    ...(origin
      ? {
          url: origin,
          potentialAction: {
            "@type": "SearchAction",
            target: `${origin}/collections?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }
      : {}),
  };

  const makeBreadcrumb = (items: Array<{ name: string; path: string }>) => ({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(origin ? { item: `${origin}${item.path}` } : {}),
    })),
  });

  const makeStudioSchemas = () =>
    studios.map(studio => ({
      "@context": "https://schema.org",
      "@type": "ClothingStore",
      name: `Tarin House — ${studio.name}`,
      telephone: studio.phone,
      email: studio.email,
      image: toAbsoluteOrRelativeUrl(origin, studio.imageUrl),
      ...(origin ? { url: `${origin}/studios` } : {}),
      address: {
        "@type": "PostalAddress",
        streetAddress: studio.addressLine,
        postalCode: studio.postalCode,
        addressLocality: studio.city,
        addressCountry: studio.country,
      },
      openingHoursSpecification: studioOpeningHoursSpec(studio),
    }));

  if (statusCode === 404) {
    return {
      title: "Page Not Found — Tarin House",
      description:
        "The requested storefront page or piece could not be found in the Tarin House catalog.",
      keywords: "Tarin House, architectural wardrobe, minimalist objects",
      ogType: "website",
      ogImage: toAbsoluteOrRelativeUrl(origin, MEDIA.HERO_GALLERY),
      canonicalUrl: null,
      noindex: true,
      jsonLd: [],
    };
  }

  // Product detail
  const prodMatch = cleanPath.match(/^\/products\/([^/]+)$/);
  if (prodMatch) {
    const product = products.find(p => p.handle === prodMatch[1]);
    if (product) {
      const anyAvailable = product.variants.some(v => v.availableForSale);
      const productSchema: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title,
        description: product.description,
        image: [toAbsoluteOrRelativeUrl(origin, product.imageUrl)],
        sku: product.variants[0]?.sku ?? product.handle,
        material: product.material,
        brand: {
          "@type": "Brand",
          name: "Tarin House",
        },
        offers: product.variants.map(v => ({
          "@type": "Offer",
          sku: v.sku,
          priceCurrency: v.currencyCode,
          price: (v.priceCents / 100).toFixed(2),
          availability: v.availableForSale
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          ...(origin ? { url: `${origin}/products/${product.handle}` } : {}),
        })),
        ...(anyAvailable ? {} : {}),
      };

      return {
        title: `${product.title} — Tarin House`,
        description: `${product.subtitle}. ${product.description}`.slice(0, 158),
        keywords: `${product.title}, ${product.collectionTitle}, ${product.material}, Tarin House, Zurich, Copenhagen`,
        ogType: "product",
        ogImage: toAbsoluteOrRelativeUrl(origin, product.imageUrl),
        canonicalUrl,
        noindex: false,
        jsonLd: [
          orgSchema,
          makeBreadcrumb([
            { name: "Home", path: "/" },
            { name: "Collections", path: "/collections" },
            {
              name: product.collectionTitle,
              path: `/collections/${product.collectionHandle}`,
            },
            { name: product.title, path: `/products/${product.handle}` },
          ]),
          productSchema,
        ],
      };
    }
  }

  // Collection detail
  const colMatch = cleanPath.match(/^\/collections\/([^/]+)$/);
  if (colMatch) {
    const col = collections.find(c => c.handle === colMatch[1]);
    if (col) {
      return {
        title: `${col.title} Collection — Tarin House`,
        description: `${col.subtitle}. ${col.description}`.slice(0, 158),
        keywords: `${col.title}, Tarin House, architectural fashion, monochrome objects, Zurich, Copenhagen`,
        ogType: "website",
        ogImage: toAbsoluteOrRelativeUrl(origin, col.heroImageUrl),
        canonicalUrl,
        noindex: false,
        jsonLd: [
          orgSchema,
          makeBreadcrumb([
            { name: "Home", path: "/" },
            { name: "Collections", path: "/collections" },
            { name: col.title, path: `/collections/${col.handle}` },
          ]),
        ],
      };
    }
  }

  // Lookbook detail
  const lookMatch = cleanPath.match(/^\/lookbook\/([^/]+)$/);
  if (lookMatch) {
    const story = lookbooks.find(l => l.slug === lookMatch[1] && l.published);
    if (story) {
      const articleSchema: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: story.title,
        description: story.excerpt,
        image: toAbsoluteOrRelativeUrl(origin, story.heroImageUrl),
        datePublished: story.publishedAt,
        author: { "@type": "Organization", name: "Tarin House" },
        publisher: { "@type": "Organization", name: "Tarin House" },
      };
      return {
        title: `${story.title} — Lookbook | Tarin House`,
        description: story.excerpt.slice(0, 158),
        keywords: `${story.title}, ${story.season}, Tarin House lookbook, architectural fashion`,
        ogType: "article",
        ogImage: toAbsoluteOrRelativeUrl(origin, story.heroImageUrl),
        canonicalUrl,
        noindex: false,
        jsonLd: [
          orgSchema,
          makeBreadcrumb([
            { name: "Home", path: "/" },
            { name: "Lookbook", path: "/lookbook" },
            { name: story.title, path: `/lookbook/${story.slug}` },
          ]),
          articleSchema,
        ],
      };
    }
  }

  const staticMeta: Record<
    string,
    { title: string; description: string; image?: string; extraJsonLd?: Record<string, unknown>[] }
  > = {
    "/": {
      title: "Tarin House — Architectural Wardrobe & Monochrome Objects",
      description:
        "Twelve permanent monochrome silhouettes and milled studio objects, available online or for same-day pickup in Zurich and Copenhagen.",
      image: MEDIA.HERO_GALLERY,
      extraJsonLd: [websiteSchema, ...makeStudioSchemas()],
    },
    "/collections": {
      title: "Collections & Full Catalog — Tarin House",
      description:
        "Browse the permanent Tarin House catalog across Outerwear, Knitwear & Shirting, Architectural Objects, and Leather & Utility.",
      image: MEDIA.PROD_COAT_01,
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
        ]),
      ],
    },
    "/lookbook": {
      title: "Editorial Lookbook — Tarin House",
      description:
        "Seasonal monochrome studies photographed in Zurich and Copenhagen showcasing outerwear tailoring, stoneware vessels, and daily carry.",
      image: MEDIA.LOOKBOOK_01,
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "Lookbook", path: "/lookbook" },
        ]),
      ],
    },
    "/studios": {
      title: "Zurich & Copenhagen Pickup Studios — Tarin House",
      description:
        "Visit our flagship studios on Talstrasse in Zurich and Bredgade in Copenhagen with live local opening hours and same-day order pickup.",
      image: MEDIA.STUDIO_ZURICH,
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "Studios", path: "/studios" },
        ]),
        ...makeStudioSchemas(),
      ],
    },
    "/about": {
      title: "About Tarin House — Architectural Retail & Craft",
      description:
        "Learn how Tarin House pairs European wool mills, Danish ceramic workshops, and Swiss metal machining across two minimalist retail galleries.",
      image: MEDIA.STUDIO_COPENHAGEN,
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]),
      ],
    },
    "/faq": {
      title: "Frequently Asked Questions — Tarin House",
      description:
        "Sizing guidance, garment care, same-day Zurich and Copenhagen studio pickup, international delivery, and returns.",
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
        ]),
      ],
    },
    "/shipping": {
      title: "Shipping & Same-Day Studio Pickup — Tarin House",
      description:
        "Complimentary tracked courier delivery on qualifying orders, Swiss and EU customs clarity, and 2-to-3 hour studio pickup in Zurich and Copenhagen.",
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "Shipping", path: "/shipping" },
        ]),
      ],
    },
    "/returns": {
      title: "Returns & Studio Exchanges — Tarin House",
      description:
        "30-day unworn returns and instant size exchanges at our Zurich and Copenhagen flagship studios.",
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "Returns", path: "/returns" },
        ]),
      ],
    },
    "/contact": {
      title: "Contact & Private Studio Appointments — Tarin House",
      description:
        "Book a private wardrobe fitting in Zurich or Copenhagen, request garment measurements, or reach our press archive desk.",
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ]),
      ],
    },
    "/privacy": {
      title: "Privacy & Cookie Notice — Tarin House",
      description:
        "How Tarin House handles storefront cart cookies, studio appointment inquiries, and Shopify checkout handoff privacy.",
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "Privacy", path: "/privacy" },
        ]),
      ],
    },
    "/terms": {
      title: "Terms of Sale — Tarin House",
      description:
        "Terms governing online orders, Shopify hosted checkout, studio pickup reservations, and garment warranties at Tarin House",
      extraJsonLd: [
        makeBreadcrumb([
          { name: "Home", path: "/" },
          { name: "Terms", path: "/terms" },
        ]),
      ],
    },
    "/cart": {
      title: "Shopping Bag — Tarin House",
      description:
        "Review your selected pieces, choose courier delivery or studio pickup, and proceed to Shopify checkout.",
    },
  };

  const matched = staticMeta[cleanPath] ?? {
    title: cleanPath.startsWith("/admin")
      ? "Storefront Console — Tarin House"
      : "Tarin House — Architectural Wardrobe & Objects",
    description:
      "Tarin House headless Shopify storefront console for studio pickup hours, merchandising, and customer inquiries.",
  };

  return {
    title: matched.title,
    description: matched.description,
    keywords:
      "Tarin House, architectural wardrobe, minimalist objects, headless Shopify storefront, Zurich studio, Copenhagen studio",
    ogType: "website",
    ogImage: toAbsoluteOrRelativeUrl(origin, matched.image ?? MEDIA.HERO_GALLERY),
    canonicalUrl,
    noindex,
    jsonLd: noindex ? [] : [orgSchema, ...(matched.extraJsonLd ?? [])],
  };
}

export function renderHeadTags(seo: RouteSeoMetadata): string {
  const tags: string[] = [
    `<title>${escapeHtmlAttr(seo.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />`,
    `<meta name="robots" content="${seo.noindex ? "noindex, nofollow" : "index, follow"}" />`,
    `<meta property="og:site_name" content="Tarin House" />`,
    `<meta property="og:type" content="${seo.ogType}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(seo.ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(seo.ogImage)}" />`,
  ];

  if (seo.canonicalUrl) {
    tags.push(`<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`);
    tags.push(
      `<meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />`
    );
  }

  for (const schema of seo.jsonLd) {
    tags.push(
      `<script type="application/ld+json">${escapeJsonForScript(schema)}</script>`
    );
  }

  return tags.join("\n    ");
}

export function buildRobotsTxt(origin: string | null): string {
  if (!origin) {
    return [
      "# Non-canonical preview or local environment",
      "User-agent: *",
      "Disallow: /",
      "",
    ].join("\n");
  }
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Disallow: /cart",
    "Disallow: /api/",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

export function buildSitemapXml(params: {
  origin: string | null;
  collections: StorefrontCollection[];
  products: StorefrontProduct[];
  lookbooks: LookbookEditorial[];
}): string {
  const { origin, collections, products, lookbooks } = params;
  const lastmod = new Date().toISOString().slice(0, 10);

  if (!origin) {
    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<!-- Canonical public origin not yet bound on preview/local host; preview URLs intentionally omitted -->',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
      "",
    ].join("\n");
  }

  const urls: Array<{ loc: string; changefreq: string; priority: string }> = [];

  for (const route of STATIC_PUBLIC_ROUTES) {
    if (!route.indexable) continue;
    urls.push({
      loc: `${origin}${route.path}`,
      changefreq: route.changefreq ?? "weekly",
      priority: route.priority ?? "0.7",
    });
  }

  for (const col of collections) {
    urls.push({
      loc: `${origin}/collections/${encodeURIComponent(col.handle)}`,
      changefreq: "daily",
      priority: "0.85",
    });
  }

  for (const prod of products) {
    urls.push({
      loc: `${origin}/products/${encodeURIComponent(prod.handle)}`,
      changefreq: "daily",
      priority: "0.85",
    });
  }

  for (const story of lookbooks) {
    if (!story.published) continue;
    urls.push({
      loc: `${origin}/lookbook/${encodeURIComponent(story.slug)}`,
      changefreq: "weekly",
      priority: "0.75",
    });
  }

  const entries = urls
    .map(
      u =>
        `  <url>\n    <loc>${escapeHtmlAttr(u.loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entries,
    "</urlset>",
    "",
  ].join("\n");
}

export function buildManusRoutesManifest() {
  return { routes: ALL_MANIFEST_ROUTES };
}
