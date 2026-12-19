import crypto from "node:crypto";
import type { Request, Response } from "express";
import { FIXTURE_COLLECTIONS, FIXTURE_PRODUCTS } from "../../seed/demo";
import {
  computeCartTotals,
  normalizePromoCode,
  sanitizePromoInput,
} from "../../shared/cartTotals";
import type {
  CartLineItem,
  FulfillmentMethod,
  ShopifyConnectionStatus,
  StorefrontCart,
  StorefrontCollection,
  StorefrontProduct,
  StorefrontVariant,
} from "../../shared/types";
import {
  appendCrossSiteCookie,
  CART_COOKIE_NAME,
  getCookieValue,
  signPayload,
  verifySignedPayload,
} from "./security";

const SHOPIFY_API_VERSION = "2025-10";
const MAX_CART_LINES = 20;
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 14; // 14 days
const CATALOG_CACHE_TTL_MS = 15_000; // 15s short-TTL live catalog cache

const FIXTURE_PRODUCT_BY_HANDLE = new Map(
  FIXTURE_PRODUCTS.map(p => [p.handle, p])
);
const FIXTURE_COLLECTION_BY_HANDLE = new Map(
  FIXTURE_COLLECTIONS.map(c => [c.handle, c])
);

interface CartCookiePayload {
  v: 1;
  id: string;
  shopifyCartId?: string;
  lines: Array<{ variantId: string; quantity: number }>;
  fulfillmentMethod: FulfillmentMethod;
  pickupStudioSlug: string | null;
  discountCode: string | null;
}

interface CatalogCacheEntry<T> {
  storeDomain: string;
  expiresAt: number;
  data: T;
}

let cachedLiveProducts: CatalogCacheEntry<StorefrontProduct[]> | null = null;
let cachedLiveCollections: CatalogCacheEntry<StorefrontCollection[]> | null =
  null;
let cachedStoreCurrency: CatalogCacheEntry<string> | null = null;

export function getShopifyConnectionStatus(): ShopifyConnectionStatus {
  const rawDomain = (process.env.SHOPIFY_STORE_DOMAIN ?? "").trim();
  const rawToken = (process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN ?? "").trim();
  const cleanDomain = rawDomain
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "");

  const hasDomain = cleanDomain.length > 0 && cleanDomain.includes(".");
  const hasStorefrontToken = rawToken.length > 0;
  const isLive = hasDomain && hasStorefrontToken;

  return {
    mode: isLive ? "live" : "fixture_preview",
    apiVersion: SHOPIFY_API_VERSION,
    storeDomain: hasDomain ? cleanDomain : null,
    hasDomain,
    hasStorefrontToken,
    checkoutMode: isLive ? "shopify_hosted" : "fixture_summary",
  };
}

async function shopifyStorefrontFetch<T>(
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  const status = getShopifyConnectionStatus();
  const token = (process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN ?? "").trim();
  if (status.mode !== "live" || !status.storeDomain || !token) {
    throw new Error("Shopify Storefront credentials are not configured");
  }

  const endpoint = `https://${status.storeDomain}/api/${SHOPIFY_API_VERSION}/graphql.json`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": token,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`Shopify Storefront HTTP ${response.status}`);
  }

  const json = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };

  if (json.errors && json.errors.length > 0) {
    throw new Error(json.errors.map(e => e.message).join("; "));
  }
  if (!json.data) {
    throw new Error("Empty response from Shopify Storefront API");
  }
  return json.data;
}

const LIVE_SHOP_CURRENCY_QUERY = `#graphql
  query NoriShopCurrency {
    shop {
      paymentSettings {
        currencyCode
      }
    }
  }
`;

const LIVE_COLLECTIONS_QUERY = `#graphql
  query NoriCollections($first: Int!) {
    collections(first: $first) {
      nodes {
        id
        handle
        title
        description
        image { url altText }
        products(first: 25) { nodes { id } }
      }
    }
  }
`;

const LIVE_PRODUCTS_QUERY = `#graphql
  query NoriProducts($first: Int!, $query: String) {
    products(first: $first, query: $query) {
      nodes {
        id
        handle
        title
        productType
        description
        tags
        featuredImage { url altText }
        images(first: 4) { nodes { url altText } }
        collections(first: 5) { nodes { handle title } }
        variants(first: 20) {
          nodes {
            id
            sku
            title
            availableForSale
            price { amount currencyCode }
            selectedOptions { name value }
          }
        }
      }
    }
  }
`;

