/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

export type * from "../drizzle/schema";
export * from "./_core/errors";

export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface DailyHours {
  open: string;
  close: string;
  closed: boolean;
}

export type WeeklyHoursMap = Record<DayKey, DailyHours>;

export type StudioStatusOverride = "auto" | "force_open" | "force_closed";

export interface StudioLiveStatus {
  isOpen: boolean;
  statusLabel: string;
  localTime: string;
  timezoneAbbr: string;
  dayKey: DayKey;
  todayHoursLabel: string;
  nextChangeLabel: string;
  isOverridden: boolean;
}

export interface StudioLocation {
  id: number;
  slug: string;
  code: string;
  name: string;
  city: string;
  country: string;
  addressLine: string;
  postalCode: string;
  timezone: string;
  phone: string;
  email: string;
  pickupLeadTime: string;
  services: string[];
  weeklyHours: WeeklyHoursMap;
  statusOverride: StudioStatusOverride;
  overrideNote: string | null;
  imageUrl: string;
  sortOrder: number;
}

export interface StorefrontVariant {
  id: string;
  sku: string;
  title: string;
  size: string;
  finish: string;
  priceCents: number;
  currencyCode: string;
  availableForSale: boolean;
  quantityAvailable: number;
  pickupStudios: string[];
}

export interface StorefrontProduct {
  id: string;
  handle: string;
  title: string;
  subtitle: string;
  collectionHandle: string;
  collectionTitle: string;
  category: string;
  material: string;
  origin: string;
  description: string;
  specs: Array<{ label: string; value: string; note: string }>;
  careNotes: string[];
  imageUrl: string;
  imageAlt: string;
  secondaryImageUrl?: string;
  priceCents: number;
  currencyCode: string;
  featured: boolean;
  variants: StorefrontVariant[];
}

export interface StorefrontCollection {
  id: string;
  handle: string;
  title: string;
  subtitle: string;
  description: string;
  heroImageUrl: string;
  productCount: number;
}

export interface MerchandisingConfig {
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref: string;
  heroHeadline: string;
  heroSubtext: string;
  featuredCollectionOrder: string[];
}

export interface LookbookEditorial {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  season: string;
  excerpt: string;
  bodyMarkdown: string;
  heroImageUrl: string;
  featuredProductHandles: string[];
  published: boolean;
  sortOrder: number;
  publishedAt: string;
}

export type InquiryTopic =
  | "sizing"
  | "private_appointment"
  | "press"
  | "pickup_support"
  | "general";

export type InquiryStatus = "new" | "scheduled" | "resolved";

export interface CustomerInquiry {
  id: number;
  referenceCode: string;
  name: string;
  email: string;
  topic: InquiryTopic;
  studioSlug: string | null;
  productHandle: string | null;
  preferredDate: string | null;
  message: string;
  status: InquiryStatus;
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShopifyConnectionStatus {
  mode: "live" | "fixture_preview";
  apiVersion: string;
  storeDomain: string | null;
  hasDomain: boolean;
  hasStorefrontToken: boolean;
  checkoutMode: "shopify_hosted" | "fixture_summary";
}

export type FulfillmentMethod = "delivery" | "pickup";

export interface CartLineItem {
  lineId: string;
  variantId: string;
  productHandle: string;
  productTitle: string;
  variantTitle: string;
  sku: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  availableForSale: boolean;
  pickupStudios: string[];
}

export interface CartTotals {
  currencyCode: string;
  itemCount: number;
  subtotalCents: number;
  discountCode: string | null;
  discountCents: number;
  fulfillmentMethod: FulfillmentMethod;
  pickupStudioSlug: string | null;
  shippingCents: number;
  estimatedTaxCents: number;
  taxLabel: string;
  totalCents: number;
}

export interface StorefrontCart {
  id: string;
  mode: "live" | "fixture_preview";
  lines: CartLineItem[];
  totals: CartTotals;
  checkoutUrl: string | null;
  updatedAt: string;
}

export interface InitialSSRData {
  pathname: string;
  statusCode: number;
  shopifyStatus: ShopifyConnectionStatus;
  merchandising: MerchandisingConfig;
  studios: StudioLocation[];
  collections: StorefrontCollection[];
  products: StorefrontProduct[];
  lookbooks: LookbookEditorial[];
  csrfToken: string;
  renderedAtIso: string;
}
