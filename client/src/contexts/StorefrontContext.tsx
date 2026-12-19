import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { ensureClientCsrfToken } from "@/lib/csrf";
import type {
  FulfillmentMethod,
  InitialSSRData,
  LookbookEditorial,
  MerchandisingConfig,
  ShopifyConnectionStatus,
  StorefrontCart,
  StorefrontCollection,
  StorefrontProduct,
  StudioLocation,
} from "@shared/types";

interface StorefrontContextValue {
  shopifyStatus: ShopifyConnectionStatus;
  merchandising: MerchandisingConfig;
  studios: StudioLocation[];
  collections: StorefrontCollection[];
  products: StorefrontProduct[];
  lookbooks: LookbookEditorial[];
  now: Date;
  selectedStudioSlug: string;
  setSelectedStudioSlug: (slug: string) => void;
  cart: StorefrontCart | null;
  cartLoading: boolean;
  cartMutating: boolean;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickViewProduct: StorefrontProduct | null;
  setQuickViewProduct: (product: StorefrontProduct | null) => void;
  addToCart: (variantId: string, quantity?: number, openDrawer?: boolean) => Promise<void>;
  updateCartQuantity: (lineId: string, variantId: string, quantity: number) => Promise<void>;
  removeCartLine: (lineId: string, variantId: string) => Promise<void>;
  updateCartPreferences: (prefs: {
    fulfillmentMethod?: FulfillmentMethod;
    pickupStudioSlug?: string | null;
    discountCode?: string | null;
  }) => Promise<StorefrontCart>;
  clearCart: () => Promise<void>;
  demoAdminActive: boolean;
  demoChangeCount: number;
  enterDemoAdmin: () => Promise<void>;
  exitDemoAdmin: () => Promise<void>;
  resetDemoAdmin: () => Promise<void>;
  refreshStorefront: () => Promise<void>;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

const FALLBACK_SHOPIFY: ShopifyConnectionStatus = {
  mode: "fixture_preview",
  apiVersion: "2025-10",
  storeDomain: null,
  hasDomain: false,
  hasStorefrontToken: false,
  checkoutMode: "fixture_summary",
};

const FALLBACK_MERCHANDISING: MerchandisingConfig = {
  announcementEnabled: true,
  announcementText:
    "Same-day flagship studio pickup in Zurich & Copenhagen · Complimentary tracked delivery on qualifying orders",
  announcementHref: "/studios",
  heroHeadline: "Twelve permanent silhouettes. Two architectural studios.",
  heroSubtext:
    "Structured virgin wool garments and milled monochrome objects, available online or for same-day pickup in Zurich and Copenhagen.",
  featuredCollectionOrder: [
    "outerwear",
    "knitwear-shirting",
    "architectural-objects",
    "leather-utility",
  ],
};

export function StorefrontProvider({
  initialData,
  children,
}: {
  initialData?: InitialSSRData | null;
  children: React.ReactNode;
}) {
  const isBrowser = typeof window !== "undefined";
  const utils = trpc.useUtils();

  const [now, setNow] = useState<Date>(() =>
    initialData?.renderedAtIso ? new Date(initialData.renderedAtIso) : new Date()
  );
  const [selectedStudioSlug, setSelectedStudioSlug] = useState<string>(
    initialData?.studios?.[0]?.slug || "zurich-talstrasse"
  );
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] =
    useState<StorefrontProduct | null>(null);