const CART_FIELDS_FRAGMENT = `#graphql
  fragment NoriCartFields on Cart {
    id
    checkoutUrl
    discountCodes {
      code
      applicable
    }
    discountAllocations {
      discountedAmount {
        amount
        currencyCode
      }
    }
    cost {
      subtotalAmount {
        amount
        currencyCode
      }
      totalAmount {
        amount
        currencyCode
      }
    }
    lines(first: 30) {
      nodes {
        id
        quantity
        discountAllocations {
          discountedAmount {
            amount
            currencyCode
          }
        }
        merchandise {
          ... on ProductVariant {
            id
            sku
            title
            availableForSale
            price { amount currencyCode }
            image { url }
            product { handle title featuredImage { url } }
          }
        }
      }
    }
  }
`;

const LIVE_CART_QUERY = `#graphql
  ${CART_FIELDS_FRAGMENT}
  query NoriCartQuery($cartId: ID!) {
    cart(id: $cartId) { ...NoriCartFields }
  }
`;

const LIVE_CART_CREATE = `#graphql
  ${CART_FIELDS_FRAGMENT}
  mutation NoriCartCreate(
    $lines: [CartLineInput!]
    $discountCodes: [String!]
    $attributes: [AttributeInput!]
  ) {
    cartCreate(
      input: {
        lines: $lines
        discountCodes: $discountCodes
        attributes: $attributes
      }
    ) {
      cart { ...NoriCartFields }
      userErrors { field message }
    }
  }
`;

const LIVE_CART_LINES_ADD = `#graphql
  ${CART_FIELDS_FRAGMENT}
  mutation NoriCartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart { ...NoriCartFields }
      userErrors { field message }
    }
  }
`;

const LIVE_CART_LINES_UPDATE = `#graphql
  ${CART_FIELDS_FRAGMENT}
  mutation NoriCartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart { ...NoriCartFields }
      userErrors { field message }
    }
  }
`;

const LIVE_CART_LINES_REMOVE = `#graphql
  ${CART_FIELDS_FRAGMENT}
  mutation NoriCartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart { ...NoriCartFields }
      userErrors { field message }
    }
  }
`;

const LIVE_CART_DISCOUNT_UPDATE = `#graphql
  ${CART_FIELDS_FRAGMENT}
  mutation NoriCartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!]!) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart { ...NoriCartFields }
      userErrors { field message }
    }
  }
`;

const LIVE_CART_ATTRS_UPDATE = `#graphql
  ${CART_FIELDS_FRAGMENT}
  mutation NoriCartAttributesUpdate($cartId: ID!, $attributes: [AttributeInput!]!) {
    cartAttributesUpdate(cartId: $cartId, attributes: $attributes) {
      cart { ...NoriCartFields }
      userErrors { field message }
    }
  }
`;

function parseMoneyToCents(amount: unknown): number {
  const parsed = Number.parseFloat(String(amount ?? "0"));
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100);
}

function buildCartAttributes(
  state: Pick<CartCookiePayload, "fulfillmentMethod" | "pickupStudioSlug">
): Array<{ key: string; value: string }> {
  const attrs = [
    {
      key: "Fulfillment Method",
      value:
        state.fulfillmentMethod === "pickup"
          ? "Flagship Studio Pickup"
          : "Tracked Courier Delivery",
    },
  ];
  if (state.fulfillmentMethod === "pickup" && state.pickupStudioSlug) {
    const studioLabel =
      state.pickupStudioSlug === "copenhagen-bredgade"
        ? "Copenhagen — Bredgade 41"
        : "Zurich — Talstrasse 82";
    attrs.push({ key: "Pickup Studio", value: studioLabel });
  }
  return attrs;
}

