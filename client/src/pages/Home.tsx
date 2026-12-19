import React from "react";
import { Link } from "wouter";
import { ArrowRight, MapPin } from "lucide-react";
import { computeStudioLiveStatus } from "@shared/studioHours";
import { MEDIA } from "@shared/media";
import { useStorefront } from "@/contexts/StorefrontContext";
import { MonoBadge } from "@/components/BrandMark";
import { ProductCard } from "@/components/ProductCard";
import { StorefrontLayout } from "@/components/StorefrontLayout";

export default function Home() {
  const {
    merchandising,
    studios,
    collections,
    products,
    lookbooks,
    now,
    selectedStudioSlug,
    setSelectedStudioSlug,
    shopifyStatus,
  } = useStorefront();

  const featuredProducts = products.filter(p => p.featured).slice(0, 8);

  return (
    <StorefrontLayout>
      {/* 1. Asymmetric Swiss Gallery Hero — Fits cleanly above the fold */}
      <section className="border-b border-[#E5E5E5] bg-[#FFFFFF]">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 lg:grid-cols-12">
          <div className="flex flex-col justify-between px-4 py-10 sm:px-6 lg:col-span-6 lg:px-10 lg:py-14 lg:border-r lg:border-[#E5E5E5]">
            <div className="space-y-5">
              <p className="tabular-mono text-[11px] uppercase tracking-[0.16em] text-[#8C8C8C]">
                Zurich · Copenhagen · Permanent Collection
              </p>

              <h1 className="font-display text-[34px] sm:text-[44px] lg:text-[52px] font-semibold leading-[1.06] tracking-[-0.03em] text-[#0A0A0A] max-w-[16ch]">
                {merchandising.heroHeadline}
              </h1>

              <p className="max-w-[44ch] text-[15px] leading-relaxed text-[#52525B]">
                {merchandising.heroSubtext}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/collections"
                  className="inline-flex h-11 items-center gap-2 rounded-[2px] bg-[#0A0A0A] px-6 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#262626] transition-colors whitespace-nowrap"
                >
                  <span>Explore Catalog</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/studios"
                  className="inline-flex h-11 items-center gap-2 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-5 text-[13px] font-medium text-[#0A0A0A] hover:bg-[#FAFAFA] transition-colors whitespace-nowrap"
                >
                  <span>Studio Pickup</span>
                </Link>
              </div>
            </div>

            {/* 2-Column Mobile Metric Strip (non-linear mobile layout) */}
            <div className="mt-8 grid grid-cols-2 gap-3 border-t border-[#EAEAEA] pt-6 sm:grid-cols-4">
              <div>
                <p className="tabular-mono text-[18px] font-semibold text-[#0A0A0A]">
                  {products.length}
                </p>
                <p className="text-[11px] text-[#666666]">Permanent Pieces</p>
              </div>
              <div>
                <p className="tabular-mono text-[18px] font-semibold text-[#0A0A0A]">
                  {collections.length}
                </p>
                <p className="text-[11px] text-[#666666]">Core Collections</p>
              </div>
              <div>
                <p className="tabular-mono text-[18px] font-semibold text-[#0A0A0A]">
                  2–3h
                </p>
                <p className="text-[11px] text-[#666666]">Studio Pickup</p>
              </div>
              <div>
                <p className="tabular-mono text-[18px] font-semibold text-[#0A0A0A]">
                  {shopifyStatus.mode === "live" ? "Live" : "Preview"}
                </p>
                <p className="text-[11px] text-[#666666]">Shopify Cart API</p>
              </div>
            </div>
          </div>

          {/* Right: Full-bleed Monochrome Editorial Hero Image (eager-loaded) */}
          <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[540px] lg:col-span-6 overflow-hidden bg-[#F4F4F5]">
            <img
              src={MEDIA.HERO_GALLERY}
              alt="Tarin House architectural black virgin wool overcoat in Zurich gallery light"
              loading="eager"
              decoding="sync"
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* 2. Live Multi-Branch Flagship Studio Selector Bar (2-col on mobile!) */}
      <section className="border-b border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-[#0A0A0A]">
                Flagship Studio Pickup Availability
              </h2>
              <p className="text-[12px] text-[#666666]">
                Select a studio to filter same-day pickup readiness across the catalog.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:flex lg:items-center">
              {studios.map(studio => {
                const live = computeStudioLiveStatus(studio, now);
                const selected = studio.slug === selectedStudioSlug;
                return (
                  <button
                    key={studio.slug}
                    type="button"
                    onClick={() => setSelectedStudioSlug(studio.slug)}
                    data-testid={`studio-pill-${studio.code}`}
                    className={`flex flex-col gap-1.5 rounded-[2px] border p-3 text-left transition-colors lg:min-w-[270px] ${
                      selected
                        ? "border-[#0A0A0A] bg-[#FFFFFF]"
                        : "border-[#E5E5E5] bg-[#FFFFFF]/70 hover:border-[#0A0A0A]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0A0A0A]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                        <span>{studio.city}</span>
                      </span>
                      <MonoBadge tone={live.isOpen ? "solid" : "outline"} dot>
                        {live.statusLabel}
                      </MonoBadge>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="tabular-mono text-[#52525B]">
                        {live.localTime} {live.timezoneAbbr}
                      </span>
                      <span className="text-[#8C8C8C] truncate">
                        {live.todayHoursLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Collections — 2-col on mobile, 4-col on desktop */}
      <section className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 border-b border-[#EAEAEA] pb-4 mb-8">
          <h2 className="font-display text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
            Collections
          </h2>
          <Link
            href="/collections"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0A0A0A] hover:underline underline-offset-4 whitespace-nowrap"
          >
            <span>All {products.length} Pieces</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {collections.map(col => (
            <Link
              key={col.handle}
              href={`/collections/${col.handle}`}
              className="group flex flex-col"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F4F4F5]">
                <img
                  src={col.heroImageUrl}
                  alt={col.title}
                  loading="eager"
                  decoding="sync"
                  className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <h3 className="text-[14px] sm:text-[15px] font-medium text-[#0A0A0A] group-hover:underline underline-offset-4">
                  {col.title}
                </h3>
                <span className="tabular-mono text-[11px] text-[#8C8C8C]">
                  {String(col.productCount).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[#666666] line-clamp-1">
                {col.subtitle}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Curated Catalog Grid — 2-col side-by-side on mobile, 4-col on desktop */}
      <section className="border-t border-[#E5E5E5] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 border-b border-[#EAEAEA] pb-4 mb-8">
            <div>
              <h2 className="font-display text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                Selected Permanent Pieces
              </h2>
              <p className="mt-1 text-[13px] text-[#666666]">
                Click Quick View on any piece to inspect size availability and studio pickup lead times.
              </p>
            </div>
            <Link
              href="/collections"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0A0A0A] hover:underline underline-offset-4 whitespace-nowrap"
            >
              <span>Filter Catalog</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {featuredProducts.map((product, idx) => (
              <ProductCard key={product.handle} product={product} eager={idx < 4} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Editorial Lookbook — Contained horizontal snap rail on mobile, 3-col gallery on desktop */}
      <section className="border-t border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 border-b border-[#E5E5E5] pb-4 mb-8">
            <div>
              <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C] mb-1">
                Editorial Studies
              </p>
              <h2 className="font-display text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                Lookbook Archive
              </h2>
            </div>
            <Link
              href="/lookbook"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0A0A0A] hover:underline underline-offset-4 whitespace-nowrap"
            >
              <span>All Studies</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>

          <div className="snap-rail gap-4 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible">
            {lookbooks.map(story => (
              <Link
                key={story.slug}
                href={`/lookbook/${story.slug}`}
                className="group snap-start shrink-0 w-[78vw] sm:w-[46vw] lg:w-auto flex flex-col"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#F4F4F5]">
                  <img
                    src={story.heroImageUrl}
                    alt={story.title}
                    loading="eager"
                    className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="mt-3.5 flex items-center justify-between text-[11px] text-[#8C8C8C]">
                  <span className="tabular-mono uppercase tracking-[0.08em]">
                    {story.season}
                  </span>
                  <span className="tabular-mono">
                    {story.featuredProductHandles.length} linked pieces
                  </span>
                </div>
                <h3 className="mt-1 font-display text-[18px] font-semibold tracking-[-0.02em] text-[#0A0A0A] group-hover:underline underline-offset-4">
                  {story.title}
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#52525B] line-clamp-2">
                  {story.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Flagship Studios Feature Split */}
      <section className="border-t border-[#E5E5E5] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {studios.map(studio => {
              const live = computeStudioLiveStatus(studio, now);
              return (
                <article
                  key={studio.slug}
                  className="grid grid-cols-1 sm:grid-cols-12 border border-[#E5E5E5] rounded-[2px] overflow-hidden"
                >
                  <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-[#F4F4F5]">
                    <img
                      src={studio.imageUrl}
                      alt={studio.name}
                      loading="eager"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-7 flex flex-col justify-between p-5 sm:p-6">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-mono text-[11px] text-[#8C8C8C]">
                          {studio.code} · {studio.timezone}
                        </span>
                        <MonoBadge tone={live.isOpen ? "solid" : "outline"} dot>
                          {live.statusLabel}
                        </MonoBadge>
                      </div>
                      <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[#0A0A0A]">
                        {studio.name}
                      </h3>
                      <p className="text-[13px] text-[#52525B]">
                        {studio.addressLine}, {studio.postalCode}, {studio.country}
                      </p>
                      <p className="tabular-mono text-[12px] text-[#666666]">
                        Local time: {live.localTime} {live.timezoneAbbr} ·{" "}
                        {live.nextChangeLabel}
                      </p>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-3 pt-4 border-t border-[#EAEAEA]">
                      <Link
                        href="/studios"
                        className="inline-flex h-9 items-center rounded-[2px] bg-[#0A0A0A] px-4 text-[12px] font-medium text-[#FFFFFF] hover:bg-[#262626]"
                      >
                        Studio Hours
                      </Link>
                      <Link
                        href={`/contact?studio=${studio.slug}&topic=private_appointment`}
                        className="inline-flex h-9 items-center rounded-[2px] border border-[#D4D4D8] px-4 text-[12px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A]"
                      >
                        Book Fitting
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </StorefrontLayout>
  );
}
