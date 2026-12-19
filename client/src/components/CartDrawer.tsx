import React, { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { formatMoneyCents } from "@shared/cartTotals";
import { useStorefront } from "@/contexts/StorefrontContext";
import { MonoBadge } from "./BrandMark";

export function CartDrawer() {
  const {
    cart,
    cartMutating,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeCartLine,
    updateCartPreferences,
    studios,
    shopifyStatus,
  } = useStorefront();

  useEffect(() => {
    if (!cartDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCartDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cartDrawerOpen, setCartDrawerOpen]);

  if (!cartDrawerOpen) return null;

  const lines = cart?.lines ?? [];
  const totals = cart?.totals;
  const currencyCode = totals?.currencyCode ?? "EUR";

  return (
    <div
      data-testid="cart-drawer"
      className="no-print fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0A0A0A]/40 transition-opacity"
        onClick={() => setCartDrawerOpen(false)}
      />

      {/* Slide-over Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-[440px] flex-col bg-[#FFFFFF] border-l border-[#E5E5E5]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#0A0A0A]" strokeWidth={1.75} />
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-[#0A0A0A]">
              Shopping Bag
            </h2>
            <span className="tabular-mono text-[12px] text-[#666666]">
              ({totals?.itemCount ?? 0})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#E5E5E5] text-[#0A0A0A] hover:border-[#0A0A0A]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Transparent Shopify Connection Banner */}
        <div className="flex items-center justify-between gap-2 border-b border-[#EAEAEA] bg-[#FAFAFA] px-5 py-2.5">
          <MonoBadge
            tone={shopifyStatus.mode === "live" ? "solid" : "tonal"}
            dot
          >
            {shopifyStatus.mode === "live"
              ? "Shopify Cart API Live"
              : "Fixture Storefront Preview"}
          </MonoBadge>
          <span className="tabular-mono text-[11px] text-[#8C8C8C]">
            Server Session
          </span>
        </div>

        {/* Fulfillment Toggle */}
        {lines.length > 0 && totals && (
          <div className="border-b border-[#EAEAEA] px-5 py-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={cartMutating}
                onClick={() =>
                  void updateCartPreferences({ fulfillmentMethod: "delivery" })
                }
                className={`h-9 rounded-[2px] border text-[12px] font-medium transition-colors ${
                  totals.fulfillmentMethod === "delivery"
                    ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                    : "border-[#E5E5E5] bg-[#FFFFFF] text-[#52525B] hover:border-[#0A0A0A]"
                }`}
              >
                Courier Delivery
              </button>
              <button
                type="button"
                disabled={cartMutating}
                onClick={() =>
                  void updateCartPreferences({
                    fulfillmentMethod: "pickup",
                    pickupStudioSlug:
                      totals.pickupStudioSlug || studios[0]?.slug || "zurich-talstrasse",
                  })
                }
                className={`h-9 rounded-[2px] border text-[12px] font-medium transition-colors ${
                  totals.fulfillmentMethod === "pickup"
                    ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                    : "border-[#E5E5E5] bg-[#FFFFFF] text-[#52525B] hover:border-[#0A0A0A]"
                }`}
              >
                Studio Pickup (Free)
              </button>
            </div>

            {totals.fulfillmentMethod === "pickup" && studios.length > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {studios.map(s => {
                  const selected = totals.pickupStudioSlug === s.slug;
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      disabled={cartMutating}
                      onClick={() =>
                        void updateCartPreferences({
                          fulfillmentMethod: "pickup",
                          pickupStudioSlug: s.slug,
                        })
                      }
                      className={`rounded-[2px] border px-2.5 py-1.5 text-left text-[11px] ${
                        selected
                          ? "border-[#0A0A0A] bg-[#F4F4F5] font-medium text-[#0A0A0A]"
                          : "border-[#E5E5E5] bg-[#FFFFFF] text-[#666666]"
                      }`}
                    >
                      <div>{s.city} Studio</div>
                      <div className="text-[10px] text-[#8C8C8C]">
                        {s.pickupLeadTime}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag
                className="h-8 w-8 text-[#8C8C8C] mb-3"
                strokeWidth={1.25}
              />
              <p className="text-[14px] font-medium text-[#0A0A0A]">
                Your shopping bag is empty
              </p>
              <p className="mt-1 max-w-[26ch] text-[12px] text-[#666666]">
                Explore permanent silhouettes and studio objects ready for
                courier delivery or same-day pickup.
              </p>
              <Link
                href="/collections"
                onClick={() => setCartDrawerOpen(false)}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-[2px] bg-[#0A0A0A] px-5 text-[12px] font-medium text-[#FFFFFF]"
              >
                Explore Catalog
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#EAEAEA]">
              {lines.map(line => (
                <li key={line.variantId} className="flex gap-3.5 py-4 first:pt-0">
                  <Link
                    href={`/products/${line.productHandle}`}
                    onClick={() => setCartDrawerOpen(false)}
                    className="h-24 w-[72px] shrink-0 overflow-hidden bg-[#F4F4F5]"
                  >
                    <img
                      src={line.imageUrl}
                      alt={line.productTitle}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/products/${line.productHandle}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="text-[13px] font-medium text-[#0A0A0A] hover:underline line-clamp-1"
                        >
                          {line.productTitle}
                        </Link>
                        <p className="text-[12px] text-[#666666]">
                          {line.variantTitle}
                        </p>
                        <p className="tabular-mono text-[10px] text-[#8C8C8C]">
                          {line.sku}
                        </p>
                      </div>
                      <span className="tabular-mono text-[13px] font-medium text-[#0A0A0A] shrink-0">
                        {formatMoneyCents(line.lineTotalCents, currencyCode)}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#D4D4D8] rounded-[2px]">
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
                          aria-label={`Decrease quantity of ${line.productTitle}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-[#0A0A0A] hover:bg-[#F4F4F5]"
                        >
                          <Minus className="h-3 w-3" strokeWidth={1.75} />
                        </button>
                        <span className="tabular-mono w-8 text-center text-[12px] font-medium text-[#0A0A0A]">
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
                          aria-label={`Increase quantity of ${line.productTitle}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-[#0A0A0A] hover:bg-[#F4F4F5]"
                        >
                          <Plus className="h-3 w-3" strokeWidth={1.75} />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={cartMutating}
                        onClick={() =>
                          void removeCartLine(line.lineId, line.variantId)
                        }
                        aria-label={`Remove ${line.productTitle}`}
                        className="inline-flex h-8 items-center gap-1 px-2 text-[11px] text-[#666666] hover:text-[#0A0A0A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Totals & Checkout Handoff */}
        {lines.length > 0 && totals && (
          <div className="border-t border-[#E5E5E5] bg-[#FAFAFA] px-5 py-4 space-y-3">
            <div className="space-y-1.5 text-[12px]">
              <div className="flex justify-between text-[#52525B]">
                <span>Subtotal</span>
                <span className="tabular-mono text-[#0A0A0A]">
                  {formatMoneyCents(totals.subtotalCents, currencyCode)}
                </span>
              </div>
              {totals.discountCents > 0 && (
                <div className="flex justify-between text-[#52525B]">
                  <span>Discount ({totals.discountCode})</span>
                  <span className="tabular-mono text-[#0A0A0A]">
                    -{formatMoneyCents(totals.discountCents, currencyCode)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#52525B]">
                <span>
                  {totals.fulfillmentMethod === "pickup"
                    ? "Studio Pickup"
                    : "Courier Delivery"}
                </span>
                <span className="tabular-mono text-[#0A0A0A]">
                  {totals.shippingCents === 0
                    ? "Complimentary"
                    : formatMoneyCents(totals.shippingCents, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between text-[#8C8C8C]">
                <span>{totals.taxLabel}</span>
                <span className="tabular-mono">
                  {formatMoneyCents(totals.estimatedTaxCents, currencyCode)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E5E5E5] pt-2 text-[14px] font-semibold text-[#0A0A0A]">
                <span>Total ({currencyCode})</span>
                <span className="tabular-mono">
                  {formatMoneyCents(totals.totalCents, currencyCode)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {shopifyStatus.mode === "live" && cart?.checkoutUrl ? (
                <a
                  href={cart.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="drawer-shopify-checkout"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[2px] bg-[#0A0A0A] px-4 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#262626]"
                >
                  <span>Proceed to Shopify Checkout</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </a>
              ) : (
                <Link
                  href="/cart"
                  onClick={() => setCartDrawerOpen(false)}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[2px] bg-[#0A0A0A] px-4 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#262626]"
                >
                  <span>Review Preview Bag Summary</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
              )}

              <Link
                href="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="inline-flex h-9 w-full items-center justify-center rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-4 text-[12px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A]"
              >
                Open Full Shopping Bag
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