export function mapShopifyProduct(node: any): StorefrontProduct {
  const handle = String(node.handle || "");
  const enrichment = FIXTURE_PRODUCT_BY_HANDLE.get(handle);

  const colNodes: Array<{ handle?: string; title?: string }> =
    node.collections?.nodes ?? [];
  const preferredCol =
    colNodes.find(c => c.handle && c.handle !== "frontpage") ?? colNodes[0];

  const imageNodes: Array<{ url?: string; altText?: string }> =
    node.images?.nodes ?? [];
  const primaryImageUrl =
    node.featuredImage?.url ||
    imageNodes[0]?.url ||
    enrichment?.imageUrl ||
    FIXTURE_PRODUCTS[0].imageUrl;
  const secondaryImageUrl =
    imageNodes.find(img => img.url && img.url !== primaryImageUrl)?.url ||
    enrichment?.secondaryImageUrl;

  const variants: StorefrontVariant[] = (node.variants?.nodes ?? []).map(
    (v: any) => {
      const opts: Array<{ name: string; value: string }> =
        v.selectedOptions ?? [];
      const sizeOpt = opts.find(o => /size|plug|dimension|edition/i.test(o.name));
      const finishOpt = opts.find(o =>
        /color|finish|material|tone/i.test(o.name)
      );
      const sku = String(v.sku || String(v.id).slice(-8));
      const matchedFixtureVariant = enrichment?.variants.find(
        fv => fv.sku === sku || fv.title === v.title
      );
      const currencyCode = String(v.price?.currencyCode || "EUR").toUpperCase();
      return {
        id: String(v.id),
        sku,
        title: String(v.title || "Default"),
        size:
          sizeOpt?.value ||
          matchedFixtureVariant?.size ||
          String(v.title || "One Size"),
        finish:
          finishOpt?.value || matchedFixtureVariant?.finish || "Monochrome",
        priceCents: parseMoneyToCents(v.price?.amount),
        currencyCode,
        availableForSale: Boolean(v.availableForSale),
        quantityAvailable:
          typeof v.quantityAvailable === "number"
            ? v.quantityAvailable
            : -1,
        pickupStudios: matchedFixtureVariant?.pickupStudios ?? [
          "zurich-talstrasse",
          "copenhagen-bredgade",
        ],
      };
    }
  );

  const primaryCurrency = variants[0]?.currencyCode || "EUR";
  const tags: string[] = Array.isArray(node.tags) ? node.tags : [];
  const isFeatured =
    tags.some(t => t.toLowerCase() === "featured") ||
    Boolean(enrichment?.featured);

  return {
    id: String(node.id),
    handle,
    title: String(node.title),
    subtitle:
      enrichment?.subtitle || node.productType || "Shopify Storefront Catalog",
    collectionHandle:
      preferredCol?.handle || enrichment?.collectionHandle || "all",
    collectionTitle:
      preferredCol?.title || enrichment?.collectionTitle || "Catalog",
    category: node.productType || enrichment?.category || "Piece",
    material: enrichment?.material || "Storefront Managed",
    origin: enrichment?.origin || "Tarin House Production",
    description: node.description || enrichment?.description || "",
    specs: enrichment?.specs ?? [
      {
        label: "Catalog",
        value: preferredCol?.title || "Shopify",
        note: "Synced live from Shopify Storefront API",
      },
      {
        label: "Variants",
        value: `${variants.length}`,
        note: "Real-time variant availability",
      },
    ],
    careNotes: enrichment?.careNotes ?? [
      "Refer to garment label and studio care card.",
    ],
    imageUrl: primaryImageUrl,
    imageAlt:
      node.featuredImage?.altText || enrichment?.imageAlt || String(node.title),
    secondaryImageUrl,
    priceCents: variants[0]?.priceCents ?? 0,
    currencyCode: primaryCurrency,
    featured: isFeatured,
    variants,
  };
}

function readCartCookie(req: Request): CartCookiePayload {
  const raw = getCookieValue(req, CART_COOKIE_NAME);
  const parsed = verifySignedPayload<CartCookiePayload>(raw);
  if (parsed && parsed.v === 1 && Array.isArray(parsed.lines)) {
    return {
      v: 1,
      id: parsed.id || `cart_${crypto.randomBytes(6).toString("hex")}`,
      shopifyCartId:
        typeof parsed.shopifyCartId === "string" &&
        parsed.shopifyCartId.startsWith("gid://shopify/Cart/")
          ? parsed.shopifyCartId
          : undefined,
      lines: parsed.lines
        .filter(
          l =>
            typeof l.variantId === "string" &&
            Number.isInteger(l.quantity) &&
            l.quantity > 0
        )
        .slice(0, MAX_CART_LINES),
      fulfillmentMethod:
        parsed.fulfillmentMethod === "pickup" ? "pickup" : "delivery",
      pickupStudioSlug: parsed.pickupStudioSlug ?? null,
      discountCode: sanitizePromoInput(parsed.discountCode),
    };
  }
  return {
    v: 1,
    id: `cart_${crypto.randomBytes(6).toString("hex")}`,
    lines: [],
    fulfillmentMethod: "delivery",
    pickupStudioSlug: null,
    discountCode: null,
  };
}

function writeCartCookie(
  req: Request,
  res: Response,
  payload: CartCookiePayload
): void {
  const signed = signPayload(payload);
  appendCrossSiteCookie(res, req, CART_COOKIE_NAME, signed, {
    httpOnly: true,
    maxAgeSeconds: CART_COOKIE_MAX_AGE,
  });
}

