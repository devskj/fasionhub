import React from "react";
import { cn } from "@/lib/utils";

export function BrandMark({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" fill="#0A0A0A" />
        <rect x="4.5" y="4.5" width="55" height="55" stroke="#FFFFFF" strokeWidth="2" />
        <path
          d="M18 48V16H24.5L39.5 38.5V16H46V48H39.5L24.5 25.5V48H18Z"
          fill="#FFFFFF"
        />
      </svg>
      {!compact && (
        <span className="font-display text-[14px] font-semibold tracking-[0.14em] text-[#0A0A0A] uppercase whitespace-nowrap">
          Nori &amp; Co.
        </span>
      )}
    </span>
  );
}

export type MonoBadgeTone = "solid" | "tonal" | "outline";

/**
 * Strict Swiss Monochrome Status Pill:
 * - solid:   #0A0A0A bg / #FFFFFF ink (Open Now, Active, Live Connected, In Stock)
 * - tonal:   #F4F4F5 bg + 1px #D4D4D8 / #0A0A0A ink (Fixture Preview, Scheduled, Secondary)
 * - outline: #FFFFFF bg + 1px #D4D4D8 / #666666 ink (Closed, Sold Out, Resolved, Muted)
 */
export function MonoBadge({
  tone = "tonal",
  dot = false,
  children,
  className,
}: {
  tone?: MonoBadgeTone;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] px-2 py-0.5 text-[11px] font-medium leading-4 tracking-[0.02em] whitespace-nowrap",
        tone === "solid" && "bg-[#0A0A0A] text-[#FFFFFF] border border-[#0A0A0A]",
        tone === "tonal" && "bg-[#F4F4F5] text-[#0A0A0A] border border-[#D4D4D8]",
        tone === "outline" && "bg-[#FFFFFF] text-[#666666] border border-[#D4D4D8]",
        className
      )}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 rounded-full shrink-0",
            tone === "solid" && "bg-[#FFFFFF]",
            tone === "tonal" && "bg-[#0A0A0A]",
            tone === "outline" && "bg-[#8C8C8C]"
          )}
        />
      )}
      {children}
    </span>
  );
}
