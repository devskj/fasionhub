import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Search, X } from "lucide-react";
import { formatMoneyCents } from "@shared/cartTotals";
import { useStorefront } from "@/contexts/StorefrontContext";

export function PredictiveSearchModal() {
  const { searchOpen, setSearchOpen, products, collections } = useStorefront();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!searchOpen) return;
    setQuery("");
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [searchOpen, setSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        products: products.slice(0, 6),
        collections: collections.slice(0, 4),
      };
    }
    return {
      products: products
        .filter(
          p =>
            p.title.toLowerCase().includes(q) ||
            p.subtitle.toLowerCase().includes(q) ||
            p.material.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.collectionTitle.toLowerCase().includes(q) ||
            p.variants.some(v => v.sku.toLowerCase().includes(q))
        )
        .slice(0, 6),
      collections: collections.filter(
        c =>
          c.title.toLowerCase().includes(q) ||
          c.subtitle.toLowerCase().includes(q)
      ),
    };
  }, [query, products, collections]);

  if (!searchOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Predictive catalog search"
    >
      <div
        className="fixed inset-0 bg-[#0A0A0A]/45"
        onClick={() => setSearchOpen(false)}
      />

      <div className="relative z-10 w-full max-w-[680px] rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF]">
        <div className="flex items-center gap-3 border-b border-[#E5E5E5] px-4 py-3.5">
          <Search className="h-4 w-4 text-[#52525B] shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search pieces, materials, or SKU (e.g. wool, carafe, NC-OW-01)..."
            className="w-full bg-transparent text-[14px] text-[#0A0A0A] placeholder:text-[#8C8C8C] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#E5E5E5] text-[#0A0A0A] hover:border-[#0A0A0A]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4 sm:p-5 space-y-5">
          {results.collections.length > 0 && (
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8C8C8C] mb-2">
                Collections
              </p>
              <div className="flex flex-wrap gap-2">
                {results.collections.map(c => (
                  <Link
                    key={c.handle}
                    href={`/collections/${c.handle}`}
                    onClick={() => setSearchOpen(false)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[2px] border border-[#D4D4D8] bg-[#FAFAFA] px-3 text-[12px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A]"
                  >
                    <span>{c.title}</span>
                    <span className="tabular-mono text-[11px] text-[#8C8C8C]">
                      ({c.productCount})
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8C8C8C]">
                {query.trim() ? `Matches (${results.products.length})` : "Permanent Highlights"}
              </p>
              <Link
                href={
                  query.trim()
                    ? `/collections?q=${encodeURIComponent(query.trim())}`
                    : "/collections"
                }
                onClick={() => setSearchOpen(false)}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0A0A0A] hover:underline"
              >
                <span>View all in Catalog</span>
                <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
              </Link>
            </div>

            {results.products.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#666666]">
                No pieces matched &ldquo;{query}&rdquo;. Try searching by wool,
                stoneware, aluminum, or calfskin.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.products.map(p => (
                  <Link
                    key={p.handle}
                    href={`/products/${p.handle}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3 rounded-[2px] border border-[#EAEAEA] p-2 hover:border-[#0A0A0A] transition-colors"
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.imageAlt}
                      className="h-16 w-12 shrink-0 object-cover bg-[#F4F4F5]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-[#0A0A0A] truncate">
                        {p.title}
                      </p>
                      <p className="text-[11px] text-[#666666] truncate">
                        {p.material}
                      </p>
                      <div className="mt-0.5 flex items-center justify-between text-[11px]">
                        <span className="tabular-mono text-[#8C8C8C]">
                          {p.variants[0]?.sku}
                        </span>
                        <span className="tabular-mono font-medium text-[#0A0A0A]">
                          {formatMoneyCents(p.priceCents, p.currencyCode)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
