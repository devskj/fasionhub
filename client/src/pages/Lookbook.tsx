import React from "react";
import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { useStorefront } from "@/contexts/StorefrontContext";
import { StorefrontLayout } from "@/components/StorefrontLayout";

export default function Lookbook() {
  const { lookbooks } = useStorefront();

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
            Zurich · Copenhagen Archive
          </p>
          <h1 className="mt-2 font-display text-[34px] sm:text-[44px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
            Editorial Lookbook
          </h1>
          <p className="mt-2 max-w-[58ch] text-[14px] text-[#52525B]">
            Monochrome seasonal studies examining wool architecture, basalt
            stoneware, and daily transit silhouettes across our two European studios.
          </p>
        </div>

        <div className="mt-10 space-y-12">
          {lookbooks.map((story, idx) => (
            <article
              key={story.slug}
              className="grid grid-cols-1 gap-8 border-b border-[#EAEAEA] pb-12 last:border-b-0 lg:grid-cols-12 lg:items-center"
            >
              <div
                className={`lg:col-span-6 aspect-[4/3] overflow-hidden bg-[#F4F4F5] ${
                  idx % 2 === 1 ? "lg:order-2" : ""
                }`}
              >
                <Link href={`/lookbook/${story.slug}`} className="block h-full w-full">
                  <img
                    src={story.heroImageUrl}
                    alt={story.title}
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="h-full w-full object-cover object-center hover:scale-[1.02] transition-transform duration-300"
                  />
                </Link>
              </div>

              <div
                className={`lg:col-span-6 space-y-4 ${
                  idx % 2 === 1 ? "lg:order-1 lg:pr-8" : "lg:pl-8"
                }`}
              >
                <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
                  {story.season} · Study 0{idx + 1}
                </p>
                <h2 className="font-display text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                  <Link
                    href={`/lookbook/${story.slug}`}
                    className="hover:underline underline-offset-4"
                  >
                    {story.title}
                  </Link>
                </h2>
                <p className="text-[14px] font-medium text-[#0A0A0A]">
                  {story.subtitle}
                </p>
                <p className="max-w-[52ch] text-[14px] leading-relaxed text-[#52525B]">
                  {story.excerpt}
                </p>
                <div className="pt-2">
                  <Link
                    href={`/lookbook/${story.slug}`}
                    className="inline-flex h-10 items-center gap-2 rounded-[2px] bg-[#0A0A0A] px-5 text-[12px] font-medium text-[#FFFFFF] hover:bg-[#262626]"
                  >
                    <span>
                      Read Study &amp; Shop {story.featuredProductHandles.length} Pieces
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </StorefrontLayout>
  );
}
