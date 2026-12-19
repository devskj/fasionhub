import React from "react";
import { Link } from "wouter";
import { Check, Clock, Mail, MapPin, Phone } from "lucide-react";
import {
  computeStudioLiveStatus,
  DAY_KEYS,
  DAY_LABELS,
} from "@shared/studioHours";
import { useStorefront } from "@/contexts/StorefrontContext";
import { MonoBadge } from "@/components/BrandMark";
import { StorefrontLayout } from "@/components/StorefrontLayout";

export default function Studios() {
  const { studios, now, selectedStudioSlug, setSelectedStudioSlug } =
    useStorefront();

  const openNowCount = studios.filter(
    s => computeStudioLiveStatus(s, now).isOpen
  ).length;

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        {/* Heading + 2-col Mobile Metric Tiles */}
        <div className="grid grid-cols-1 gap-8 border-b border-[#E5E5E5] pb-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
              Multi-Branch Retail · Live IANA Hours
            </p>
            <h1 className="mt-2 font-display text-[34px] sm:text-[44px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
              Flagship Pickup Studios
            </h1>
            <p className="mt-2 max-w-[56ch] text-[14px] leading-relaxed text-[#52525B]">
              Order online for complimentary same-day studio pickup, private
              wardrobe fittings, and garment alterations in Zurich and Copenhagen.
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-4">
              <p className="tabular-mono text-[22px] font-semibold text-[#0A0A0A]">
                {openNowCount}/{studios.length}
              </p>
              <p className="text-[12px] text-[#666666]">Studios Open Now</p>
            </div>
            <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-4">
              <p className="tabular-mono text-[22px] font-semibold text-[#0A0A0A]">
                2–3h
              </p>
              <p className="text-[12px] text-[#666666]">Same-Day Pickup</p>
            </div>
          </div>
        </div>

        {/* Studio Details */}
        <div className="mt-10 space-y-12">
          {studios.map((studio, index) => {
            const live = computeStudioLiveStatus(studio, now);
            const isSelected = studio.slug === selectedStudioSlug;

            return (
              <section
                key={studio.slug}
                className="grid grid-cols-1 gap-8 border-b border-[#EAEAEA] pb-12 last:border-b-0 lg:grid-cols-12"
              >
                {/* Left Photo & Quick Info */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F4F4F5]">
                    <img
                      src={studio.imageUrl}
                      alt={studio.name}
                      loading={index === 0 ? "eager" : "lazy"}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-2.5 text-[13px]">
                    <div className="flex items-start gap-2.5 text-[#0A0A0A]">
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#52525B]"
                        strokeWidth={1.75}
                      />
                      <div>
                        <p className="font-medium">{studio.addressLine}</p>
                        <p className="text-[#666666]">
                          {studio.postalCode}, {studio.country}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 text-[#52525B]">
                      <Phone className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span className="tabular-mono">{studio.phone}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-[#52525B]">
                      <Mail className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span>{studio.email}</span>
                    </div>
                  </div>
                </div>

                {/* Right Hours Matrix & Actions */}
                <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="tabular-mono text-[11px] uppercase tracking-[0.12em] text-[#8C8C8C]">
                          {studio.code} · {studio.timezone}
                        </span>
                        <h2 className="mt-1 font-display text-[26px] sm:text-[30px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                          {studio.name}
                        </h2>
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <MonoBadge tone={live.isOpen ? "solid" : "outline"} dot>
                          {live.statusLabel}
                        </MonoBadge>
                        <span className="tabular-mono text-[12px] text-[#52525B]">
                          {live.localTime} {live.timezoneAbbr}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 rounded-[2px] border border-[#EAEAEA] bg-[#FAFAFA] px-4 py-3 text-[12px] text-[#0A0A0A]">
                      <Clock className="h-4 w-4 text-[#52525B]" strokeWidth={1.75} />
                      <span className="font-medium">{live.nextChangeLabel}</span>
                      <span className="text-[#8C8C8C]">·</span>
                      <span className="text-[#52525B]">
                        Pickup: {studio.pickupLeadTime}
                      </span>
                      {live.isOverridden && (
                        <MonoBadge tone="tonal" className="ml-auto">
                          Manual Override
                        </MonoBadge>
                      )}
                    </div>

                    {/* Weekly Schedule Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                      <div>
                        <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8C8C8C] mb-3">
                          Weekly Opening Hours
                        </h3>
                        <dl className="divide-y divide-[#EAEAEA] border-t border-b border-[#EAEAEA] text-[13px]">
                          {DAY_KEYS.map(day => {
                            const h = studio.weeklyHours[day];
                            const isToday = day === live.dayKey;
                            return (
                              <div
                                key={day}
                                className={`flex items-center justify-between py-2 ${
                                  isToday ? "font-semibold text-[#0A0A0A]" : "text-[#52525B]"
                                }`}
                              >
                                <dt className="flex items-center gap-2">
                                  <span>{DAY_LABELS[day]}</span>
                                  {isToday && (
                                    <span className="rounded-[2px] bg-[#0A0A0A] px-1.5 py-0.5 text-[10px] font-medium text-[#FFFFFF]">
                                      Today
                                    </span>
                                  )}
                                </dt>
                                <dd className="tabular-mono">
                                  {h.closed ? "Closed" : `${h.open} – ${h.close}`}
                                </dd>
                              </div>
                            );
                          })}
                        </dl>
                      </div>

                      <div>
                        <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8C8C8C] mb-3">
                          In-Studio Services
                        </h3>
                        <ul className="space-y-2.5 text-[13px] text-[#0A0A0A]">
                          {studio.services.map(service => (
                            <li
                              key={service}
                              className="flex items-start gap-2.5 rounded-[2px] border border-[#EAEAEA] px-3 py-2.5"
                            >
                              <Check
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A0A0A]"
                                strokeWidth={2}
                              />
                              <span>{service}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Action Row */}
                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#EAEAEA]">
                    <button
                      type="button"
                      onClick={() => setSelectedStudioSlug(studio.slug)}
                      className={`inline-flex h-11 items-center gap-2 rounded-[2px] border px-5 text-[13px] font-medium transition-colors ${
                        isSelected
                          ? "border-[#0A0A0A] bg-[#F4F4F5] text-[#0A0A0A]"
                          : "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF] hover:bg-[#262626]"
                      }`}
                    >
                      {isSelected && <Check className="h-4 w-4" strokeWidth={2} />}
                      <span>
                        {isSelected
                          ? `Active Pickup Studio (${studio.city})`
                          : `Set ${studio.city} as Active Studio`}
                      </span>
                    </button>

                    <Link
                      href={`/contact?studio=${studio.slug}&topic=private_appointment`}
                      className="inline-flex h-11 items-center rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-5 text-[13px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A]"
                    >
                      Book Private Fitting
                    </Link>

                    <Link
                      href="/collections"
                      className="inline-flex h-11 items-center px-3 text-[12px] font-medium text-[#52525B] hover:text-[#0A0A0A] underline underline-offset-4"
                    >
                      Browse Available Pieces
                    </Link>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </StorefrontLayout>
  );
}
