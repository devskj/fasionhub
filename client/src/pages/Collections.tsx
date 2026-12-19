import React, { useMemo, useState } from "react";
import { Link, useParams, useSearch } from "wouter";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useStorefront } from "@/contexts/StorefrontContext";
import { MonoBadge } from "@/components/BrandMark";
import { ProductCard } from "@/components/ProductCard";
import { StorefrontLayout } from "@/components/StorefrontLayout";
import NotFound from "./NotFound";

type SortMode = "featured" | "price_asc" | "price_desc";

export default function Collections() {
  const params = useParams<{ handle?: string }>();
  const searchString = useSearch();
  const initialQuery = useMemo(() => {
    const sp = new URLSearchParams(searchString);
    return sp.get("q") ?? "";
  }, [searchString]);

  const { collections, products, studios } = useStorefront();

  const [query, setQuery] = useState(initialQuery);
  const [studioFilter, setStudioFilter] = useState<string>("all");
  const [sizeFilter, setSizeFilter] = useState<string>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("featured");

  const activeCollection = params.handle
    ? collections.find(c => c.handle === params.handle)
    : null;

  // Unknown collection handle -> render NotFound cleanly
  if (params.handle && collections.length > 0 && !activeCollection) {
    return <NotFound />;
  }

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    const scoped = activeCollection
      ? products.filter(p => p.collectionHandle === activeCollection.handle)
      : products;
    scoped.forEach(p => p.variants.forEach(v => set.add(v.size)));
    return Array.from(set);
  }, [products, activeCollection]);

  const filteredProducts = useMemo(() => {
    let list = activeCollection
      ? products.filter(p => p.collectionHandle === activeCollection.handle)
      : [...products];

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        p =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.variants.some(v => v.sku.toLowerCase().includes(q))
      );
    }

    if (studioFilter !== "all") {
      list = list.filter(p =>
        p.variants.some(
          v => v.availableForSale && v.pickupStudios.includes(studioFilter)
        )
      );
    }

    if (sizeFilter !== "all") {
      list = list.filter(p => p.variants.some(v => v.size === sizeFilter));
    }

    if (inStockOnly) {
      list = list.filter(p => p.variants.some(v => v.availableForSale));
    }

    if (sortMode === "price_asc") {
      list.sort((a, b) => a.priceCents - b.priceCents);
    } else if (sortMode === "price_desc") {
      list.sort((a, b) => b.priceCents - a.priceCents);
    }

    return list;
  }, [
    products,
    activeCollection,
    query,
    studioFilter,
    sizeFilter,
    inStockOnly,
    sortMode,
  ]);

  const clearFilters = () => {
    setQuery("");
    setStudioFilter("all");
    setSizeFilter("all");
    setInStockOnly(false);
    setSortMode("featured");
  };

  const hasActiveFilters =
    query.trim().length > 0 ||
    studioFilter !== "all" ||
    sizeFilter !== "all" ||
    inStockOnly;

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
        {/* Breadcrumb + Heading */}
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-2 text-[12px] text-[#8C8C8C]"
        >
          <Link href="/" className="hover:text-[#0A0A0A]">
            Home
          </Link>
          <span>/</span>
          <Link
            href="/collections"
            className={
              activeCollection ? "hover:text-[#0A0A0A]" : "text-[#0A0A0A]"
            }
          >
            Collections
          </Link>
          {activeCollection && (
            <>
              <span>/</span>
              <span className="text-[#0A0A0A]">{activeCollection.title}</span>
            </>
          )}
        </nav>

        <div className="border-b border-[#E5E5E5] pb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                {activeCollection ? activeCollection.title : "Full Catalog"}
              </h1>
              <p className="mt-1.5 max-w-[60ch] text-[14px] text-[#52525B]">
                {activeCollection
                  ? activeCollection.description
                  : "Twelve permanent architectural silhouettes and milled studio objects synced via the Shopify Storefront adapter."}
              </p>
            </div>
            <MonoBadge tone="tonal">
              <span className="tabular-mono">
                {filteredProducts.length} of {products.length} pieces
              </span>
            </MonoBadge>
          </div>
        </div>

        {/* Horizontal Snap Category Rail */}
        <div className="mt-6 border-b border-[#EAEAEA] pb-4">
          <div className="snap-rail gap-2">
            <Link
              href="/collections"
              className={`snap-start shrink-0 inline-flex h-10 items-center rounded-[2px] border px-4 text-[12px] font-medium whitespace-nowrap transition-colors ${
                !activeCollection
                  ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                  : "border-[#D4D4D8] bg-[#FFFFFF] text-[#0A0A0A] hover:border-[#0A0A0A]"
              }`}
            >
              All Collections ({products.length})
            </Link>
            {collections.map(col => {
              const active = activeCollection?.handle === col.handle;
              return (
                <Link
                  key={col.handle}
                  href={`/collections/${col.handle}`}
                  className={`snap-start shrink-0 inline-flex h-10 items-center rounded-[2px] border px-4 text-[12px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                      : "border-[#D4D4D8] bg-[#FFFFFF] text-[#0A0A0A] hover:border-[#0A0A0A]"
                  }`}
                >
                  {col.title} ({col.productCount})
                </Link>
              );
            })}
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C8C8C]"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Filter by title, material, or SKU..."
              aria-label="Filter catalog"
              className="h-10 w-full rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] pl-9 pr-3 text-[13px] text-[#0A0A0A] placeholder:text-[#8C8C8C] focus:border-[#0A0A0A] focus:outline-none"
            />
          </div>

          <div className="snap-rail items-center gap-2">
            {/* Studio Pickup Filter */}
            <button
              type="button"
              onClick={() => setStudioFilter("all")}
              className={`snap-start shrink-0 h-10 rounded-[2px] border px-3 text-[12px] font-medium whitespace-nowrap ${
                studioFilter === "all"
                  ? "border-[#0A0A0A] bg-[#F4F4F5] text-[#0A0A0A]"
                  : "border-[#E5E5E5] bg-[#FFFFFF] text-[#666666]"
              }`}
            >
              Any Fulfillment
            </button>
            {studios.map(s => (
              <button
                key={s.slug}
                type="button"
                onClick={() =>
                  setStudioFilter(prev => (prev === s.slug ? "all" : s.slug))
                }
                className={`snap-start shrink-0 h-10 rounded-[2px] border px-3 text-[12px] font-medium whitespace-nowrap ${
                  studioFilter === s.slug
                    ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                    : "border-[#E5E5E5] bg-[#FFFFFF] text-[#52525B] hover:border-[#0A0A0A]"
                }`}
              >
                {s.city} Pickup
              </button>
            ))}

            <select
              aria-label="Filter by size or edition"
              value={sizeFilter}
              onChange={e => setSizeFilter(e.target.value)}
              className="snap-start shrink-0 h-10 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[12px] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
            >
              <option value="all">All Sizes</option>
              {availableSizes.map(sz => (
                <option key={sz} value={sz}>
                  Size: {sz}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort products"
              value={sortMode}
              onChange={e => setSortMode(e.target.value as SortMode)}
              className="snap-start shrink-0 h-10 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[12px] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>

            <button
              type="button"
              onClick={() => setInStockOnly(v => !v)}
              className={`snap-start shrink-0 inline-flex h-10 items-center gap-1.5 rounded-[2px] border px-3 text-[12px] font-medium whitespace-nowrap ${
                inStockOnly
                  ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                  : "border-[#D4D4D8] bg-[#FFFFFF] text-[#0A0A0A]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>In Stock</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="snap-start shrink-0 inline-flex h-10 items-center gap-1 rounded-[2px] border border-[#E5E5E5] px-3 text-[12px] text-[#666666] hover:text-[#0A0A0A]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Product Grid — 2-col side-by-side on mobile, 4-col on desktop */}
        {filteredProducts.length === 0 ? (
          <div className="my-16 flex flex-col items-center justify-center rounded-[2px] border border-[#EAEAEA] bg-[#FAFAFA] px-6 py-16 text-center">
            <p className="text-[15px] font-medium text-[#0A0A0A]">
              No pieces match the active filters
            </p>
            <p className="mt-1 text-[13px] text-[#666666]">
              Clear your studio or size constraints to view the full permanent collection.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex h-10 items-center rounded-[2px] bg-[#0A0A0A] px-5 text-[12px] font-medium text-[#FFFFFF]"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {filteredProducts.map((product, idx) => (
              <ProductCard
                key={product.handle}
                product={product}
                eager={idx < 4}
              />
            ))}
          </div>
        )}
      </div>
    </StorefrontLayout>
  );
}
