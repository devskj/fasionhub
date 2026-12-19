import React from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { MEDIA } from "@shared/media";
import { StorefrontLayout } from "@/components/StorefrontLayout";

const WORKSHOPS = [
  {
    region: "Biella, Italy",
    craft: "Double-Faced Virgin Wool",
    detail:
      "620 gsm melton and 290 gsm Super 120s worsted wool woven in fourth-generation family mills using alpine water finishing.",
  },
  {
    region: "St. Gallen, Switzerland",
    craft: "3-Layer Weather Membranes",
    detail:
      "Matte 20,000 mm technical shells engineered without reflective sheen so storm outerwear pairs effortlessly with tailoring.",
  },
  {
    region: "Bornholm, Denmark",
    craft: "Basalt Stoneware",
    detail:
      "Iron-rich clay wheel-thrown by hand and vitrified at 1,260 °C for unglazed mineral exteriors and satin food-safe interiors.",
  },
  {
    region: "Aarau & Winterthur, Switzerland",
    craft: "CNC Anodized Metals",
    detail:
      "6061 aluminum bar stock and 316L stainless steel plates precision-milled in numbered runs for domestic lighting and desk trays.",
  },
];

export default function About() {
  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-[#E5E5E5] pb-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
              Founded in Zurich · Expanded to Copenhagen
            </p>
            <h1 className="font-display text-[34px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#0A0A0A]">
              Permanent architecture for wardrobe and studio.
            </h1>
            <p className="max-w-[54ch] text-[15px] leading-relaxed text-[#52525B]">
              Nori &amp; Co. designs twelve foundational silhouettes and
              milled domestic objects produced without seasonal markdown cycles.
              Every garment and instrument is built to live in quiet dialogue
              with concrete, timber, and natural daylight.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/collections"
                className="inline-flex h-11 items-center gap-2 rounded-[2px] bg-[#0A0A0A] px-5 text-[13px] font-medium text-[#FFFFFF]"
              >
                <span>View Permanent Catalog</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <Link
                href="/studios"
                className="inline-flex h-11 items-center rounded-[2px] border border-[#0A0A0A] px-5 text-[13px] font-medium text-[#0A0A0A]"
              >
                Visit Zurich &amp; Copenhagen
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 aspect-[4/3] overflow-hidden bg-[#F4F4F5]">
            <img
              src={MEDIA.STUDIO_COPENHAGEN}
              alt="Nori & Co. Copenhagen flagship gallery interior"
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Workshop Provenance Grid */}
        <section className="py-14 border-b border-[#E5E5E5]">
          <h2 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[#0A0A0A] mb-8">
            Production &amp; Material Provenance
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKSHOPS.map((w, idx) => (
              <div
                key={w.region}
                className="flex flex-col justify-between rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-5"
              >
                <div>
                  <span className="tabular-mono text-[11px] text-[#8C8C8C]">
                    0{idx + 1} · {w.region}
                  </span>
                  <h3 className="mt-2 text-[16px] font-semibold text-[#0A0A0A]">
                    {w.craft}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#52525B]">
                    {w.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Retail Philosophy */}
        <section className="py-14 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[#0A0A0A]">
              Unified Online &amp; Studio Inventory
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4 text-[14px] leading-relaxed text-[#52525B] max-w-[62ch]">
            <p>
              Our digital storefront connects directly to Shopify Storefront
              inventory so availability reflects what hangs on our brushed steel
              rails on Talstrasse and Bredgade. Clients can reserve a piece
              online and collect it pressed and steamed within two to three hours.
            </p>
            <p>
              All tailored trousers carry unfinished hem reserves with
              complimentary studio hemming performed on site in both Zurich and
              Copenhagen.
            </p>
          </div>
        </section>
      </div>
    </StorefrontLayout>
  );
}
