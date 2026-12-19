import React, { useEffect } from "react";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { StorefrontLayout } from "@/components/StorefrontLayout";

export default function NotFound() {
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = "Page Not Found — Nori & Co.";
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    let created = false;
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
      created = true;
    }
    const prevContent = robots.content;
    robots.content = "noindex, nofollow";
    return () => {
      if (created && robots) {
        robots.remove();
      } else if (robots) {
        robots.content = prevContent;
      }
    };
  }, []);

  return (
    <StorefrontLayout>
      <div className="mx-auto flex min-h-[60vh] max-w-[1400px] flex-col items-start justify-center px-4 py-20 sm:px-6 lg:px-8">
        <p className="tabular-mono text-[12px] uppercase tracking-[0.16em] text-[#8C8C8C]">
          HTTP 404 · Resource Not Found
        </p>
        <h1 className="mt-3 font-display text-[38px] sm:text-[52px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#0A0A0A]">
          This page or piece does not exist.
        </h1>
        <p className="mt-4 max-w-[48ch] text-[14px] leading-relaxed text-[#52525B]">
          The requested storefront route, collection handle, or piece identifier
          could not be located in the Nori &amp; Co. catalog.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-[2px] bg-[#0A0A0A] px-5 text-[13px] font-medium text-[#FFFFFF]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Return Home</span>
          </Link>
          <Link
            href="/collections"
            className="inline-flex h-11 items-center rounded-[2px] border border-[#0A0A0A] px-5 text-[13px] font-medium text-[#0A0A0A]"
          >
            Browse Catalog
          </Link>
        </div>
      </div>
    </StorefrontLayout>
  );
}