  useEffect(() => {
    if (!isBrowser) return;
    void ensureClientCsrfToken();
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [isBrowser]);

  const bootstrapQuery = trpc.storefront.bootstrap.useQuery(undefined, {
    enabled: isBrowser,
    initialData: initialData
      ? {
          shopifyStatus: initialData.shopifyStatus,
          merchandising: initialData.merchandising,
          studios: initialData.studios,
          collections: initialData.collections,
          products: initialData.products,
          lookbooks: initialData.lookbooks,
        }
      : undefined,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const cartQuery = trpc.cart.get.useQuery(undefined, {
    enabled: isBrowser,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

  const demoStatusQuery = trpc.demoAdmin.status.useQuery(undefined, {
    enabled: isBrowser,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

  const addLineMutation = trpc.cart.addLine.useMutation();
  const updateLineMutation = trpc.cart.updateLine.useMutation();
  const removeLineMutation = trpc.cart.removeLine.useMutation();
  const setPrefsMutation = trpc.cart.setPreferences.useMutation();
  const clearCartMutation = trpc.cart.clear.useMutation();

  const enterDemoMutation = trpc.demoAdmin.enter.useMutation();
  const exitDemoMutation = trpc.demoAdmin.exit.useMutation();
  const resetDemoMutation = trpc.demoAdmin.reset.useMutation();

  const refreshStorefront = useCallback(async () => {
    await Promise.all([
      utils.storefront.bootstrap.invalidate(),
      utils.demoAdmin.status.invalidate(),
      utils.demoAdmin.dashboard.invalidate(),
      utils.admin.dashboard.invalidate(),
    ]);
  }, [utils]);

  const addToCart = useCallback(
    async (variantId: string, quantity = 1, openDrawer = true) => {
      await ensureClientCsrfToken();
      const updated = await addLineMutation.mutateAsync({ variantId, quantity });
      utils.cart.get.setData(undefined, updated);
      if (openDrawer) setCartDrawerOpen(true);
      toast("Added to bag", {
        description: `${updated.totals.itemCount} ${updated.totals.itemCount === 1 ? "piece" : "pieces"} in shopping bag`,
      });
    },
    [addLineMutation, utils]
  );

  const updateCartQuantity = useCallback(
    async (lineId: string, variantId: string, quantity: number) => {
      await ensureClientCsrfToken();
      const updated = await updateLineMutation.mutateAsync({
        lineId,
        variantId,
        quantity,
      });
      utils.cart.get.setData(undefined, updated);
    },
    [updateLineMutation, utils]
  );

  const removeCartLine = useCallback(
    async (lineId: string, variantId: string) => {
      await ensureClientCsrfToken();
      const updated = await removeLineMutation.mutateAsync({
        lineId,
        variantId,
      });
      utils.cart.get.setData(undefined, updated);
      toast("Removed from bag");
    },
    [removeLineMutation, utils]
  );

  const updateCartPreferences = useCallback(
    async (prefs: {
      fulfillmentMethod?: FulfillmentMethod;
      pickupStudioSlug?: string | null;
      discountCode?: string | null;
    }) => {
      await ensureClientCsrfToken();
      const updated = await setPrefsMutation.mutateAsync(prefs);
      utils.cart.get.setData(undefined, updated);
      return updated;
    },
    [setPrefsMutation, utils]
  );

  const clearCart = useCallback(async () => {
    await ensureClientCsrfToken();
    const updated = await clearCartMutation.mutateAsync();
    utils.cart.get.setData(undefined, updated);
    toast("Shopping bag cleared");
  }, [clearCartMutation, utils]);

  const enterDemoAdmin = useCallback(async () => {
    await ensureClientCsrfToken();
    await enterDemoMutation.mutateAsync();
    await refreshStorefront();
    toast("Demo Admin active", {
      description: "Isolated preview session enabled — production rows stay untouched.",
    });
  }, [enterDemoMutation, refreshStorefront]);

  const exitDemoAdmin = useCallback(async () => {
    await ensureClientCsrfToken();
    await exitDemoMutation.mutateAsync();
    await refreshStorefront();
    toast("Exited Demo Admin");
  }, [exitDemoMutation, refreshStorefront]);

  const resetDemoAdmin = useCallback(async () => {
    await ensureClientCsrfToken();
    await resetDemoMutation.mutateAsync();
    await refreshStorefront();
    toast("Demo state reset", {
      description: "All isolated demo edits have been restored to defaults.",
    });
  }, [resetDemoMutation, refreshStorefront]);

  const cartMutating =
    addLineMutation.isPending ||
    updateLineMutation.isPending ||
    removeLineMutation.isPending ||
    setPrefsMutation.isPending ||
    clearCartMutation.isPending;

  const data = bootstrapQuery.data;

  const value = useMemo<StorefrontContextValue>(
    () => ({
      shopifyStatus:
        data?.shopifyStatus ?? initialData?.shopifyStatus ?? FALLBACK_SHOPIFY,
      merchandising:
        data?.merchandising ??
        initialData?.merchandising ??
        FALLBACK_MERCHANDISING,
      studios: data?.studios ?? initialData?.studios ?? [],
      collections: data?.collections ?? initialData?.collections ?? [],
      products: data?.products ?? initialData?.products ?? [],
      lookbooks: data?.lookbooks ?? initialData?.lookbooks ?? [],
      now,
      selectedStudioSlug,
      setSelectedStudioSlug,
      cart: cartQuery.data ?? null,
      cartLoading: cartQuery.isLoading,
      cartMutating,
      cartDrawerOpen,
      setCartDrawerOpen,
      searchOpen,
      setSearchOpen,
      quickViewProduct,
      setQuickViewProduct,
      addToCart,
      updateCartQuantity,
      removeCartLine,
      updateCartPreferences,
      clearCart,
      demoAdminActive: demoStatusQuery.data?.active ?? false,
      demoChangeCount: demoStatusQuery.data?.changeCount ?? 0,
      enterDemoAdmin,
      exitDemoAdmin,
      resetDemoAdmin,
      refreshStorefront,
    }),
    [
      data,
      initialData,
      now,
      selectedStudioSlug,
      cartQuery.data,
      cartQuery.isLoading,
      cartMutating,
      cartDrawerOpen,
      searchOpen,
      quickViewProduct,
      addToCart,
      updateCartQuantity,
      removeCartLine,
      updateCartPreferences,
      clearCart,
      demoStatusQuery.data,
      enterDemoAdmin,
      exitDemoAdmin,
      resetDemoAdmin,
      refreshStorefront,
    ]
  );

  return (
    <StorefrontContext.Provider value={value}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront(): StorefrontContextValue {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used inside StorefrontProvider");
  }
  return ctx;
}
