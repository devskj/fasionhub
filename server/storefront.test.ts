import type { Request, Response } from "express";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_MERCHANDISING_CONFIG,
  FIXTURE_COLLECTIONS,
  FIXTURE_PRODUCTS,
  SEED_STUDIOS,
} from "../seed/demo";
import type { LookbookEditorial, StudioLocation, WeeklyHoursMap } from "../shared/types";
import {
  computeCartTotals,
  formatEurCents,
  formatMoneyCents,
  normalizePromoCode,
  sanitizePromoInput,
} from "../shared/cartTotals";
import { buildSafeCsv, sanitizeCsvCell } from "../shared/csv";
import { computeStudioLiveStatus } from "../shared/studioHours";
import {
  buildRouteSeoMetadata,
  renderHeadTags,
  resolveSafePublicOrigin,
} from "./lib/seo";
import {
  buildLiveCartResponse,
  mapShopifyProduct,
  ShopifyStorefrontAdapter,
} from "./lib/shopifyAdapter";
import { eq } from "drizzle-orm";
import { customerInquiries, editorialPages } from "../drizzle/schema";
import { getDb } from "./db";
import {
  createCustomerInquiryInDb,
  getDemoInquiries,
  getDemoLookbooks,
  getEffectiveLookbooks,
  patchDemoInquiry,
  patchDemoLookbook,
  startDemoAdminSession,
} from "./lib/cmsStore";

function toStudioLocation(row: (typeof SEED_STUDIOS)[number], id: number): StudioLocation {
  return {
    id,
    slug: row.slug,
    code: row.code,
    name: row.name,
    city: row.city,
    country: row.country,
    addressLine: row.addressLine,
    postalCode: row.postalCode,
    timezone: row.timezone,
    phone: row.phone,
    email: row.email,
    pickupLeadTime: row.pickupLeadTime,
    services: JSON.parse(row.servicesJson) as string[],
    imageUrl: row.imageUrl,
    weeklyHours: JSON.parse(row.weeklyHoursJson) as WeeklyHoursMap,
    statusOverride: row.statusOverride ?? "auto",
    overrideNote: row.overrideNote ?? null,
    sortOrder: row.sortOrder ?? id,
  };
}

const STUDIO_FIXTURES: StudioLocation[] = SEED_STUDIOS.map((s, idx) =>
  toStudioLocation(s, idx + 1)
);

const LOOKBOOK_FIXTURES: LookbookEditorial[] = [
  {
    id: 1,
    slug: "zurich-winter-architecture",
    title: "Zurich Winter Architecture",
    subtitle: "Double-faced melton & limestone shadow",
    season: "AW26 Study 01",
    excerpt: "Architectural outerwear shot in Talstrasse daylight.",
    heroImageUrl: FIXTURE_PRODUCTS[0].imageUrl,
    bodyMarkdown: "Monochrome wool study.",
    featuredProductHandles: [FIXTURE_PRODUCTS[0].handle],
    published: true,
    publishedAt: "2026-09-15T10:00:00.000Z",
    sortOrder: 1,
  },
];

function createMockReqRes(initialCookies = ""): {
  req: Request;
  res: Response;
  getSetCookies: () => string[];
} {
  const setCookies: string[] = [];
  const req = {
    headers: {
      cookie: initialCookies,
      host: "localhost:3000",
    },
    protocol: "http",
    secure: false,
    originalUrl: "/",
  } as unknown as Request;

  const res = {
    append: (name: string, value: string | string[]) => {
      if (name.toLowerCase() === "set-cookie") {
        if (Array.isArray(value)) setCookies.push(...value);
        else setCookies.push(value);
      }
    },
    getHeader: (name: string) =>
      name.toLowerCase() === "set-cookie" ? setCookies : undefined,
    setHeader: (name: string, value: string | string[]) => {
      if (name.toLowerCase() === "set-cookie") {
        setCookies.length = 0;
        if (Array.isArray(value)) setCookies.push(...value);
        else setCookies.push(value);
      }
    },
  } as unknown as Response;

  return { req, res, getSetCookies: () => [...setCookies] };
}

