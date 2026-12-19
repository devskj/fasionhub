import React, { useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  ExternalLink,
  Minus,
  Plus,
  Printer,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatMoneyCents,
  FREE_DELIVERY_THRESHOLD_CENTS,
  normalizePromoCode,
  sanitizePromoInput,
  STANDARD_DELIVERY_FEE_CENTS,
} from "@shared/cartTotals";
import { computeStudioLiveStatus } from "@shared/studioHours";
import { useStorefront } from "@/contexts/StorefrontContext";
import { BrandMark, MonoBadge } from "@/components/BrandMark";
import { StorefrontLayout } from "@/components/StorefrontLayout";

export default function CartPage() {
  const {
    cart,
    cartLoading,
    cartMutating,
    updateCartQuantity,
    removeCartLine,
    updateCartPreferences,
    clearCart,
    studios,
    now,
    shopifyStatus,
  } = useStorefront();

  const [promoInput, setPromoInput] = useState("");
  const [showPreviewSummary, setShowPreviewSummary] = useState(false);

  const lines = cart?.lines ?? [];
  const totals = cart?.totals;
  const currencyCode = totals?.currencyCode ?? "EUR";
  const shortCartRef = cart?.id
    ? cart.id.startsWith("gid://shopify/Cart/")
      ? `SHOPIFY-${cart.id.split("/").pop()?.split("?")[0]?.slice(-8).toUpperCase()}`
      : cart.id
    : "";
  const activePickupStudio =
    studios.find(s => s.slug === totals?.pickupStudioSlug) ?? studios[0];

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (shopifyStatus.mode === "live") {
      const candidate = sanitizePromoInput(promoInput);
      if (!candidate) {
        toast("Enter a discount code", {
          description: "Try NORI10 for 10% off via Shopify Discounts.",
        });
        return;
      }
      const updated = await updateCartPreferences({ discountCode: candidate });
      setPromoInput("");
      if (updated.totals.discountCode && updated.totals.discountCents > 0) {
        toast("Shopify discount applied", {
          description: `${updated.totals.discountCode} (-${formatMoneyCents(updated.totals.discountCents, updated.totals.currencyCode)})`,
        });
      } else {
        toast("Code not applicable", {
          description:
            "Shopify reported this code as not applicable (try NORI10).",
        });
      }
      return;
    }
    const valid = normalizePromoCode(promoInput);
    if (!valid) {
      toast("Invalid preview code", {
        description: "Try NORI10 for the 10% studio preview adjustment.",
      });
      return;
    }
    await updateCartPreferences({ discountCode: valid });
    setPromoInput("");
    toast("Discount applied", { description: `${valid} (10% off subtotal)` });
  };

  const handlePrint = () => {
    setShowPreviewSummary(true);
    window.setTimeout(() => window.print(), 80);
  };

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="no-print flex flex-col gap-3 border-b border-[#E5E5E5] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
              Persistent Server Cart · Cross-Site Session
            </p>
            <h1 className="mt-1 font-display text-[32px] sm:text-[38px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
              Shopping Bag
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <MonoBadge
              tone={shopifyStatus.mode === "live" ? "solid" : "tonal"}
              dot
            >
              {shopifyStatus.mode === "live"
                ? `Shopify Live (${shopifyStatus.storeDomain})`
                : "Storefront Preview — Connect Shopify for live checkout"}
            </MonoBadge>
            <Link
              href="/admin/shopify-setup"
              className="text-[12px] font-medium text-[#52525B] underline underline-offset-4 hover:text-[#0A0A0A]"
            >
              Connection Details
            </Link>
          </div>
        </div>

        {cartLoading ? (
          <div className="py-16 space-y-4">
            <div className="h-24 bg-[#F4F4F5] animate-pulse" />
            <div className="h-24 bg-[#F4F4F5] animate-pulse" />
          </div>
        ) : lines.length === 0 ? (
          <div className="my-14 flex flex-col items-center justify-center rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] px-6 py-20 text-center">
            <ShoppingBag
              className="h-9 w-9 text-[#8C8C8C] mb-3"
              strokeWidth={1.25}
            />
            <h2 className="font-display text-[20px] font-semibold text-[#0A0A0A]">
              Your shopping bag is currently empty
            </h2>
            <p className="mt-1.5 max-w-[40ch] text-[13px] text-[#666666]">
              Add silhouettes or studio objects from the catalog. Your selections
              persist across page reloads via a signed HttpOnly server cookie.
            </p>
            <Link
              href="/collections"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-[2px] bg-[#0A0A0A] px-6 text-[13px] font-medium text-[#FFFFFF]"
            >
              <span>Browse Permanent Catalog</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Left: Line Items & Fulfillment Selector */}
            <div className="no-print lg:col-span-7 space-y-8">
              <div className="divide-y divide-[#E5E5E5] border-t border-b border-[#E5E5E5]">
                {lines.map(line => (
                  <div
                    key={line.variantId}
                    data-testid={`cart-row-${line.sku}`}
                    className="flex gap-4 py-5"
                  >
                    <Link
                      href={`/products/${line.productHandle}`}
                      className="h-28 w-[84px] shrink-0 overflow-hidden bg-[#F4F4F5]"
                    >
                      <img
                        src={line.imageUrl}
                        alt={line.productTitle}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={`/products/${line.productHandle}`}
                            className="text-[15px] font-medium text-[#0A0A0A] hover:underline"
                          >
                            {line.productTitle}
                          </Link>
                          <p className="mt-0.5 text-[13px] text-[#52525B]">
                            {line.variantTitle}
                          </p>
                          <p className="mt-0.5 tabular-mono text-[11px] text-[#8C8C8C]">
                            SKU: {line.sku} · Unit:{" "}
                            {formatMoneyCents(line.unitPriceCents, currencyCode)}
                          </p>
                        </div>
                        <p className="tabular-mono text-[15px] font-semibold text-[#0A0A0A] shrink-0">
                          {formatMoneyCents(line.lineTotalCents, currencyCode)}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-[2px] border border-[#D4D4D8]">
                          <button
                            type="button"
                            disabled={cartMutating}
                            onClick={() =>
                              void updateCartQuantity(
                                line.lineId,
                                line.variantId,
                                line.quantity - 1
                              )
                            }
                            aria-label={`Decrease quantity for ${line.sku}`}
                            className="inline-flex h-9 w-9 items-center justify-center text-[#0A0A0A] hover:bg-[#F4F4F5]"
                          >
                            <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                          <span
                            data-testid={`cart-qty-${line.sku}`}
                            className="tabular-mono w-10 text-center text-[13px] font-medium"
                          >
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={cartMutating}
                            onClick={() =>
                              void updateCartQuantity(
                                line.lineId,
                                line.variantId,
                                line.quantity + 1
                              )
                            }
                            aria-label={`Increase quantity for ${line.sku}`}
                            className="inline-flex h-9 w-9 items-center justify-center text-[#0A0A0A] hover:bg-[#F4F4F5]"
                          >
                            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={cartMutating}
                          onClick={() =>
                            void removeCartLine(line.lineId, line.variantId)
                          }
                          className="inline-flex h-9 items-center gap-1.5 text-[12px] text-[#666666] hover:text-[#0A0A0A]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Fulfillment Selector */}
              {totals && (
                <div className="space-y-3">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#0A0A0A]">
                    Fulfillment Method
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={cartMutating}
                      onClick={() =>
                        void updateCartPreferences({
                          fulfillmentMethod: "delivery",
                        })
                      }
                      className={`rounded-[2px] border p-4 text-left transition-colors ${
                        totals.fulfillmentMethod === "delivery"
                          ? "border-[#0A0A0A] bg-[#FAFAFA]"
                          : "border-[#E5E5E5] bg-[#FFFFFF] hover:border-[#0A0A0A]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold text-[#0A0A0A]">
                          Tracked Courier Delivery
                        </span>
                        <span className="tabular-mono text-[12px] text-[#0A0A0A]">
                          {totals.subtotalCents - totals.discountCents >=
                          FREE_DELIVERY_THRESHOLD_CENTS
                            ? "Free"
                            : formatMoneyCents(
                                STANDARD_DELIVERY_FEE_CENTS,
                                currencyCode
                              )}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-[#666666]">
                        Complimentary over{" "}
                        {formatMoneyCents(
                          FREE_DELIVERY_THRESHOLD_CENTS,
                          currencyCode
                        )}{" "}
                        · 2–4 business days.
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={cartMutating}
                      onClick={() =>
                        void updateCartPreferences({
                          fulfillmentMethod: "pickup",
                          pickupStudioSlug:
                            totals.pickupStudioSlug ||
                            studios[0]?.slug ||
                            "zurich-talstrasse",
                        })
                      }
                      className={`rounded-[2px] border p-4 text-left transition-colors ${
                        totals.fulfillmentMethod === "pickup"
                          ? "border-[#0A0A0A] bg-[#FAFAFA]"
                          : "border-[#E5E5E5] bg-[#FFFFFF] hover:border-[#0A0A0A]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold text-[#0A0A0A]">
                          Flagship Studio Pickup
                        </span>
                        <span className="tabular-mono text-[12px] text-[#0A0A0A]">
                          Free
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-[#666666]">
                        Collect steamed &amp; packed in Zurich or Copenhagen.
                      </p>
                    </button>
                  </div>

                  {totals.fulfillmentMethod === "pickup" &&
                    studios.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        {studios.map(studio => {
                          const live = computeStudioLiveStatus(studio, now);
                          const selected =
                            totals.pickupStudioSlug === studio.slug;
                          return (
                            <button
                              key={studio.slug}
                              type="button"
                              disabled={cartMutating}
                              onClick={() =>
                                void updateCartPreferences({
                                  fulfillmentMethod: "pickup",
                                  pickupStudioSlug: studio.slug,
                                })
                              }
                              className={`rounded-[2px] border p-3.5 text-left ${
                                selected
                                  ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                                  : "border-[#E5E5E5] bg-[#FFFFFF] text-[#0A0A0A]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[13px] font-medium">
                                  {studio.name}
                                </span>
                                <span
                                  className={`tabular-mono text-[11px] ${
                                    selected
                                      ? "text-[#D4D4D8]"
                                      : "text-[#666666]"
                                  }`}
                                >
                                  {live.statusLabel}
                                </span>
                              </div>
                              <p
                                className={`mt-1 text-[11px] ${
                                  selected ? "text-[#D4D4D8]" : "text-[#666666]"
                                }`}
                              >
                                {studio.addressLine}, {studio.postalCode} ·{" "}
                                {studio.pickupLeadTime}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <Link
                  href="/collections"
                  className="text-[12px] font-medium text-[#52525B] underline underline-offset-4 hover:text-[#0A0A0A]"
                >
                  Continue Browsing Catalog
                </Link>
                <button
                  type="button"
                  disabled={cartMutating}
                  onClick={() => void clearCart()}
                  className="text-[12px] text-[#666666] hover:text-[#0A0A0A]"
                >
                  Clear Entire Bag
                </button>
              </div>
            </div>

            {/* Right: Exact-Cent Totals + Checkout Handoff / Printable Summary */}
            {totals && (
              <div className="lg:col-span-5 space-y-5">
                <div className="print-sheet rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-4">
                    <div>
                      <BrandMark />
                      <p className="mt-1 tabular-mono text-[11px] text-[#666666]">
                        {shopifyStatus.mode === "live"
                          ? "SHOPIFY CHECKOUT SUMMARY"
                          : "PREVIEW BAG SUMMARY — NO CHARGE"}
                      </p>
                    </div>
                    <span className="tabular-mono text-[11px] text-[#8C8C8C]">
                      {shortCartRef}
                    </span>
                  </div>

                  {/* Print-visible itemized table (always exact 1-to-1 match with UI) */}
                  <div
                    className={
                      showPreviewSummary ? "block" : "hidden print-only"
                    }
                  >
                    <table className="w-full text-left text-[12px] border-collapse">
                      <thead>
                        <tr className="border-b border-[#0A0A0A] text-[10px] uppercase tracking-[0.08em] text-[#666666]">
                          <th className="py-2">Piece / SKU</th>
                          <th className="py-2 text-right">Qty</th>
                          <th className="py-2 text-right">Unit</th>
                          <th className="py-2 text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAEAEA]">
                        {lines.map(line => (
                          <tr key={line.variantId}>
                            <td className="py-2 pr-2">
                              <div className="font-medium text-[#0A0A0A]">
                                {line.productTitle}
                              </div>
                              <div className="tabular-mono text-[10px] text-[#666666]">
                                {line.variantTitle} · {line.sku}
                              </div>
                            </td>
                            <td className="py-2 text-right tabular-mono">
                              {line.quantity}
                            </td>
                            <td className="py-2 text-right tabular-mono">
                              {formatMoneyCents(line.unitPriceCents, currencyCode)}
                            </td>
                            <td className="py-2 text-right tabular-mono font-medium">
                              {formatMoneyCents(line.lineTotalCents, currencyCode)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Promo code input (no-print) */}
                  <form
                    onSubmit={handleApplyPromo}
                    className="no-print flex gap-2"
                  >
                    <input
                      type="text"
                      value={promoInput}
                      onChange={e => setPromoInput(e.target.value)}
                      placeholder={
                        shopifyStatus.mode === "live"
                          ? "Shopify discount code (try NORI10)"
                          : "Preview code (try NORI10)"
                      }
                      aria-label="Discount code"
                      className="h-10 flex-1 rounded-[2px] border border-[#D4D4D8] px-3 text-[12px] text-[#0A0A0A] placeholder:text-[#8C8C8C] focus:border-[#0A0A0A] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={cartMutating}
                      className="h-10 rounded-[2px] border border-[#0A0A0A] px-4 text-[12px] font-medium text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#FFFFFF]"
                    >
                      Apply
                    </button>
                  </form>

                  {/* Explicit 1-to-1 Cent Breakdown */}
                  <dl
                    data-testid="cart-totals-ledger"
                    className="space-y-2 border-t border-[#E5E5E5] pt-4 text-[13px]"
                  >
                    <div className="flex justify-between text-[#52525B]">
                      <dt>Subtotal ({totals.itemCount} pieces)</dt>
                      <dd
                        data-testid="totals-subtotal"
                        className="tabular-mono text-[#0A0A0A]"
                      >
                        {formatMoneyCents(totals.subtotalCents, currencyCode)}
                      </dd>
                    </div>

                    <div className="flex justify-between text-[#52525B]">
                      <dt className="flex items-center gap-2">
                        <span>
                          Discount
                          {totals.discountCode
                            ? ` (${totals.discountCode})`
                            : ""}
                        </span>
                        {totals.discountCode && (
                          <button
                            type="button"
                            onClick={() =>
                              void updateCartPreferences({ discountCode: null })
                            }
                            className="no-print text-[11px] underline text-[#666666]"
                          >
                            Remove
                          </button>
                        )}
                      </dt>
                      <dd
                        data-testid="totals-discount"
                        className="tabular-mono text-[#0A0A0A]"
                      >
                        {totals.discountCents > 0
                          ? `-${formatMoneyCents(totals.discountCents, currencyCode)}`
                          : formatMoneyCents(0, currencyCode)}
                      </dd>
                    </div>

                    <div className="flex justify-between text-[#52525B]">
                      <dt>
                        {totals.fulfillmentMethod === "pickup" &&
                        activePickupStudio
                          ? `Studio Pickup (${activePickupStudio.city})`
                          : "Courier Delivery"}
                      </dt>
                      <dd
                        data-testid="totals-shipping"
                        className="tabular-mono text-[#0A0A0A]"
                      >
                        {formatMoneyCents(totals.shippingCents, currencyCode)}
                      </dd>
                    </div>

                    <div className="flex justify-between text-[#8C8C8C] text-[12px]">
                      <dt>{totals.taxLabel}</dt>
                      <dd
                        data-testid="totals-tax"
                        className="tabular-mono"
                      >
                        {formatMoneyCents(totals.estimatedTaxCents, currencyCode)}
                      </dd>
                    </div>

                    <div className="flex justify-between border-t border-[#0A0A0A] pt-3 text-[16px] font-semibold text-[#0A0A0A]">
                      <dt>Total ({currencyCode})</dt>
                      <dd data-testid="totals-grand" className="tabular-mono">
                        {formatMoneyCents(totals.totalCents, currencyCode)}
                      </dd>
                    </div>
                  </dl>

                  {/* Checkout Handoff OR Transparent Fixture Summary Notice */}
                  {shopifyStatus.mode === "live" && cart?.checkoutUrl ? (
                    <div className="space-y-3 border-t border-[#EAEAEA] pt-4">
                      <a
                        href={cart.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="shopify-hosted-checkout-link"
                        className="no-print inline-flex h-12 w-full items-center justify-center gap-2 rounded-[2px] bg-[#0A0A0A] px-5 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#262626]"
                      >
                        <span>Continue to Shopify Hosted Checkout</span>
                        <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
                      </a>
                      <div className="no-print flex flex-col sm:flex-row gap-2.5">
                        <button
                          type="button"
                          onClick={() => setShowPreviewSummary(v => !v)}
                          data-testid="toggle-preview-summary"
                          className="inline-flex h-10 flex-1 items-center justify-center rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-4 text-[12px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A]"
                        >
                          {showPreviewSummary
                            ? "Hide Itemized Summary"
                            : "Show Itemized Summary"}
                        </button>
                        <button
                          type="button"
                          onClick={handlePrint}
                          data-testid="print-bag-summary"
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-4 text-[12px] font-medium text-[#0A0A0A] hover:bg-[#FAFAFA]"
                        >
                          <Printer className="h-4 w-4" strokeWidth={1.75} />
                          <span>Print / PDF</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 border-t border-[#EAEAEA] pt-4">
                      <div className="rounded-[2px] border border-[#D4D4D8] bg-[#FAFAFA] p-3.5 text-[12px] text-[#52525B]">
                        <p className="font-semibold text-[#0A0A0A]">
                          Preview Bag Summary — Connect Shopify for live checkout
                        </p>
                        <p className="mt-1 leading-relaxed">
                          Running in Fixture Storefront Preview Mode. No payment
                          is charged and no synthetic order is created. Connect
                          your store in{" "}
                          <span className="tabular-mono text-[#0A0A0A]">
                            Settings → Integrations → Shopify
                          </span>{" "}
                          to activate hosted Shopify checkout.
                        </p>
                      </div>

                      <div className="no-print flex flex-col sm:flex-row gap-2.5">
                        <button
                          type="button"
                          onClick={() => setShowPreviewSummary(v => !v)}
                          data-testid="toggle-preview-summary"
                          className="inline-flex h-11 flex-1 items-center justify-center rounded-[2px] bg-[#0A0A0A] px-4 text-[12px] font-medium text-[#FFFFFF] hover:bg-[#262626]"
                        >
                          {showPreviewSummary
                            ? "Hide Itemized Summary"
                            : "Show Itemized Preview Summary"}
                        </button>
                        <button
                          type="button"
                          onClick={handlePrint}
                          data-testid="print-bag-summary"
                          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-4 text-[12px] font-medium text-[#0A0A0A] hover:bg-[#FAFAFA]"
                        >
                          <Printer className="h-4 w-4" strokeWidth={1.75} />
                          <span>Print / PDF</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </StorefrontLayout>
  );
}
