# Tarin House — Product Requirements

## Core Product Scope
1. **Brand & Visual System**: Pure Swiss gallery monochrome light-mode storefront for **Tarin House**, an architectural wardrobe and minimalist home-objects label operating flagship pickup studios in Zurich (`Europe/Zurich`) and Copenhagen (`Europe/Copenhagen`). Zero colored badges, zero gradients, zero warm beige/cream, zero occurrences of the word "templates" in public UI copy, zero real PII.
2. **Shopify-Only Commerce Architecture**:
   - `ShopifyStorefrontAdapter` integrates live with the enabled Shopify development store (`zine-dcdhr4-41.myshopify.com`, Storefront GraphQL & Cart API `2025-10`, live demo discount code `NORI10`, `cdn.shopify.com` media, dynamic store currency, and hosted `checkoutUrl` handoff) via managed `SHOPIFY_STORE_DOMAIN` + `SHOPIFY_STOREFRONT_ACCESS_TOKEN`, while automatically preserving **Fixture Storefront Preview Mode** whenever a Marketplace remixer opens a fresh clone before connecting Shopify.
   - Strictly zero local `products`, `productVariants`, `inventoryBalances`, or `orders` tables, and zero Stripe dependencies or routes.
   - Seed fixtures in `seed/demo.ts`: 12 monochrome pieces, 28 variants, 4 collections, 2 flagship pickup studios, 3 lookbook editorials, and clean fictional customer inquiries.
3. **Public Storefront Routes (Request-Time SSR + True 404)**:
   - `/`, `/collections`, `/collections/:handle`, `/products/:handle`, `/lookbook`, `/lookbook/:slug`, `/studios`, `/about`, `/faq`, `/shipping`, `/returns`, `/contact`, `/privacy`, `/terms`.
   - Full server-rendered HTML, route-specific `<title>`, `<meta description>`, Open Graph / Twitter tags, safe `CANONICAL_ORIGIN` validation (zero `*.manus.computer` leak), and JSON-LD (`Organization`, `WebSite`, `LocalBusiness`, `BreadcrumbList`, `Product`/`Offer`, `Article`, zero fabricated star ratings).
   - Shared route registry serving `/robots.txt`, `/sitemap.xml`, and `/manus-routes.json`, plus true HTTP 404 on unknown routes/handles and JSON 404 on unknown `/api/*`.
4. **Interactive Storefront & Persistent Cross-Site Cart (`noindex`)**:
   - Instant predictive search, category/material/size/studio filters, variant quick-view modal, and size/finish availability badges.
   - Deterministic real-time IANA timezone live Open/Closed status for Zurich and Copenhagen studios.
   - Cross-site persistent server-side cart cookie (`HttpOnly; Secure; SameSite=None; Partitioned; Path=/` on HTTPS, plain HTTP locally) with strict Origin + CSRF protection across slide-over `CartDrawer` and `/cart`.
   - Transparent Shopify readiness pill, live `checkoutUrl` handoff when connected, and clearly labeled printable *"Preview Bag Summary — Connect Shopify for live checkout"* sheet reconciling 1-to-1 to the exact row and cent.
5. **Storefront Customizer & Inquiry Desk (`/admin/*`, `noindex`)**:
   - Tabs: `/admin/overview`, `/admin/studios`, `/admin/merchandising`, `/admin/inquiries`, `/admin/shopify-setup`.
   - Built with TanStack Table, formula-injection-safe CSV export reconciling 1-to-1 with active UI filters, and `0px` horizontal layout shift across all tabs (`scrollbar-gutter: stable` + fixed-width sidebar).
   - Protected by real Manus OAuth `adminProcedure` for authenticated admins, plus one-click isolated **Signed-Out Demo Admin** mode allowing anonymous visitors to test edits, CSV export, and state reset without elevating permissions or modifying production DB rows.
6. **Non-Linear Mobile Optimization (`390x844`)**:
   - 2-column side-by-side product grids, metric tiles, and collection highlights; contained horizontal snap rails for filters, branch pills, and lookbook strips; zero horizontal page overflow and `>=40px` touch targets.
