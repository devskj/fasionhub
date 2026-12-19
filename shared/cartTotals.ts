import type { CartLineItem, CartTotals, FulfillmentMethod } from "./types";

export const FREE_DELIVERY_THRESHOLD_CENTS = 50_000; // 500.00 in store currency
export const STANDARD_DELIVERY_FEE_CENTS = 1_500; // 15.00 in store currency

export const PROMO_CODES: Record<string, { label: string; percentOff: number }> = {
  NORI10: { label: "NORI10 (10% Studio Preview)", percentOff: 10 },
};

export function normalizePromoCode(code?: string | null): string | null {
  if (!code) return null;
  const normalized = code.trim().toUpperCase();
  return PROMO_CODES[normalized] ? normalized : null;
}

export function sanitizePromoInput(code?: string | null): string | null {
  if (!code) return null;
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{2,40}$/.test(normalized)) return null;
  return normalized;
}

/**
 * Computes exact integer-cent cart totals.
 * Reconciles 1-to-1 across CartDrawer, /cart, and printable Bag Summary.
 *
 * When connected to a live Shopify store, liveDiscountCode and liveDiscountCents
 * mirror Shopify Storefront Cart API discountAllocations directly.
 */
export function computeCartTotals(
  lines: Pick<CartLineItem, "unitPriceCents" | "quantity" | "lineTotalCents">[],
  options: {
    discountCode?: string | null;
    fulfillmentMethod?: FulfillmentMethod;
    pickupStudioSlug?: string | null;
    currencyCode?: string;
    liveDiscountCode?: string | null;
    liveDiscountCents?: number | null;
  } = {}
): CartTotals {
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotalCents = lines.reduce(
    (sum, l) => sum + l.unitPriceCents * l.quantity,
    0
  );

  const hasLiveDiscount = typeof options.liveDiscountCents === "number";
  const validCode = hasLiveDiscount
    ? (options.liveDiscountCode ?? null)
    : normalizePromoCode(options.discountCode);
  const discountCents = hasLiveDiscount
    ? Math.max(
        0,
        Math.min(subtotalCents, Math.round(options.liveDiscountCents ?? 0))
      )
    : validCode && subtotalCents > 0
      ? Math.round((subtotalCents * PROMO_CODES[validCode].percentOff) / 100)
      : 0;

  const netMerchandiseCents = Math.max(0, subtotalCents - discountCents);
  const fulfillmentMethod: FulfillmentMethod =
    options.fulfillmentMethod === "pickup" ? "pickup" : "delivery";
  const pickupStudioSlug =
    fulfillmentMethod === "pickup"
      ? options.pickupStudioSlug || "zurich-talstrasse"
      : null;

  const shippingCents =
    itemCount === 0
      ? 0
      : fulfillmentMethod === "pickup"
        ? 0
        : netMerchandiseCents >= FREE_DELIVERY_THRESHOLD_CENTS
          ? 0
          : STANDARD_DELIVERY_FEE_CENTS;

  const totalCents = netMerchandiseCents + shippingCents;

  // Transparent included VAT calculation (exact cent extraction from VAT-inclusive price)
  const isZurich = pickupStudioSlug === "zurich-talstrasse";
  const vatRate = isZurich ? 0.081 : 0.2;
  const taxLabel = isZurich
    ? "Included Swiss VAT (8.1%)"
    : "Included EU VAT (20.0%)";
  const estimatedTaxCents =
    totalCents > 0 ? Math.round(totalCents - totalCents / (1 + vatRate)) : 0;

  const currencyCode = (options.currencyCode || "EUR").toUpperCase();

  return {
    currencyCode,
    itemCount,
    subtotalCents,
    discountCode: validCode,
    discountCents,
    fulfillmentMethod,
    pickupStudioSlug,
    shippingCents,
    estimatedTaxCents,
    taxLabel,
    totalCents,
  };
}

const CURRENCY_PREFIXES: Record<string, string> = {
  EUR: "€",
  SGD: "S$",
  USD: "$",
  GBP: "£",
  CHF: "CHF ",
  DKK: "DKK ",
  CAD: "CA$",
  AUD: "A$",
  JPY: "¥",
};

export function formatMoneyCents(
  cents: number,
  currencyCode = "EUR"
): string {
  const code = (currencyCode || "EUR").toUpperCase();
  const prefix = CURRENCY_PREFIXES[code] ?? `${code} `;
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const major = Math.floor(abs / 100);
  const rem = abs % 100;
  const formatted = `${major.toLocaleString("en-IE")}.${String(rem).padStart(2, "0")}`;
  return `${negative ? "-" : ""}${prefix}${formatted}`;
}

export function formatEurCents(cents: number): string {
  return formatMoneyCents(cents, "EUR");
}
