import React from "react";
import { Link } from "wouter";
import { Plus } from "lucide-react";
import { formatMoneyCents } from "@shared/cartTotals";
import type { StorefrontProduct } from "@shared/types";
import { useStorefront } from "@/contexts/StorefrontContext";
import { MonoBadge } from "./BrandMark";

export function ProductCard({
  product,
  eager = false,
}: {
  product: StorefrontProduct;
  eager?: boolean;
}) {
  const { setQuickViewProduct, selectedStudioSlug, studios } = useStorefront();
  const availableVariants = product.variants.filter(v => v.availableForSale);
  const readyAtSelectedStudio = availableVariants.some(v =>
    v.pickupStudios.includes(selectedStudioSlug)
  );
  const selectedStudio = studios.find(s => s.slug === selectedStudioSlug);

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F4F4F5]">
        <Link
          href={`/products/${product.handle}`}
          className="block h-full w-full"
          aria-label={product.title}
        >
          <img
            src={product.imageUrl}
            alt={product.imageAlt}
            loading={eager ? "eager" : "lazy"}
            decoding={eager ? "sync" : "async"}
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02]"
          />
        </Link>

        {/* Minimal quick-view trigger */}
        <button
          type="button"
          onClick={() => setQuickViewProduct(product)}
          aria-label={`Quick view ${product.title}`}
          className="absolute bottom-2.5 right-2.5 inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF]/95 px-2.5 text-[11px] font-medium text-[#0A0A0A] transition-colors hover:bg-[#0A0A0A] hover:text-[#FFFFFF]"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span className="hidden sm:inline">Quick View</span>
        </button>

        {availableVariants.length === 0 && (
          <div className="absolute left-2.5 top-2.5">
            <MonoBadge tone="outline">Sold Out</MonoBadge>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/products/${product.handle}`}
            className="text-[13px] sm:text-[14px] font-medium leading-snug text-[#0A0A0A] hover:underline underline-offset-4 line-clamp-2"
          >
            {product.title}
          </Link>
          <span className="tabular-mono shrink-0 text-[13px] sm:text-[14px] font-medium text-[#0A0A0A]">
            {formatMoneyCents(product.priceCents, product.currencyCode)}
          </span>
        </div>

        <p className="text-[12px] text-[#666666] line-clamp-1">
          {product.material}
        </p>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5 pt-1 text-[11px] text-[#8C8C8C]">
          <span className="tabular-mono">
            {product.variants.length}{" "}
            {product.variants.length === 1 ? "edition" : "sizes"}
          </span>
          {selectedStudio && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#52525B]">
              <span
                className={
                  readyAtSelectedStudio
                    ? "h-1.5 w-1.5 rounded-full bg-[#0A0A0A]"
                    : "h-1.5 w-1.5 rounded-full border border-[#8C8C8C]"
                }
              />
              {readyAtSelectedStudio
                ? `${selectedStudio.city} pickup`
                : "Courier only"}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
