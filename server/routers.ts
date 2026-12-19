import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import {
  createCustomerInquiryInDb,
  getDemoChangeCount,
  getDemoInquiries,
  getDemoLookbooks,
  getEffectiveLookbooks,
  getEffectiveMerchandising,
  getEffectiveStudios,
  isDemoAdminActive,
  listInquiriesFromDb,
  listLookbooksFromDb,
  listStudiosFromDb,
  patchDemoInquiry,
  patchDemoLookbook,
  patchDemoMerchandising,
  patchDemoStudio,
  resetDemoAdminSession,
  startDemoAdminSession,
  stopDemoAdminSession,
  updateInquiryInDb,
  updateLookbookInDb,
  updateMerchandisingInDb,
  updateStudioInDb,
  getMerchandisingFromDb,
} from "./lib/cmsStore";
import {
  consumeRateLimit,
  getClientIpHash,
  validateOriginAndCsrf,
} from "./lib/security";
import { shopifyAdapter } from "./lib/shopifyAdapter";

const dailyHoursSchema = z.object({
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
  closed: z.boolean(),
});

const weeklyHoursSchema = z.object({
  mon: dailyHoursSchema,
  tue: dailyHoursSchema,
  wed: dailyHoursSchema,
  thu: dailyHoursSchema,
  fri: dailyHoursSchema,
  sat: dailyHoursSchema,
  sun: dailyHoursSchema,
});

const studioUpdateSchema = z.object({
  slug: z.string().min(2).max(64),
  pickupLeadTime: z.string().min(2).max(80).optional(),
  statusOverride: z.enum(["auto", "force_open", "force_closed"]).optional(),
  overrideNote: z.string().max(240).nullable().optional(),
  weeklyHours: weeklyHoursSchema.optional(),
});

const merchandisingUpdateSchema = z.object({
  announcementEnabled: z.boolean().optional(),
  announcementText: z.string().min(1).max(240).optional(),
  announcementHref: z
    .string()
    .min(1)
    .max(120)
    .refine(val => val.startsWith("/"), "Relative path required")
    .optional(),
  heroHeadline: z.string().min(3).max(160).optional(),
  heroSubtext: z.string().min(5).max(320).optional(),
  featuredCollectionOrder: z.array(z.string().min(1).max(64)).min(1).max(10).optional(),
});

const lookbookUpdateSchema = z.object({
  slug: z.string().min(2).max(96),
  published: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(100).optional(),
});

const inquiryUpdateSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["new", "scheduled", "resolved"]).optional(),
  internalNotes: z.string().max(1000).nullable().optional(),
});