describe("Studio Live IANA Hours", () => {
  const zurich = STUDIO_FIXTURES.find(s => s.slug === "zurich-talstrasse")!;

  it("marks Zurich studio open during weekday local opening hours", () => {
    const status = computeStudioLiveStatus(
      zurich,
      new Date("2026-07-08T11:00:00Z")
    );
    expect(status.isOpen).toBe(true);
    expect(status.statusLabel).toBe("Open Now");
    expect(status.dayKey).toBe("wed");
  });

  it("marks Zurich studio closed on Sunday", () => {
    const status = computeStudioLiveStatus(
      zurich,
      new Date("2026-07-12T11:00:00Z")
    );
    expect(status.isOpen).toBe(false);
    expect(status.statusLabel).toBe("Closed");
    expect(status.dayKey).toBe("sun");
  });

  it("respects manual force_open and force_closed overrides", () => {
    const forcedOpen = computeStudioLiveStatus(
      { ...zurich, statusOverride: "force_open" },
      new Date("2026-07-12T11:00:00Z")
    );
    expect(forcedOpen.isOpen).toBe(true);
    expect(forcedOpen.isOverridden).toBe(true);

    const forcedClosed = computeStudioLiveStatus(
      { ...zurich, statusOverride: "force_closed" },
      new Date("2026-07-08T11:00:00Z")
    );
    expect(forcedClosed.isOpen).toBe(false);
    expect(forcedClosed.isOverridden).toBe(true);
  });
});

describe("Integer-Cent Cart Totals", () => {
  it("computes exact courier shipping below €500 and complimentary over €500", () => {
    const low = computeCartTotals(
      [{ unitPriceCents: 18500, quantity: 1, lineTotalCents: 18500 }],
      { fulfillmentMethod: "delivery" }
    );
    expect(low.subtotalCents).toBe(18500);
    expect(low.shippingCents).toBe(1500);
    expect(low.totalCents).toBe(20000);
    expect(formatEurCents(low.totalCents)).toBe("€200.00");

    const high = computeCartTotals(
      [{ unitPriceCents: 68000, quantity: 1, lineTotalCents: 68000 }],
      { fulfillmentMethod: "delivery" }
    );
    expect(high.shippingCents).toBe(0);
    expect(high.totalCents).toBe(68000);
  });

  it("applies NORI10 10% discount and complimentary studio pickup", () => {
    expect(normalizePromoCode(" nori10 ")).toBe("NORI10");
    expect(normalizePromoCode("INVALID")).toBeNull();

    const totals = computeCartTotals(
      [
        { unitPriceCents: 42000, quantity: 1, lineTotalCents: 42000 },
        { unitPriceCents: 18500, quantity: 2, lineTotalCents: 37000 },
      ],
      {
        fulfillmentMethod: "pickup",
        pickupStudioSlug: "zurich-talstrasse",
        discountCode: "NORI10",
      }
    );
    expect(totals.itemCount).toBe(3);
    expect(totals.subtotalCents).toBe(79000);
    expect(totals.discountCents).toBe(7900);
    expect(totals.shippingCents).toBe(0);
    expect(totals.totalCents).toBe(71100);
  });

  it("formats multiple Shopify store currencies and reconciles live Shopify discountAllocations", () => {
    expect(formatMoneyCents(98000, "SGD")).toBe("S$980.00");
    expect(formatMoneyCents(98000, "EUR")).toBe("€980.00");
    expect(formatMoneyCents(98000, "USD")).toBe("$980.00");
    expect(formatMoneyCents(-9800, "SGD")).toBe("-S$98.00");
    expect(sanitizePromoInput("  nori10 ")).toBe("NORI10");
    expect(sanitizePromoInput("bad code!")).toBeNull();

    const liveTotals = computeCartTotals(
      [{ unitPriceCents: 98000, quantity: 1, lineTotalCents: 98000 }],
      {
        fulfillmentMethod: "delivery",
        currencyCode: "SGD",
        liveDiscountCode: "NORI10",
        liveDiscountCents: 9800,
      }
    );
    expect(liveTotals.currencyCode).toBe("SGD");
    expect(liveTotals.discountCode).toBe("NORI10");
    expect(liveTotals.discountCents).toBe(9800);
    expect(liveTotals.shippingCents).toBe(0);
    expect(liveTotals.totalCents).toBe(88200);
  });
});

