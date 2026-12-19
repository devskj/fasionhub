# Tarin House — Architecture & Design

## Architectural Overview

Tarin House (`MERCHANT · Shopify`) is a server-rendered headless Shopify storefront and multi-branch studio retail application built on React 19, Express, tRPC, Drizzle ORM (MySQL), Tailwind CSS v4, and Vite SSR.

### System of Record Boundary
- **Shopify owns 100% of commerce state**: products, variants, pricing, inventory availability, cart line items, and hosted checkout (`ShopifyStorefrontAdapter` in `server/lib/shopifyAdapter.ts`).
- **Zero local commerce tables and zero Stripe**: no `products`, `productVariants`, `inventoryBalances`, or `orders` tables exist in MySQL, and no Stripe SDK or checkout routes are installed.
- **Runtime Live vs. Fixture Preview Mode**: When `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_ACCESS_TOKEN` are present at runtime, `ShopifyStorefrontAdapter` queries Shopify's Storefront GraphQL & Cart API (`2025-10`) (`cartCreate`, `cartLinesAdd`, `cartLinesUpdate`, `cartLinesRemove`, `cartQuery`) and routes checkout to Shopify's hosted `checkoutUrl`. When absent, the adapter transparently activates Fixture Storefront Preview Mode backed by `seed/demo.ts` (12 monochrome pieces, 28 variants, 4 collections) with signed `HttpOnly` cross-site server cart cookies and a clearly labeled printable Preview Bag Summary.
- **Lightweight Cloud MySQL (4 Non-Commerce Tables + Rate Limiting)**:
  - `users`: Manus OAuth accounts and roles (`user` | `admin`).
  - `studio_locations`: Flagship pickup studios (Zurich & Copenhagen), structured weekly opening hours, IANA timezones (`Europe/Zurich`, `Europe/Copenhagen`), and manual status overrides.
  - `editorial_pages`: Lookbook editorial stories (`kind = "lookbook"`) and site merchandising configuration (`kind = "merchandising_config"` for announcement bar, hero copy, and featured collection ordering).
  - `customer_inquiries`: Sizing, press, pickup support, and private studio appointment inquiries with status workflow (`new -> scheduled -> resolved`).
  - `rate_limit_buckets`: Durable MySQL sliding-window rate limiting for public write endpoints.

### Rendering, Routing, Security & Storage
- **Request-Time Public SSR + True HTTP 404**: `client/src/entry-server.tsx` renders all public routes (`/`, `/collections`, `/collections/:handle`, `/products/:handle`, `/lookbook`, `/lookbook/:slug`, `/studios`, `/about`, `/faq`, `/shipping`, `/returns`, `/contact`, `/privacy`, `/terms`) to complete HTML on the server with route-specific `<title>`, `<meta description>`, Open Graph/Twitter tags, canonical URL (never leaking preview `*.manus.computer` hosts), and JSON-LD (`Organization`, `WebSite`, `LocalBusiness`, `BreadcrumbList`, `Product`/`Offer`, `Article`). Unknown routes and missing handles return true HTTP 404 with `noindex`; unknown `/api/*` paths return JSON 404.
- **Embedded Preview Cross-Site Cart & CSRF Protection**: Server cart cookie (`nori_cart`) uses HMAC-SHA256 signing and `HttpOnly; Secure; SameSite=None; Partitioned; Path=/` on HTTPS (plain HTTP local dev fallback), protected by trusted-Origin verification and double-submit CSRF tokens (`nori_csrf` / `X-CSRF-Token`) on all mutations.
- **Isolated Signed-Out Demo Admin**: Anonymous visitors can enter Demo Admin with one click. Demo Admin writes to an isolated per-session server overlay keyed by `nori_demo_sid` and never elevates to `adminProcedure` or mutates production MySQL rows.
- **File Storage Hygiene**: All generated photography is stored exclusively under `/manus-storage/public/...`, keeping `private_object_count === 0`.

## Visual Design System (Pure Swiss Gallery Monochrome)

- **Design Movement**: Swiss International Typographic Style applied to architectural luxury retail gallery presentation.
- **Core Principles**: Restraint over ornament; hairline structural clarity; photography as the sole focal density; tactile single-register monochrome hierarchy.
- **Color Philosophy**: Single light mode locked to `#FFFFFF` gallery canvas, `#FAFAFA` / `#F4F4F5` subtle surfaces, `#0A0A0A` obsidian ink and primary CTAs, `#52525B` / `#666666` secondary ink, `#8C8C8C` metadata ink, and `#EAEAEA` / `#E5E5E5` 1px hairlines. Zero colored accents, zero gradients, zero warm cream/beige; all live open/closed and stock badges use crisp grayscale contrast.
- **Layout Paradigm**: Asymmetric gallery hero, de-boxed hairline-separated grids, 2-column side-by-side mobile product and metric grids (`390x844`), and contained horizontal snap rails for filters and branch selectors.
- **Signature Elements**: Monochrome geometric `N` architectural monogram, live tabular-nums IANA studio clocks (`ZRH` / `CPH`), and sharp `0px`–`2px` rectilinear corners across buttons, drawers, and inputs.
- **Interaction Philosophy**: Direct, physical feedback with zero layout shift (`scrollbar-gutter: stable` and fixed-width admin sidebar), bottom-left inverted monochrome toasts (`#0A0A0A` / `#FFFFFF`), and instant predictive search + variant quick-view.
- **Animation**: Restrained opacity and slide transitions for drawers, modals, and hover image framing (`<= 220ms`, ease-out), never distracting from garment silhouettes.
- **Typography System**: `Geist` (`400`, `500`, `600`, `-0.03em` display tracking) paired with `Geist Mono` (`tabular-nums`) for prices, SKU codes, quantities, timestamps, and opening hours.
- **Brand Essence**: Architectural wardrobe and minimalist home-objects retail label uniting Zurich precision and Copenhagen restraint. Adjectives: Architectural, Restrained, Tactile.
- **Brand Voice**: Factual, quiet, material-first. Examples: "Virgin wool, milled in Biella. Ready for same-day pickup in Zurich." / "Twelve permanent silhouettes. Two studios."
- **Wordmark & Logo**: Clean `TARIN HOUSE` uppercase tracked wordmark paired with a geometric monochrome square `T` mark (`client/public/favicon.svg`, `client/public/brand-icon.png`).
- **Signature Brand Color**: Obsidian Monochrome (`#0A0A0A` on `#FFFFFF`).
