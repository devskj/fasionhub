export interface AppRouteDefinition {
  path: string;
  title: string;
  ssr: boolean;
  indexable: boolean;
  changefreq?: "daily" | "weekly" | "monthly";
  priority?: string;
}

export const STATIC_PUBLIC_ROUTES: AppRouteDefinition[] = [
  {
    path: "/",
    title: "Tarin House — Architectural Wardrobe & Objects",
    ssr: true,
    indexable: true,
    changefreq: "daily",
    priority: "1.0",
  },
  {
    path: "/collections",
    title: "Collections — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "daily",
    priority: "0.9",
  },
  {
    path: "/lookbook",
    title: "Lookbook — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "weekly",
    priority: "0.8",
  },
  {
    path: "/studios",
    title: "Flagship Pickup Studios — Zurich & Copenhagen | Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "weekly",
    priority: "0.9",
  },
  {
    path: "/about",
    title: "About — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "monthly",
    priority: "0.7",
  },
  {
    path: "/faq",
    title: "Frequently Asked Questions — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "monthly",
    priority: "0.6",
  },
  {
    path: "/shipping",
    title: "Shipping & Studio Pickup — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "monthly",
    priority: "0.6",
  },
  {
    path: "/returns",
    title: "Returns & Exchanges — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "monthly",
    priority: "0.6",
  },
  {
    path: "/contact",
    title: "Contact & Studio Appointments — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "monthly",
    priority: "0.7",
  },
  {
    path: "/privacy",
    title: "Privacy Notice — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "monthly",
    priority: "0.3",
  },
  {
    path: "/terms",
    title: "Terms of Sale — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "monthly",
    priority: "0.3",
  },
];

export const DYNAMIC_PUBLIC_ROUTES: AppRouteDefinition[] = [
  {
    path: "/collections/:handle",
    title: "Collection Detail — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "daily",
    priority: "0.85",
  },
  {
    path: "/products/:handle",
    title: "Product Detail — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "daily",
    priority: "0.85",
  },
  {
    path: "/lookbook/:slug",
    title: "Lookbook Story — Tarin House",
    ssr: true,
    indexable: true,
    changefreq: "weekly",
    priority: "0.75",
  },
];

export const CSR_NOINDEX_ROUTES: AppRouteDefinition[] = [
  {
    path: "/cart",
    title: "Shopping Bag — Tarin House",
    ssr: false,
    indexable: false,
  },
  {
    path: "/admin",
    title: "Storefront Console — Tarin House",
    ssr: false,
    indexable: false,
  },
  {
    path: "/admin/overview",
    title: "Overview — Storefront Console | Tarin House",
    ssr: false,
    indexable: false,
  },
  {
    path: "/admin/studios",
    title: "Studios — Storefront Console | Tarin House",
    ssr: false,
    indexable: false,
  },
  {
    path: "/admin/merchandising",
    title: "Merchandising — Storefront Console | Tarin House",
    ssr: false,
    indexable: false,
  },
  {
    path: "/admin/inquiries",
    title: "Inquiries — Storefront Console | Tarin House",
    ssr: false,
    indexable: false,
  },
  {
    path: "/admin/shopify-setup",
    title: "Shopify Setup — Storefront Console | Tarin House",
    ssr: false,
    indexable: false,
  },
];

export const ALL_MANIFEST_ROUTES = [
  ...STATIC_PUBLIC_ROUTES,
  ...DYNAMIC_PUBLIC_ROUTES,
  ...CSR_NOINDEX_ROUTES,
].map(r => ({ path: r.path, title: r.title }));

export function isNoindexRoute(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return (
    clean === "/cart" ||
    clean === "/404" ||
    clean === "/admin" ||
    clean.startsWith("/admin/")
  );
}