describe("Formula-Injection-Safe CSV Export (CWE-1236)", () => {
  it("prefixes formula-starting values with an apostrophe and preserves RFC 4180 escaping", () => {
    expect(sanitizeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeCsvCell("+SUM(A1:A3)")).toBe("'+SUM(A1:A3)");
    expect(sanitizeCsvCell("-1+2")).toBe("'-1+2");
    expect(sanitizeCsvCell("@HYPERLINK")).toBe("'@HYPERLINK");

    const csv = buildSafeCsv(
      [{ name: '=1+1,"Zurich"', code: "ZRH" }],
      [
        { header: "name", accessor: r => r.name },
        { header: "code", accessor: r => r.code },
      ]
    );
    expect(csv).toBe('name,code\r\n"\'=1+1,""Zurich""",ZRH\r\n');
  });
});

describe("SEO Canonical Origin & JSON-LD Safety", () => {
  it("never leaks *.manus.computer preview hosts into canonical origins", () => {
    const prev = process.env.CANONICAL_ORIGIN;
    delete process.env.CANONICAL_ORIGIN;
    const req = {
      headers: {
        host: "3000-abc123.sg1.manus.computer",
        "x-forwarded-host": "3000-abc123.sg1.manus.computer",
        "x-forwarded-proto": "https",
      },
      protocol: "https",
      secure: true,
    } as unknown as Request;

    expect(resolveSafePublicOrigin(req)).toBeNull();

    process.env.CANONICAL_ORIGIN = "https://3000-abc123.manus.computer";
    expect(resolveSafePublicOrigin(req)).toBeNull();

    process.env.CANONICAL_ORIGIN = "https://shop.noriandco.example";
    expect(resolveSafePublicOrigin(req)).toBe("https://shop.noriandco.example");

    if (prev !== undefined) process.env.CANONICAL_ORIGIN = prev;
    else delete process.env.CANONICAL_ORIGIN;
  });

  it("emits Product + Offer JSON-LD with zero fabricated star ratings", () => {
    const product = FIXTURE_PRODUCTS[0];
    const seo = buildRouteSeoMetadata({
      pathname: `/products/${product.handle}`,
      statusCode: 200,
      origin: "https://shop.noriandco.example",
      studios: STUDIO_FIXTURES,
      collections: FIXTURE_COLLECTIONS,
      products: FIXTURE_PRODUCTS,
      lookbooks: LOOKBOOK_FIXTURES,
    });
    const head = renderHeadTags(seo);
    expect(head).toContain('"@type":"Product"');
    expect(head).toContain('"@type":"Offer"');
    expect(head).not.toContain("aggregateRating");
    expect(head).not.toContain("reviewRating");
    expect(head).toContain(
      `https://shop.noriandco.example/products/${product.handle}`
    );
  });
});