function findFixtureVariant(
  variantId: string
): { product: StorefrontProduct; variant: StorefrontVariant } | null {
  for (const product of FIXTURE_PRODUCTS) {
    const variant = product.variants.find(v => v.id === variantId);
    if (variant) return { product, variant };
  }
  return null;
}

function buildFixtureCartResponse(state: CartCookiePayload): StorefrontCart {
  const lines: CartLineItem[] = [];
  for (const entry of state.lines) {
    const found = findFixtureVariant(entry.variantId);
    if (!found) continue;
    const qty = Math.min(20, Math.max(1, entry.quantity));
    lines.push({
      lineId: `line_${found.variant.sku}`,
      variantId: found.variant.id,
      productHandle: found.product.handle,
      productTitle: found.product.title,
      variantTitle: found.variant.title,
      sku: found.variant.sku,
      imageUrl: found.product.imageUrl,
      unitPriceCents: found.variant.priceCents,
      quantity: qty,
      lineTotalCents: found.variant.priceCents * qty,
      availableForSale: found.variant.availableForSale,
      pickupStudios: found.variant.pickupStudios,
    });
  }

  const totals = computeCartTotals(lines, {
    discountCode: normalizePromoCode(state.discountCode),
    fulfillmentMethod: state.fulfillmentMethod,
    pickupStudioSlug: state.pickupStudioSlug,
    currencyCode: "EUR",
  });

  return {
    id: state.id,
    mode: "fixture_preview",
    lines,
    totals,
    checkoutUrl: null,
    updatedAt: new Date().toISOString(),
  };
}

export function buildLiveCartResponse(
  shopifyCart: any,
  state: CartCookiePayload,
  fallbackCurrency = "SGD"
): StorefrontCart {
  const rawNodes: any[] = shopifyCart?.lines?.nodes ?? [];
  const lines: CartLineItem[] = rawNodes.map((node: any) => {
    const m = node.merchandise ?? {};
    const handle = String(m.product?.handle || "");
    const sku = String(m.sku || "");
    const enrichment = FIXTURE_PRODUCT_BY_HANDLE.get(handle);
    const matchedVariant = enrichment?.variants.find(
      v => v.sku === sku || v.title === m.title
    );
    const unitCents = parseMoneyToCents(m.price?.amount);
    const qty = Math.max(1, Number(node.quantity || 1));
    return {
      lineId: String(node.id),
      variantId: String(m.id),
      productHandle: handle,
      productTitle: String(m.product?.title || "Piece"),
      variantTitle: String(m.title || "Default"),
      sku,
      imageUrl:
        m.image?.url ||
        m.product?.featuredImage?.url ||
        enrichment?.imageUrl ||
        FIXTURE_PRODUCTS[0].imageUrl,
      unitPriceCents: unitCents,
      quantity: qty,
      lineTotalCents: unitCents * qty,
      availableForSale: Boolean(m.availableForSale),
      pickupStudios: matchedVariant?.pickupStudios ?? [
        "zurich-talstrasse",
        "copenhagen-bredgade",
      ],
    };
  });

  const currencyCode = String(
    shopifyCart?.cost?.totalAmount?.currencyCode ||
      shopifyCart?.cost?.subtotalAmount?.currencyCode ||
      rawNodes[0]?.merchandise?.price?.currencyCode ||
      fallbackCurrency ||
      "SGD"
  ).toUpperCase();

  const applicableCodes = (shopifyCart?.discountCodes ?? []).filter(
    (d: any) => d && d.applicable === true && typeof d.code === "string"
  );
  const liveDiscountCode = applicableCodes[0]?.code
    ? String(applicableCodes[0].code).toUpperCase()
    : null;

  const cartLevelDiscountCents = (shopifyCart?.discountAllocations ?? []).reduce(
    (sum: number, alloc: any) =>
      sum + parseMoneyToCents(alloc?.discountedAmount?.amount),
    0
  );
  const lineLevelDiscountCents = rawNodes.reduce(
    (sum: number, node: any) =>
      sum +
      (node?.discountAllocations ?? []).reduce(
        (inner: number, alloc: any) =>
          inner + parseMoneyToCents(alloc?.discountedAmount?.amount),
        0
      ),
    0
  );
  const liveDiscountCents = cartLevelDiscountCents + lineLevelDiscountCents;

  const totals = computeCartTotals(lines, {
    fulfillmentMethod: state.fulfillmentMethod,
    pickupStudioSlug: state.pickupStudioSlug,
    currencyCode,
    liveDiscountCode,
    liveDiscountCents,
  });

  return {
    id: String(shopifyCart?.id || state.id),
    mode: "live",
    lines,
    totals,
    checkoutUrl: shopifyCart?.checkoutUrl || null,
    updatedAt: new Date().toISOString(),
  };
}

