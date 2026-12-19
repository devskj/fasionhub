import React, { useMemo } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft } from "lucide-react";
import { useStorefront } from "@/contexts/StorefrontContext";
import { ProductCard } from "@/components/ProductCard";
import { StorefrontLayout } from "@/components/StorefrontLayout";
import NotFound from "./NotFound";

export default function LookbookDetail() {
  const params = useParams<{ slug: string }>();
  const { lookbooks, products } = useStorefront();

  const story = useMemo(
    () => lookbooks.find(l => l.slug === params.slug && l.published) ?? null,
    [lookbooks, params.slug]
  );

  if (lookbooks.length > 0 && !story) {
    return <NotFound />;
  }

  if (!story) {
    return (
      <StorefrontLayout>
        <div className="mx-auto max-w-[1400px] px-4 py-16">
          <div className="h-96 bg-[#F4F4F5] animate-pulse" />
        </div>
      </StorefrontLayout>
    );
  }

  const linkedProducts = story.featuredProductHandles
    .map(handle => products.find(p => p.handle === handle))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const paragraphs = story.bodyMarkdown
    .split(/\n\n+/)
    .map(block => block.trim())
    .filter(Boolean);

  return (
    <StorefrontLayout>
      <article className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/lookbook"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#52525B] hover:text-[#0A0A0A] mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Back to Lookbook Archive</span>
        </Link>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 aspect-[3/4] overflow-hidden bg-[#F4F4F5]">
            <img
              src={story.heroImageUrl}
              alt={story.title}
              loading="eager"
              decoding="sync"
              className="h-full w-full object-cover object-center"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
              {story.season}
            </p>
            <h1 className="font-display text-[32px] sm:text-[42px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#0A0A0A]">
              {story.title}
            </h1>
            <p className="text-[15px] font-medium text-[#0A0A0A]">
              {story.subtitle}
            </p>
            <div className="border-t border-[#E5E5E5] pt-5 space-y-4">
              {paragraphs.map((block, i) => {
                if (block.startsWith("### ")) {
                  return (
                    <h2
                      key={i}
                      className="pt-2 font-display text-[18px] font-semibold tracking-[-0.02em] text-[#0A0A0A]"
                    >
                      {block.replace(/^###\s+/, "")}
                    </h2>
                  );
                }
                return (
                  <p
                    key={i}
                    className="max-w-[60ch] text-[14px] leading-relaxed text-[#52525B]"
                  >
                    {block.replace(/\*\*(.*?)\*\*/g, "$1")}
                  </p>
                );
              })}
            </div>
          </div>
        </div>

        {/* Shoppable Linked Pieces */}
        {linkedProducts.length > 0 && (
          <section className="mt-16 border-t border-[#E5E5E5] pt-12">
            <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#0A0A0A] mb-6">
              Pieces Featured in This Study
            </h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
              {linkedProducts.map(prod => (
                <ProductCard key={prod.handle} product={prod} />
              ))}
            </div>
          </section>
        )}
      </article>
    </StorefrontLayout>
  );
}
