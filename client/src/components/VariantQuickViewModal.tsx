import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Check, X } from "lucide-react";
import { formatMoneyCents } from "@shared/cartTotals";
import { computeStudioLiveStatus } from "@shared/studioHours";
import { useStorefront } from "@/contexts/StorefrontContext";
import { MonoBadge } from "./BrandMark";

export function VariantQuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    cartMutating,
    studios,
    now,
  } = useStorefront();

  const [selectedVariantId, setSelectedVariantId] = useState<string>("");

  useEffect(() => {
    if (!quickViewProduct) return;
    const firstAvailable =
      quickViewProduct.variants.find(v => v.availableForSale) ??
      quickViewProduct.variants[0];
    setSelectedVariantId(firstAvailable?.id ?? "");

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickViewProduct(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quickViewProduct, setQuickViewProduct]);

  if (!quickViewProduct) return null;

  const variant =
    quickViewProduct.variants.find(v => v.id === selectedVariantId) ??
    quickViewProduct.variants[0];

  const handleAdd = async () => {
    if (!variant || !variant.availableForSale) return;
    await addToCart(variant.id, 1, true);
    setQuickViewProduct(null);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${quickViewProduct.title}`}
    >
      <div
        className="fixed inset-0 bg-[#0A0A0A]/45"
        onClick={() => setQuickViewProduct(null)}
      />

      <div className="relative z-10 grid w-full max-w-[780px] grid-cols-1 md:grid-cols-12 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] overflow-hidden max-h-[90vh]">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#E5E5E5] bg-[#FFFFFF] text-[#0A0A0A] hover:border-[#0A0A0A]"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>

        <div className="md:col-span-5 aspect-[4/3] md:aspect-auto bg-[#F4F4F5]">
          <img
            src={quickViewProduct.imageUrl}
            alt={quickViewProduct.imageAlt}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="md:col-span-7 flex flex-col justify-between overflow-y-auto p-5 sm:p-6">
          <div className="space-y-4">
            <div>
              <p className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#8C8C8C]">
                {quickViewProduct.collectionTitle} · {variant?.sku}
              </p>
              <h2 className="mt-1 font-display text-[20px] font-semibold tracking-[-0.02em] text-[#0A0A0A]">
                {quickViewProduct.title}
              </h2>
              <p className="mt-1 tabular-mono text-[16px] font-medium text-[#0A0A0A]">
                {formatMoneyCents(
                  variant?.priceCents ?? quickViewProduct.priceCents,
                  variant?.currencyCode ?? quickViewProduct.currencyCode
                )}
              </p>
            </div>

            <p className="text-[13px] leading-relaxed text-[#52525B]">
              {quickViewProduct.description}
            </p>

            {/* Variant Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[12px] font-medium text-[#0A0A0A]">
                  Size / Edition
                </span>
                {variant && (
                  <MonoBadge
                    tone={variant.availableForSale ? "solid" : "outline"}
                  >
                    {variant.availableForSale
                      ? variant.quantityAvailable > 0
                        ? `In Stock (${variant.quantityAvailable})`
                        : "In Stock"
                      : "Sold Out"}
                  </MonoBadge>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {quickViewProduct.variants.map(v => {
                  const selected = v.id === variant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`h-10 min-w-[68px] rounded-[2px] border px-3 text-[12px] font-medium transition-colors ${
                        selected
                          ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                          : v.availableForSale
                            ? "border-[#D4D4D8] bg-[#FFFFFF] text-[#0A0A0A] hover:border-[#0A0A0A]"
                            : "border-[#E5E5E5] bg-[#FAFAFA] text-[#8C8C8C] line-through"
                      }`}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Studio Pickup Readiness */}
            {variant && studios.length > 0 && (
              <div className="border-t border-[#EAEAEA] pt-3 space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#8C8C8C]">
                  Flagship Studio Pickup
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {studios.map(studio => {
                    const live = computeStudioLiveStatus(studio, now);
                    const availableHere =
                      variant.availableForSale &&
                      variant.pickupStudios.includes(studio.slug);
                    return (
                      <div
                        key={studio.slug}
                        className="rounded-[2px] border border-[#EAEAEA] bg-[#FAFAFA] p-2.5"
                      >
                        <div className="flex items-center justify-between text-[12px] font-medium text-[#0A0A0A]">
                          <span>{studio.city}</span>
                          {availableHere ? (
                            <Check className="h-3.5 w-3.5" strokeWidth={2} />
                          ) : (
                            <span className="text-[10px] text-[#8C8C8C]">—</span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#666666]">
                          {availableHere
                            ? studio.pickupLeadTime
                            : "Courier dispatch only"}
                        </p>
                        <p className="mt-0.5 tabular-mono text-[10px] text-[#8C8C8C]">
                          {live.statusLabel} · {live.localTime}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col sm:flex-row gap-2.5 pt-4 border-t border-[#EAEAEA]">
            <button
              type="button"
              disabled={!variant?.availableForSale || cartMutating}
              onClick={handleAdd}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-[2px] bg-[#0A0A0A] px-5 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#262626] disabled:bg-[#E5E5E5] disabled:text-[#8C8C8C]"
            >
              {variant?.availableForSale
                ? `Add to Bag — ${formatMoneyCents(variant.priceCents, variant.currencyCode)}`
                : "Unavailable"}
            </button>
            <Link
              href={`/products/${quickViewProduct.handle}`}
              onClick={() => setQuickViewProduct(null)}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[2px] border border-[#D4D4D8] px-4 text-[12px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A]"
            >
              <span>Full Details</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