function buildEmptyLiveCartResponse(
  state: CartCookiePayload,
  currencyCode: string
): StorefrontCart {
  return {
    id: state.id,
    mode: "live",
    lines: [],
    totals: computeCartTotals([], {
      fulfillmentMethod: state.fulfillmentMethod,
      pickupStudioSlug: state.pickupStudioSlug,
      currencyCode,
      liveDiscountCode: null,
      liveDiscountCents: 0,
    }),
    checkoutUrl: null,
    updatedAt: new Date().toISOString(),
  };
}

export class ShopifyStorefrontAdapter {
  getStatus(): ShopifyConnectionStatus {
    return getShopifyConnectionStatus();
  }

  private async getLiveStoreCurrency(): Promise<string> {
    const status = this.getStatus();
    if (status.mode !== "live" || !status.storeDomain) return "EUR";

    if (
      cachedStoreCurrency &&
      cachedStoreCurrency.storeDomain === status.storeDomain &&
      cachedStoreCurrency.expiresAt > Date.now()
    ) {
      return cachedStoreCurrency.data;
    }

    if (
      cachedLiveProducts &&
      cachedLiveProducts.storeDomain === status.storeDomain &&
      cachedLiveProducts.data[0]?.currencyCode
    ) {
      return cachedLiveProducts.data[0].currencyCode;
    }

    try {
      const data = await shopifyStorefrontFetch<{
        shop?: { paymentSettings?: { currencyCode?: string } };
      }>(LIVE_SHOP_CURRENCY_QUERY);
      const code = String(
        data.shop?.paymentSettings?.currencyCode || "SGD"
      ).toUpperCase();
      cachedStoreCurrency = {
        storeDomain: status.storeDomain,
        expiresAt: Date.now() + 60_000,
        data: code,
      };
      return code;
    } catch {
      return "SGD";
    }
  }

  async getCollections(
    preferredOrder?: string[]
  ): Promise<StorefrontCollection[]> {
    const status = this.getStatus();
    let list: StorefrontCollection[] = [...FIXTURE_COLLECTIONS];

    if (status.mode === "live" && status.storeDomain) {
      if (
        cachedLiveCollections &&
        cachedLiveCollections.storeDomain === status.storeDomain &&
        cachedLiveCollections.expiresAt > Date.now()
      ) {
        list = [...cachedLiveCollections.data];
      } else {
        try {
          const data = await shopifyStorefrontFetch<{
            collections: { nodes: any[] };
          }>(LIVE_COLLECTIONS_QUERY, { first: 20 });
          const rawNodes = data.collections?.nodes ?? [];
          if (rawNodes.length > 0) {
            const curated = rawNodes.filter(c => c.handle !== "frontpage");
            const effectiveNodes = curated.length > 0 ? curated : rawNodes;
            list = effectiveNodes.map(c => {
              const handle = String(c.handle);
              const enrichment = FIXTURE_COLLECTION_BY_HANDLE.get(handle);
              return {
                id: String(c.id),
                handle,
                title: String(c.title),
                subtitle: enrichment?.subtitle || "Curated Shopify Collection",
                description: c.description || enrichment?.description || "",
                heroImageUrl:
                  c.image?.url ||
                  enrichment?.heroImageUrl ||
                  FIXTURE_PRODUCTS[0].imageUrl,
                productCount: c.products?.nodes?.length ?? 0,
              };
            });
            cachedLiveCollections = {
              storeDomain: status.storeDomain,
              expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
              data: [...list],
            };
          }
        } catch (err) {
          console.warn(
            "[ShopifyAdapter] Falling back to fixture collections:",
            (err as Error).message
          );
        }
      }
    }

    if (preferredOrder && preferredOrder.length > 0) {
      const rank = new Map(preferredOrder.map((h, i) => [h, i]));
      list.sort((a, b) => {
        const ra = rank.has(a.handle) ? rank.get(a.handle)! : 999;
        const rb = rank.has(b.handle) ? rank.get(b.handle)! : 999;
        return ra - rb;
      });
    }

    return list;
  }