function assertCsrf(req: Parameters<typeof validateOriginAndCsrf>[0]) {
  const check = validateOriginAndCsrf(req);
  if (!check.ok) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: check.reason,
    });
  }
}

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  storefront: router({
    bootstrap: publicProcedure.query(async ({ ctx }) => {
      const [merchandising, studios, lookbooks] = await Promise.all([
        getEffectiveMerchandising(ctx.req),
        getEffectiveStudios(ctx.req),
        getEffectiveLookbooks(ctx.req),
      ]);
      const [collections, products] = await Promise.all([
        shopifyAdapter.getCollections(merchandising.featuredCollectionOrder),
        shopifyAdapter.getProducts(),
      ]);
      return {
        shopifyStatus: shopifyAdapter.getStatus(),
        merchandising,
        studios,
        collections,
        products,
        lookbooks,
      };
    }),

    shopifyStatus: publicProcedure.query(() => shopifyAdapter.getStatus()),

    collections: publicProcedure.query(async ({ ctx }) => {
      const merchandising = await getEffectiveMerchandising(ctx.req);
      return shopifyAdapter.getCollections(merchandising.featuredCollectionOrder);
    }),

    collectionByHandle: publicProcedure
      .input(z.object({ handle: z.string().min(1).max(100) }))
      .query(async ({ input }) => {
        const collection = await shopifyAdapter.getCollectionByHandle(input.handle);
        if (!collection) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Collection not found" });
        }
        const products = await shopifyAdapter.getProducts({
          collectionHandle: collection.handle,
        });
        return { collection, products };
      }),

    products: publicProcedure
      .input(
        z
          .object({
            collectionHandle: z.string().max(100).optional(),
            query: z.string().max(120).optional(),
            studioSlug: z.string().max(64).optional(),
            size: z.string().max(40).optional(),
            inStockOnly: z.boolean().optional(),
          })
          .optional()
      )
      .query(async ({ input }) => shopifyAdapter.getProducts(input)),

    productByHandle: publicProcedure
      .input(z.object({ handle: z.string().min(1).max(120) }))
      .query(async ({ input }) => {
        const product = await shopifyAdapter.getProductByHandle(input.handle);
        if (!product) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
        }
        return product;
      }),

    predictiveSearch: publicProcedure
      .input(z.object({ query: z.string().max(120) }))
      .query(async ({ input }) => shopifyAdapter.predictiveSearch(input.query)),

    studios: publicProcedure.query(async ({ ctx }) =>
      getEffectiveStudios(ctx.req)
    ),

    lookbooks: publicProcedure.query(async ({ ctx }) =>
      getEffectiveLookbooks(ctx.req)
    ),

    lookbookBySlug: publicProcedure
      .input(z.object({ slug: z.string().min(1).max(96) }))
      .query(async ({ ctx, input }) => {
        const all = await getEffectiveLookbooks(ctx.req);
        const story = all.find(l => l.slug === input.slug);
        if (!story) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Editorial story not found" });
        }
        const allProducts = await shopifyAdapter.getProducts();
        const linkedProducts = story.featuredProductHandles
          .map(h => allProducts.find(p => p.handle === h))
          .filter((p): p is NonNullable<typeof p> => Boolean(p));
        return { story, linkedProducts };
      }),
  }),

  cart: router({
    get: publicProcedure.query(async ({ ctx }) =>
      shopifyAdapter.getCart(ctx.req, ctx.res)
    ),

    addLine: publicProcedure
      .input(
        z.object({
          variantId: z.string().min(1).max(160),
          quantity: z.number().int().min(1).max(10).default(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        const limit = await consumeRateLimit(
          "cart_write",
          getClientIpHash(ctx.req),
          120,
          60_000
        );
        if (!limit.allowed) {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message: "Too many bag updates. Please pause briefly.",
          });
        }
        return shopifyAdapter.addCartLine(
          ctx.req,
          ctx.res,
          input.variantId,
          input.quantity
        );
      }),

    updateLine: publicProcedure
      .input(
        z.object({
          lineId: z.string().min(1).max(180),
          variantId: z.string().min(1).max(160),
          quantity: z.number().int().min(0).max(20),
        })
      )
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        return shopifyAdapter.updateCartLine(
          ctx.req,
          ctx.res,
          input.lineId,
          input.variantId,
          input.quantity
        );
      }),

    removeLine: publicProcedure
      .input(
        z.object({
          lineId: z.string().min(1).max(180),
          variantId: z.string().min(1).max(160),
        })
      )
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        return shopifyAdapter.removeCartLine(
          ctx.req,
          ctx.res,
          input.lineId,
          input.variantId
        );
      }),

    setPreferences: publicProcedure
      .input(
        z.object({
          fulfillmentMethod: z.enum(["delivery", "pickup"]).optional(),
          pickupStudioSlug: z.string().max(64).nullable().optional(),
          discountCode: z.string().max(32).nullable().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        return shopifyAdapter.updateCartPreferences(ctx.req, ctx.res, input);
      }),

    clear: publicProcedure.mutation(async ({ ctx }) => {
      assertCsrf(ctx.req);
      return shopifyAdapter.clearCart(ctx.req, ctx.res);
    }),
  }),

  inquiries: router({
    submit: publicProcedure
      .input(
        z.object({
          name: z.string().trim().min(2, "Please provide your name").max(120),
          email: z.string().trim().email("Please provide a valid email").max(200),
          topic: z.enum([
            "sizing",
            "private_appointment",
            "press",
            "pickup_support",
            "general",
          ]),
          studioSlug: z.string().max(64).nullable().optional(),
          productHandle: z.string().max(120).nullable().optional(),
          preferredDate: z.string().max(32).nullable().optional(),
          message: z
            .string()
            .trim()
            .min(10, "Please share at least 10 characters")
            .max(2000),
        })
      )
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        const limit = await consumeRateLimit(
          "inquiry_submit",
          getClientIpHash(ctx.req),
          12,
          10 * 60_000
        );
        if (!limit.allowed) {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message: "Inquiry rate limit reached. Please wait a few minutes before sending another request.",
          });
        }
        return createCustomerInquiryInDb(input);
      }),
  }),

  /**
   * Real Production Admin API — strictly gated by Manus OAuth adminProcedure.
   * Never callable by signed-out visitors or Demo Admin sessions.
   */
  admin: router({
    dashboard: adminProcedure.query(async () => {
      const [studios, merchandising, lookbooks, inquiries] = await Promise.all([
        listStudiosFromDb(),
        getMerchandisingFromDb(),
        listLookbooksFromDb(true),
        listInquiriesFromDb(),
      ]);
      const collections = await shopifyAdapter.getCollections(
        merchandising.featuredCollectionOrder
      );
      return {
        mode: "live_admin" as const,
        shopifyStatus: shopifyAdapter.getStatus(),
        studios,
        merchandising,
        lookbooks,
        collections,
        inquiries,
        demoChangeCount: 0,
      };
    }),

    updateStudio: adminProcedure
      .input(studioUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        return updateStudioInDb(input);
      }),

    updateMerchandising: adminProcedure
      .input(merchandisingUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        return updateMerchandisingInDb(input);
      }),

    updateLookbook: adminProcedure
      .input(lookbookUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        return updateLookbookInDb(input);
      }),

    updateInquiry: adminProcedure
      .input(inquiryUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        return updateInquiryInDb(input);
      }),
  }),

  /**
   * Isolated Signed-Out Demo Admin API — writes exclusively to per-session memory overlay
   * keyed by HttpOnly partitioned cookie; NEVER touches real MySQL rows or elevates privileges.
   */
  demoAdmin: router({
    status: publicProcedure.query(({ ctx }) => ({
      active: isDemoAdminActive(ctx.req),
      changeCount: getDemoChangeCount(ctx.req),
    })),

    enter: publicProcedure.mutation(({ ctx }) => {
      assertCsrf(ctx.req);
      startDemoAdminSession(ctx.req, ctx.res);
      return { active: true, changeCount: getDemoChangeCount(ctx.req) };
    }),

    exit: publicProcedure.mutation(({ ctx }) => {
      assertCsrf(ctx.req);
      stopDemoAdminSession(ctx.req, ctx.res);
      return { active: false, changeCount: 0 };
    }),

    reset: publicProcedure.mutation(({ ctx }) => {
      assertCsrf(ctx.req);
      resetDemoAdminSession(ctx.req, ctx.res);
      return { active: true, changeCount: 0 };
    }),

    dashboard: publicProcedure.query(async ({ ctx }) => {
      if (!isDemoAdminActive(ctx.req)) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Demo Admin session is not active",
        });
      }
      const [studios, merchandising] = await Promise.all([
        getEffectiveStudios(ctx.req),
        getEffectiveMerchandising(ctx.req),
      ]);
      const lookbooks = getDemoLookbooks(ctx.req);
      const inquiries = getDemoInquiries(ctx.req);
      const collections = await shopifyAdapter.getCollections(
        merchandising.featuredCollectionOrder
      );
      return {
        mode: "demo_admin" as const,
        shopifyStatus: shopifyAdapter.getStatus(),
        studios,
        merchandising,
        lookbooks,
        collections,
        inquiries,
        demoChangeCount: getDemoChangeCount(ctx.req),
      };
    }),

    updateStudio: publicProcedure
      .input(studioUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        if (!isDemoAdminActive(ctx.req)) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Demo Admin session required" });
        }
        return patchDemoStudio(ctx.req, ctx.res, input);
      }),

    updateMerchandising: publicProcedure
      .input(merchandisingUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        if (!isDemoAdminActive(ctx.req)) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Demo Admin session required" });
        }
        return patchDemoMerchandising(ctx.req, ctx.res, input);
      }),

    updateLookbook: publicProcedure
      .input(lookbookUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        if (!isDemoAdminActive(ctx.req)) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Demo Admin session required" });
        }
        return patchDemoLookbook(ctx.req, ctx.res, input);
      }),

    updateInquiry: publicProcedure
      .input(inquiryUpdateSchema)
      .mutation(async ({ ctx, input }) => {
        assertCsrf(ctx.req);
        if (!isDemoAdminActive(ctx.req)) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Demo Admin session required" });
        }
        return patchDemoInquiry(ctx.req, ctx.res, input);
      }),
  }),
});

export type AppRouter = typeof appRouter;