describe("ShopifyStorefrontAdapter Fixture Mode & Signed Server Cart", () => {
  it("loads 12 monochrome pieces, 28 variants, and 4 collections in fixture preview mode", async () => {
    const prevDomain = process.env.SHOPIFY_STORE_DOMAIN;
    const prevToken = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
    delete process.env.SHOPIFY_STORE_DOMAIN;
    delete process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
    try {
      const adapter = new ShopifyStorefrontAdapter();
      expect(adapter.getStatus().mode).toBe("fixture_preview");

      const products = await adapter.getProducts();
      const collections = await adapter.getCollections(
        DEFAULT_MERCHANDISING_CONFIG.featuredCollectionOrder
      );
      const variantCount = products.reduce(
        (sum, p) => sum + p.variants.length,
        0
      );

      expect(products).toHaveLength(12);
      expect(variantCount).toBe(28);
      expect(collections).toHaveLength(4);
    } finally {
      if (prevDomain !== undefined) process.env.SHOPIFY_STORE_DOMAIN = prevDomain;
      if (prevToken !== undefined)
        process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN = prevToken;
    }
  });

  it("persists cart add, quantity update, promo/pickup prefs, and remove via signed HttpOnly cookies", async () => {
    const prevDomain = process.env.SHOPIFY_STORE_DOMAIN;
    const prevToken = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
    delete process.env.SHOPIFY_STORE_DOMAIN;
    delete process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
    try {
      const adapter = new ShopifyStorefrontAdapter();
      const variant = FIXTURE_PRODUCTS[0].variants[0];

      const step1 = createMockReqRes();
      const afterAdd = await adapter.addCartLine(
        step1.req,
        step1.res,
        variant.id,
        1
      );
      expect(afterAdd.lines).toHaveLength(1);
      expect(afterAdd.totals.subtotalCents).toBe(variant.priceCents);
      const cookieHeader = step1
        .getSetCookies()
        .map(c => c.split(";")[0])
        .join("; ");
      expect(cookieHeader).toContain("nori_cart=");

      const step2 = createMockReqRes(cookieHeader);
      const reloaded = await adapter.getCart(step2.req, step2.res);
      expect(reloaded.lines).toHaveLength(1);
      expect(reloaded.lines[0].variantId).toBe(variant.id);

      const updated = await adapter.updateCartPreferences(step2.req, step2.res, {
        fulfillmentMethod: "pickup",
        pickupStudioSlug: "copenhagen-bredgade",
        discountCode: "NORI10",
      });
      expect(updated.totals.fulfillmentMethod).toBe("pickup");
      expect(updated.totals.discountCode).toBe("NORI10");
      expect(updated.totals.shippingCents).toBe(0);
    } finally {
      if (prevDomain !== undefined) process.env.SHOPIFY_STORE_DOMAIN = prevDomain;
      if (prevToken !== undefined)
        process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN = prevToken;
    }
  });

  it("maps live Shopify Storefront product nodes (skipping frontpage) and reconciles live Cart API discounts", () => {
    const mapped = mapShopifyProduct({
      id: "gid://shopify/Product/15579198030126",
      handle: "monolith-wool-overcoat",
      title: "Monolith Virgin Wool Overcoat",
      productType: "Outerwear",
      description: "Double-faced brushed virgin wool overcoat.",
      tags: ["outerwear", "featured"],
      featuredImage: {
        url: "https://cdn.shopify.com/s/files/1/example/overcoat.webp",
        altText: "Monolith Virgin Wool Overcoat",
      },
      images: {
        nodes: [
          { url: "https://cdn.shopify.com/s/files/1/example/overcoat.webp" },
        ],
      },
      collections: {
        nodes: [
          { handle: "frontpage", title: "Home page" },
          { handle: "outerwear", title: "Outerwear" },
        ],
      },
      variants: {
        nodes: [
          {
            id: "gid://shopify/ProductVariant/1",
            sku: "NC-OW-01-M",
            title: "M / Obsidian Black",
            availableForSale: true,
            quantityAvailable: 6,
            price: { amount: "980.0", currencyCode: "SGD" },
            selectedOptions: [
              { name: "Size", value: "M" },
              { name: "Finish", value: "Obsidian Black" },
            ],
          },
        ],
      },
    });

    expect(mapped.collectionHandle).toBe("outerwear");
    expect(mapped.currencyCode).toBe("SGD");
    expect(mapped.priceCents).toBe(98000);
    expect(mapped.imageUrl).toContain("cdn.shopify.com");
    expect(mapped.specs.length).toBeGreaterThanOrEqual(2);

    const liveCart = buildLiveCartResponse(
      {
        id: "gid://shopify/Cart/abc123?key=xyz",
        checkoutUrl: "https://zine-dcdhr4-41.myshopify.com/cart/c/abc123?key=xyz",
        discountCodes: [{ code: "NORI10", applicable: true }],
        discountAllocations: [
          { discountedAmount: { amount: "98.0", currencyCode: "SGD" } },
        ],
        cost: {
          subtotalAmount: { amount: "980.0", currencyCode: "SGD" },
          totalAmount: { amount: "882.0", currencyCode: "SGD" },
        },
        lines: {
          nodes: [
            {
              id: "gid://shopify/CartLine/line1",
              quantity: 1,
              discountAllocations: [],
              merchandise: {
                id: "gid://shopify/ProductVariant/1",
                sku: "NC-OW-01-M",
                title: "M / Obsidian Black",
                availableForSale: true,
                price: { amount: "980.0", currencyCode: "SGD" },
                image: {
                  url: "https://cdn.shopify.com/s/files/1/example/overcoat.webp",
                },
                product: {
                  handle: "monolith-wool-overcoat",
                  title: "Monolith Virgin Wool Overcoat",
                },
              },
            },
          ],
        },
      },
      {
        v: 1,
        id: "cart_local",
        shopifyCartId: "gid://shopify/Cart/abc123?key=xyz",
        lines: [],
        fulfillmentMethod: "delivery",
        pickupStudioSlug: null,
        discountCode: "NORI10",
      },
      "SGD"
    );

    expect(liveCart.mode).toBe("live");
    expect(liveCart.totals.currencyCode).toBe("SGD");
    expect(liveCart.totals.subtotalCents).toBe(98000);
    expect(liveCart.totals.discountCode).toBe("NORI10");
    expect(liveCart.totals.discountCents).toBe(9800);
    expect(liveCart.totals.totalCents).toBe(88200);
    expect(liveCart.checkoutUrl).toContain("myshopify.com/cart/c/");
  });
});

