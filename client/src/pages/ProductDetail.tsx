import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { Check, MapPin, Minus, Plus } from "lucide-react";
import { formatMoneyCents } from "@shared/cartTotals";
import { computeStudioLiveStatus } from "@shared/studioHours";
import { useStorefront } from "@/contexts/StorefrontContext";
import { MonoBadge } from "@/components/BrandMark";
import { ProductCard } from "@/components/ProductCard";
import { StorefrontLayout } from "@/components/StorefrontLayout";
import NotFound from "./NotFound";

export default function ProductDetail() {
  const params = useParams<{ handle: string }>();
  const { products, studios, now, addToCart, cartMutating, shopifyStatus } =
    useStorefront();

  const product = useMemo(
    () => products.find(p => p.handle === params.handle) ?? null,
    [products, params.handle]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [activeImage, setActiveImage] = useState<string>("");

  useEffect(() => {
    if (!product) return;
    const firstAvailable =
      product.variants.find(v => v.availableForSale) ?? product.variants[0];
    setSelectedVariantId(firstAvailable?.id ?? "");
    setQuantity(1);
    setActiveImage(product.imageUrl);
  }, [product]);

  if (products.length > 0 && !product) {
    return <NotFound />;
  }

  if (!product) {
    return (
      <StorefrontLayout>
        <div className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6 lg:px-8">
          <div className="h-[520px] w-full bg-[#F4F4F5] animate-pulse" />
        </div>
      </StorefrontLayout>
    );
  }

  const variant =
    product.variants.find(v => v.id === selectedVariantId) ??
    product.variants[0];

  const galleryImages = [
    product.imageUrl,
    ...(product.secondaryImageUrl ? [product.secondaryImageUrl] : []),
  ];

  const relatedProducts = products
    .filter(
      p =>
        p.handle !== product.handle &&
        (p.collectionHandle === product.collectionHandle || p.featured)
    )
    .slice(0, 4);

  const handleAdd = async () => {
    if (!variant || !variant.availableForSale) return;
    await addToCart(variant.id, quantity, true);
  };

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-[12px] text-[#8C8C8C]"
        >
          <Link href="/" className="hover:text-[#0A0A0A]">
            Home
          </Link>
          <span>/</span>
          <Link href="/collections" className="hover:text-[#0A0A0A]">
            Collections
          </Link>
          <span>/</span>
          <Link
            href={`/collections/${product.collectionHandle}`}
            className="hover:text-[#0A0A0A]"
          >
            {product.collectionTitle}
          </Link>
          <span>/</span>
          <span className="text-[#0A0A0A]">{product.title}</span>
        </nav>

        {/* Main 2-Column Gallery + Buy Box */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left: Studio Photography */}
          <div className="lg:col-span-7 space-y-3">
            <div className="aspect-[3/4] w-full overflow-hidden bg-[#F4F4F5]">
              <img
                src={activeImage || product.imageUrl}
                alt={product.imageAlt}
                loading="eager"
                decoding="sync"
                className="h-full w-full object-cover object-center"
              />
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {galleryImages.map((img, i) => (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    aria-label={`View image ${i + 1}`}
                    className={`aspect-[3/4] overflow-hidden border bg-[#F4F4F5] ${
                      (activeImage || product.imageUrl) === img
                        ? "border-[#0A0A0A]"
                        : "border-[#E5E5E5] opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.title} view ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Architectural Buy Column */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="border-b border-[#E5E5E5] pb-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#8C8C8C]">
                  {product.collectionTitle} · {variant?.sku}
                </span>
                <MonoBadge
                  tone={variant?.availableForSale ? "solid" : "outline"}
                >
                  {variant?.availableForSale
                    ? variant.quantityAvailable > 0
                      ? `In Stock (${variant.quantityAvailable})`
                      : "In Stock"
                    : "Sold Out"}
                </MonoBadge>
              </div>

              <h1 className="font-display text-[28px] sm:text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#0A0A0A]">
                {product.title}
              </h1>

              <p className="mt-1.5 text-[14px] text-[#52525B]">
                {product.subtitle}
              </p>

              <div className="mt-4 flex items-baseline justify-between">
                <p className="tabular-mono text-[22px] font-semibold text-[#0A0A0A]">
                  {formatMoneyCents(
                    variant?.priceCents ?? product.priceCents,
                    variant?.currencyCode ?? product.currencyCode
                  )}
                </p>
                <span className="text-[11px] text-[#8C8C8C]">
                  VAT included · {product.origin}
                </span>
              </div>
            </div>

            {/* Size / Finish Selector */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[12px] font-medium text-[#0A0A0A]">
                  Select Size / Edition:{" "}
                  <span className="font-normal text-[#666666]">
                    {variant?.title}
                  </span>
                </span>
                <Link
                  href={`/contact?topic=sizing&product=${product.handle}`}
                  className="text-[12px] text-[#52525B] underline underline-offset-4 hover:text-[#0A0A0A]"
                >
                  Sizing Inquiry
                </Link>
              </div>

              <div className="flex flex-wrap gap-2">
                {product.variants.map(v => {
                  const selected = v.id === variant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      data-testid={`variant-btn-${v.sku}`}
                      className={`h-11 min-w-[74px] rounded-[2px] border px-3.5 text-[13px] font-medium transition-colors ${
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

            {/* Quantity + Add to Bag */}
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 items-center rounded-[2px] border border-[#D4D4D8]">
                <button
                  type="button"
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex h-full w-10 items-center justify-center text-[#0A0A0A] hover:bg-[#F4F4F5]"
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
                <span className="tabular-mono w-9 text-center text-[13px] font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(q => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                  className="inline-flex h-full w-10 items-center justify-center text-[#0A0A0A] hover:bg-[#F4F4F5]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>

              <button
                type="button"
                disabled={!variant?.availableForSale || cartMutating}
                onClick={handleAdd}
                data-testid="pdp-add-to-bag"
                className="inline-flex h-12 flex-1 items-center justify-center rounded-[2px] bg-[#0A0A0A] px-6 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#262626] disabled:bg-[#E5E5E5] disabled:text-[#8C8C8C] transition-colors"
              >
                {variant?.availableForSale
                  ? `Add to Bag — ${formatMoneyCents(
                      variant.priceCents * quantity,
                      variant.currencyCode
                    )}`
                  : "Currently Unavailable"}
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#666666]">
              <span>
                {shopifyStatus.mode === "live"
                  ? "Live Shopify Cart API & Hosted Checkout"
                  : "Persistent Preview Bag · Connect Shopify for live checkout"}
              </span>
              <Link
                href="/shipping"
                className="underline underline-offset-4 hover:text-[#0A0A0A]"
              >
                Delivery Policy
              </Link>
            </div>

            {/* Description */}
            <div className="border-t border-[#E5E5E5] pt-5">
              <p className="text-[14px] leading-relaxed text-[#52525B]">
                {product.description}
              </p>
            </div>

            {/* Multi-Branch Live Studio Pickup Matrix (2-column on mobile!) */}
            {variant && studios.length > 0 && (
              <div className="border-t border-[#E5E5E5] pt-5">
                <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#0A0A0A] mb-3">
                  Flagship Studio Pickup
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {studios.map(studio => {
                    const live = computeStudioLiveStatus(studio, now);
                    const availableHere =
                      variant.availableForSale &&
                      variant.pickupStudios.includes(studio.slug);
                    return (
                      <div
                        key={studio.slug}
                        className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0A0A0A]">
                            <MapPin className="h-3 w-3" strokeWidth={1.75} />
                            {studio.city}
                          </span>
                          <MonoBadge tone={live.isOpen ? "solid" : "outline"}>
                            {live.isOpen ? "Open" : "Closed"}
                          </MonoBadge>
                        </div>
                        <p className="text-[12px] font-medium text-[#0A0A0A]">
                          {availableHere ? (
                            <span className="inline-flex items-center gap-1">
                              <Check className="h-3.5 w-3.5" strokeWidth={2} />
                              {studio.pickupLeadTime}
                            </span>
                          ) : (
                            <span className="text-[#8C8C8C]">
                              Courier dispatch only
                            </span>
                          )}
                        </p>
                        <p className="tabular-mono text-[10px] text-[#666666]">
                          {live.localTime} {live.timezoneAbbr} ·{" "}
                          {live.todayHoursLabel}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2-Column Material & Construction Spec Cards */}
            <div className="border-t border-[#E5E5E5] pt-5">
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#0A0A0A] mb-3">
                Material &amp; Construction
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {product.specs.map(spec => (
                  <div
                    key={spec.label}
                    className="rounded-[2px] border border-[#EAEAEA] bg-[#FFFFFF] p-3"
                  >
                    <p className="text-[11px] text-[#8C8C8C]">{spec.label}</p>
                    <p className="mt-1 tabular-mono text-[15px] font-semibold text-[#0A0A0A]">
                      {spec.value}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#666666]">
                      {spec.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Care Guidance */}
            <div className="border-t border-[#E5E5E5] pt-5">
              <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#0A0A0A] mb-2">
                Care &amp; Longevity
              </h2>
              <ul className="space-y-1.5 text-[13px] text-[#52525B]">
                {product.careNotes.map(note => (
                  <li key={note}>· {note}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Related Pieces */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-[#E5E5E5] pt-12">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#0A0A0A] mb-6">
              Paired Pieces
            </h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
              {relatedProducts.map(rel => (
                <ProductCard key={rel.handle} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </StorefrontLayout>
  );
}