  async getCollectionByHandle(
    handle: string
  ): Promise<StorefrontCollection | null> {
    const all = await this.getCollections();
    return all.find(c => c.handle === handle) ?? null;
  }

  async getProducts(filters?: {
    collectionHandle?: string;
    query?: string;
    studioSlug?: string;
    size?: string;
    inStockOnly?: boolean;
  }): Promise<StorefrontProduct[]> {
    const status = this.getStatus();
    let list: StorefrontProduct[] = [...FIXTURE_PRODUCTS];

    if (status.mode === "live" && status.storeDomain) {
      if (
        !filters?.query &&
        cachedLiveProducts &&
        cachedLiveProducts.storeDomain === status.storeDomain &&
        cachedLiveProducts.expiresAt > Date.now()
      ) {
        list = [...cachedLiveProducts.data];
      } else {
        try {
          const data = await shopifyStorefrontFetch<{
            products: { nodes: any[] };
          }>(LIVE_PRODUCTS_QUERY, {
            first: 50,
            query: filters?.query || null,
          });
          if (data.products?.nodes?.length) {
            list = data.products.nodes.map(mapShopifyProduct);
            if (!filters?.query) {
              cachedLiveProducts = {
                storeDomain: status.storeDomain,
                expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
                data: [...list],
              };
              if (list[0]?.currencyCode) {
                cachedStoreCurrency = {
                  storeDomain: status.storeDomain,
                  expiresAt: Date.now() + 60_000,
                  data: list[0].currencyCode,
                };
              }
            }
          } else if (filters?.query) {
            list = [];
          }
        } catch (err) {
          console.warn(
            "[ShopifyAdapter] Falling back to fixture products:",
            (err as Error).message
          );
        }
      }
    }

    if (filters?.collectionHandle && filters.collectionHandle !== "all") {
      list = list.filter(p => p.collectionHandle === filters.collectionHandle);
    }

    if (filters?.query && filters.query.trim().length > 0) {
      const q = filters.query.trim().toLowerCase();
      list = list.filter(
        p =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.collectionTitle.toLowerCase().includes(q) ||
          p.variants.some(v => v.sku.toLowerCase().includes(q))
      );
    }

    if (filters?.studioSlug && filters.studioSlug !== "all") {
      list = list.filter(p =>
        p.variants.some(
          v => v.availableForSale && v.pickupStudios.includes(filters.studioSlug!)
        )
      );
    }

    if (filters?.size && filters.size !== "all") {
      list = list.filter(p =>
        p.variants.some(v => v.size.toLowerCase() === filters.size!.toLowerCase())
      );
    }

    if (filters?.inStockOnly) {
      list = list.filter(p => p.variants.some(v => v.availableForSale));
    }

    return list;
  }

  async getProductByHandle(handle: string): Promise<StorefrontProduct | null> {
    const all = await this.getProducts();
    return all.find(p => p.handle === handle) ?? null;
  }