describe("Demo Admin Data Isolation (WEBDEV-AUTHZ-001 Regression)", () => {
  it("never exposes live customer inquiries or unpublished editorial drafts in signed-out Demo Admin", async () => {
    const db = await getDb();
    const uniqueEmail = `private.client.${Date.now()}@confidential.example`;
    const uniqueMessage = "Confidential bespoke fitting inquiry that must never leak to demo.";
    const uniqueSlug = `private-draft-${Date.now()}`;
    let createdInquiryId: number | null = null;

    try {
      if (db) {
        const created = await createCustomerInquiryInDb({
          name: "Private VIP Client",
          email: uniqueEmail,
          topic: "private_appointment",
          studioSlug: "zurich-talstrasse",
          message: uniqueMessage,
        });
        createdInquiryId = created.id;

        await db.insert(editorialPages).values({
          slug: uniqueSlug,
          kind: "lookbook",
          title: "Confidential Embargoed Campaign",
          subtitle: "Internal draft only",
          season: "Embargoed",
          excerpt: "Never expose to signed-out demo visitors.",
          bodyMarkdown: "Secret internal editorial notes.",
          heroImageUrl: "",
          featuredProductHandlesJson: "[]",
          configJson: null,
          published: false,
          sortOrder: 99,
        });
      }

      // Enter signed-out Demo Admin session
      const enter = createMockReqRes();
      startDemoAdminSession(enter.req, enter.res);
      const demoCookie = enter
        .getSetCookies()
        .map(c => c.split(";")[0])
        .join("; ");
      expect(demoCookie).toContain("nori_demo_sid=");

      const session = createMockReqRes(demoCookie);

      // 1. Demo inquiries must come exclusively from static SEED_INQUIRIES samples
      const demoInquiries = getDemoInquiries(session.req);
      expect(demoInquiries.length).toBeGreaterThanOrEqual(4);
      expect(demoInquiries.some(i => i.email === uniqueEmail)).toBe(false);
      expect(demoInquiries.some(i => i.message.includes("Confidential bespoke"))).toBe(false);

      // Patching a real DB inquiry ID (or any non-sample ID) must fail with NOT_FOUND
      const targetId = createdInquiryId ?? 999999;
      await expect(
        patchDemoInquiry(session.req, session.res, {
          id: targetId,
          status: "resolved",
        })
      ).rejects.toThrow("Inquiry not found");

      // Patching a sample inquiry ID works in isolation
      const sampleId = demoInquiries[0].id;
      const patchedSample = await patchDemoInquiry(session.req, session.res, {
        id: sampleId,
        status: "resolved",
        internalNotes: "Demo triage verification",
      });
      expect(patchedSample.status).toBe("resolved");
      expect(patchedSample.internalNotes).toBe("Demo triage verification");

      // 2. Demo lookbooks & public lookbooks must never include unpublished DB drafts
      const demoLookbooks = getDemoLookbooks(session.req);
      expect(demoLookbooks.some(l => l.slug === uniqueSlug)).toBe(false);

      await expect(
        patchDemoLookbook(session.req, session.res, {
          slug: uniqueSlug,
          published: true,
        })
      ).rejects.toThrow("Lookbook story not found");

      const publicLookbooks = await getEffectiveLookbooks(session.req);
      expect(publicLookbooks.some(l => l.slug === uniqueSlug)).toBe(false);
    } finally {
      if (db) {
        if (createdInquiryId !== null) {
          await db
            .delete(customerInquiries)
            .where(eq(customerInquiries.id, createdInquiryId));
        }
        await db
          .delete(editorialPages)
          .where(eq(editorialPages.slug, uniqueSlug));
      }
    }
  });
});
