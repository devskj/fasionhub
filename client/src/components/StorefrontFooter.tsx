import React from "react";
import { Link, useLocation } from "wouter";
import { computeStudioLiveStatus } from "@shared/studioHours";
import { useStorefront } from "@/contexts/StorefrontContext";
import { BrandMark, MonoBadge } from "./BrandMark";

export function StorefrontFooter() {
  const [, setLocation] = useLocation();
  const {
    studios,
    collections,
    now,
    shopifyStatus,
    demoAdminActive,
    enterDemoAdmin,
  } = useStorefront();

  const handleDemoAdmin = async () => {
    if (!demoAdminActive) {
      await enterDemoAdmin();
    }
    setLocation("/admin/overview");
  };

  return (
    <footer className="no-print border-t border-[#E5E5E5] bg-[#FAFAFA] text-[#0A0A0A]">
      <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <BrandMark />
            <p className="max-w-[34ch] text-[13px] leading-relaxed text-[#52525B]">
              Architectural wardrobe and minimalist studio objects crafted in
              small European runs. Distributed online and through our Zurich and
              Copenhagen flagship studios.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <MonoBadge
                tone={shopifyStatus.mode === "live" ? "solid" : "tonal"}
                dot
              >
                {shopifyStatus.mode === "live"
                  ? `Shopify Live (${shopifyStatus.storeDomain})`
                  : "Shopify Storefront Preview Mode"}
              </MonoBadge>
            </div>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8C8C8C] mb-4">
              Catalog
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#52525B]">
              <li>
                <Link
                  href="/collections"
                  className="hover:text-[#0A0A0A] transition-colors"
                >
                  All Pieces
                </Link>
              </li>
              {collections.map(col => (
                <li key={col.handle}>
                  <Link
                    href={`/collections/${col.handle}`}
                    className="hover:text-[#0A0A0A] transition-colors"
                  >
                    {col.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/lookbook"
                  className="hover:text-[#0A0A0A] transition-colors"
                >
                  Lookbook Archive
                </Link>
              </li>
            </ul>
          </div>

          {/* Flagship Pickup Studios */}
          <div className="lg:col-span-4">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8C8C8C] mb-4">
              Flagship Pickup Studios
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {studios.map(studio => {
                const live = computeStudioLiveStatus(studio, now);
                return (
                  <div
                    key={studio.slug}
                    className="border-t border-[#E5E5E5] pt-3 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href="/studios"
                        className="text-[13px] font-medium text-[#0A0A0A] hover:underline underline-offset-4"
                      >
                        {studio.city}
                      </Link>
                      <MonoBadge tone={live.isOpen ? "solid" : "outline"}>
                        {live.statusLabel}
                      </MonoBadge>
                    </div>
                    <p className="text-[12px] text-[#666666]">
                      {studio.addressLine}, {studio.postalCode}
                    </p>
                    <p className="tabular-mono text-[11px] text-[#8C8C8C]">
                      {live.localTime} {live.timezoneAbbr} · {live.todayHoursLabel}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Client Service */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8C8C8C] mb-4">
              Client Service
            </h3>
            <ul className="space-y-2.5 text-[13px] text-[#52525B]">
              <li>
                <Link href="/about" className="hover:text-[#0A0A0A]">
                  About Nori &amp; Co.
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="hover:text-[#0A0A0A]">
                  Shipping &amp; Pickup
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-[#0A0A0A]">
                  Returns &amp; Exchanges
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[#0A0A0A]">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#0A0A0A]">
                  Studio Appointments
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleDemoAdmin}
                  className="text-left text-[#0A0A0A] font-medium hover:underline underline-offset-4"
                >
                  {demoAdminActive ? "Open Admin Console" : "Try Demo Admin"}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#E5E5E5] pt-6 text-[12px] text-[#8C8C8C] sm:flex-row sm:items-center sm:justify-between">
          <p className="tabular-mono">
            © {new Date().getUTCFullYear()} Nori &amp; Co. · Zurich &amp; Copenhagen
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-[#0A0A0A]">
              Privacy Notice
            </Link>
            <Link href="/terms" className="hover:text-[#0A0A0A]">
              Terms of Sale
            </Link>
            <Link href="/admin/shopify-setup" className="hover:text-[#0A0A0A]">
              Shopify Readiness
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