  async predictiveSearch(query: string): Promise<{
    products: StorefrontProduct[];
    collections: StorefrontCollection[];
  }> {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        products: (await this.getProducts()).slice(0, 4),
        collections: (await this.getCollections()).slice(0, 4),
      };
    }
    const [allProducts, collections] = await Promise.all([
      this.getProducts(),
      this.getCollections(),
    ]);
    const matchedProducts = allProducts.filter(
      p =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.collectionTitle.toLowerCase().includes(q) ||
        p.variants.some(v => v.sku.toLowerCase().includes(q))
    );
    return {
      products: matchedProducts.slice(0, 6),
      collections: collections.filter(
        c =>
          c.title.toLowerCase().includes(q) ||
          c.subtitle.toLowerCase().includes(q)
      ),
    };
  }

  async getCart(req: Request, res: Response): Promise<StorefrontCart> {
    const state = readCartCookie(req);
    const status = this.getStatus();

    if (status.mode === "live") {
      const currency = await this.getLiveStoreCurrency();
      if (!state.shopifyCartId) {
        return buildEmptyLiveCartResponse(state, currency);
      }
      try {
        const data = await shopifyStorefrontFetch<{ cart: any }>(
          LIVE_CART_QUERY,
          { cartId: state.shopifyCartId }
        );
        if (data.cart) {
          return buildLiveCartResponse(data.cart, state, currency);
        }
        // Expired or completed Shopify cart: clear stale reference cleanly
        state.shopifyCartId = undefined;
        state.discountCode = null;
        writeCartCookie(req, res, state);
        return buildEmptyLiveCartResponse(state, currency);
      } catch (err) {
        console.warn(
          "[ShopifyAdapter] cartQuery failed:",
          (err as Error).message
        );
        return buildEmptyLiveCartResponse(state, currency);
      }
    }

    return buildFixtureCartResponse(state);
  }

  async addCartLine(
    req: Request,
    res: Response,
    variantId: string,
    quantity: number
  ): Promise<StorefrontCart> {
    const qty = Math.min(10, Math.max(1, Math.floor(quantity)));
    const state = readCartCookie(req);
    const status = this.getStatus();

    if (status.mode === "live") {
      const currency = await this.getLiveStoreCurrency();
      const attributes = buildCartAttributes(state);

      if (state.shopifyCartId) {
        const added = await shopifyStorefrontFetch<{ cartLinesAdd: any }>(
          LIVE_CART_LINES_ADD,
          {
            cartId: state.shopifyCartId,
            lines: [{ merchandiseId: variantId, quantity: qty }],
          }
        );
        const userErrors: Array<{ message: string }> =
          added.cartLinesAdd?.userErrors ?? [];
        const cart = added.cartLinesAdd?.cart;
        if (cart && userErrors.length === 0) {
          writeCartCookie(req, res, state);
          return buildLiveCartResponse(cart, state, currency);
        }
        if (
          userErrors.length > 0 &&
          !userErrors.some(e => /does not exist|not found|expired/i.test(e.message))
        ) {
          throw new Error(userErrors.map(e => e.message).join("; "));
        }
        // Cart expired on Shopify — recreate cleanly below
        state.shopifyCartId = undefined;
      }

      const created = await shopifyStorefrontFetch<{ cartCreate: any }>(
        LIVE_CART_CREATE,
        {
          lines: [{ merchandiseId: variantId, quantity: qty }],
          discountCodes: state.discountCode ? [state.discountCode] : [],
          attributes,
        }
      );
      const userErrors: Array<{ message: string }> =
        created.cartCreate?.userErrors ?? [];
      if (userErrors.length > 0) {
        throw new Error(userErrors.map(e => e.message).join("; "));
      }
      const cart = created.cartCreate?.cart;
      if (!cart?.id) {
        throw new Error("Shopify cartCreate returned no cart");
      }
      state.shopifyCartId = String(cart.id);
      writeCartCookie(req, res, state);
      return buildLiveCartResponse(cart, state, currency);
    }

    const found = findFixtureVariant(variantId);
    if (!found) {
      throw new Error("Variant not found in catalog");
    }
    if (!found.variant.availableForSale) {
      throw new Error("Selected variant is currently unavailable");
    }

    const existing = state.lines.find(l => l.variantId === variantId);
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + qty);
    } else if (state.lines.length < MAX_CART_LINES) {
      state.lines.push({ variantId, quantity: qty });
    }

    writeCartCookie(req, res, state);
    return buildFixtureCartResponse(state);
  }

  async updateCartLine(
    req: Request,
    res: Response,
    lineId: string,
    variantId: string,
    quantity: number
  ): Promise<StorefrontCart> {
    const qty = Math.min(20, Math.max(0, Math.floor(quantity)));
    const state = readCartCookie(req);
    const status = this.getStatus();

    if (status.mode === "live") {
      const currency = await this.getLiveStoreCurrency();
      if (!state.shopifyCartId) {
        return buildEmptyLiveCartResponse(state, currency);
      }
      if (qty === 0) {
        const removed = await shopifyStorefrontFetch<{ cartLinesRemove: any }>(
          LIVE_CART_LINES_REMOVE,
          { cartId: state.shopifyCartId, lineIds: [lineId] }
        );
        const userErrors: Array<{ message: string }> =
          removed.cartLinesRemove?.userErrors ?? [];
        if (userErrors.length > 0) {
          throw new Error(userErrors.map(e => e.message).join("; "));
        }
        if (removed.cartLinesRemove?.cart) {
          writeCartCookie(req, res, state);
          return buildLiveCartResponse(
            removed.cartLinesRemove.cart,
            state,
            currency
          );
        }
      } else {
        const updated = await shopifyStorefrontFetch<{ cartLinesUpdate: any }>(
          LIVE_CART_LINES_UPDATE,
          {
            cartId: state.shopifyCartId,
            lines: [{ id: lineId, quantity: qty }],
          }
        );
        const userErrors: Array<{ message: string }> =
          updated.cartLinesUpdate?.userErrors ?? [];
        if (userErrors.length > 0) {
          throw new Error(userErrors.map(e => e.message).join("; "));
        }
        if (updated.cartLinesUpdate?.cart) {
          writeCartCookie(req, res, state);
          return buildLiveCartResponse(
            updated.cartLinesUpdate.cart,
            state,
            currency
          );
        }
      }
      return buildEmptyLiveCartResponse(state, currency);
    }

    if (qty <= 0) {
      state.lines = state.lines.filter(l => l.variantId !== variantId);
    } else {
      const target = state.lines.find(l => l.variantId === variantId);
      if (target) {
        target.quantity = qty;
      }
    }

    writeCartCookie(req, res, state);
    return buildFixtureCartResponse(state);
  }

  async removeCartLine(
    req: Request,
    res: Response,
    lineId: string,
    variantId: string
  ): Promise<StorefrontCart> {
    return this.updateCartLine(req, res, lineId, variantId, 0);
  }

  async updateCartPreferences(
    req: Request,
    res: Response,
    prefs: {
      fulfillmentMethod?: FulfillmentMethod;
      pickupStudioSlug?: string | null;
      discountCode?: string | null;
    }
  ): Promise<StorefrontCart> {
    const state = readCartCookie(req);
    const status = this.getStatus();

    const fulfillmentChanged =
      prefs.fulfillmentMethod !== undefined ||
      prefs.pickupStudioSlug !== undefined;
    const discountChanged = prefs.discountCode !== undefined;

    if (prefs.fulfillmentMethod) {
      state.fulfillmentMethod = prefs.fulfillmentMethod;
      if (prefs.fulfillmentMethod === "pickup" && !state.pickupStudioSlug) {
        state.pickupStudioSlug = prefs.pickupStudioSlug || "zurich-talstrasse";
      }
    }
    if (prefs.pickupStudioSlug !== undefined) {
      state.pickupStudioSlug = prefs.pickupStudioSlug;
    }
    const rawDiscount = prefs.discountCode;
    if (rawDiscount !== undefined) {
      if (rawDiscount === null || rawDiscount.trim() === "") {
        state.discountCode = null;
      } else if (status.mode === "live") {
        state.discountCode = sanitizePromoInput(rawDiscount);
      } else {
        state.discountCode = normalizePromoCode(rawDiscount);
      }
    }

    if (status.mode === "live") {
      const currency = await this.getLiveStoreCurrency();
      if (!state.shopifyCartId) {
        writeCartCookie(req, res, state);
        return buildEmptyLiveCartResponse(state, currency);
      }

      let latestCart: any = null;

      if (discountChanged) {
        const discountResp = await shopifyStorefrontFetch<{
          cartDiscountCodesUpdate: any;
        }>(LIVE_CART_DISCOUNT_UPDATE, {
          cartId: state.shopifyCartId,
          discountCodes: state.discountCode ? [state.discountCode] : [],
        });
        latestCart = discountResp.cartDiscountCodesUpdate?.cart ?? latestCart;
        // Reflect Shopify's authoritative applicability decision back into cookie
        const applicable = (latestCart?.discountCodes ?? []).find(
          (d: any) => d?.applicable === true
        );
        state.discountCode = applicable?.code
          ? String(applicable.code).toUpperCase()
          : null;
      }

      if (fulfillmentChanged) {
        const attrResp = await shopifyStorefrontFetch<{
          cartAttributesUpdate: any;
        }>(LIVE_CART_ATTRS_UPDATE, {
          cartId: state.shopifyCartId,
          attributes: buildCartAttributes(state),
        });
        latestCart = attrResp.cartAttributesUpdate?.cart ?? latestCart;
      }

      if (!latestCart) {
        const data = await shopifyStorefrontFetch<{ cart: any }>(
          LIVE_CART_QUERY,
          { cartId: state.shopifyCartId }
        );
        latestCart = data.cart;
      }

      writeCartCookie(req, res, state);
      if (latestCart) {
        return buildLiveCartResponse(latestCart, state, currency);
      }
      return buildEmptyLiveCartResponse(state, currency);
    }

    writeCartCookie(req, res, state);
    return buildFixtureCartResponse(state);
  }

  async clearCart(req: Request, res: Response): Promise<StorefrontCart> {
    const state = readCartCookie(req);
    state.lines = [];
    state.discountCode = null;
    state.shopifyCartId = undefined;
    writeCartCookie(req, res, state);
    const status = this.getStatus();
    if (status.mode === "live") {
      const currency = await this.getLiveStoreCurrency();
      return buildEmptyLiveCartResponse(state, currency);
    }
    return buildFixtureCartResponse(state);
  }
}

export const shopifyAdapter = new ShopifyStorefrontAdapter();
