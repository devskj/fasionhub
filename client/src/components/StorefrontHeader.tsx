import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  MapPin,
  Menu,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { computeStudioLiveStatus } from "@shared/studioHours";
import { useStorefront } from "@/contexts/StorefrontContext";
import { BrandMark, MonoBadge } from "./BrandMark";

const NAV_LINKS = [
  { href: "/collections", label: "Collections" },
  { href: "/lookbook", label: "Lookbook" },
  { href: "/studios", label: "Studios" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Appointments" },
];

export function StorefrontHeader() {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    merchandising,
    studios,
    now,
    selectedStudioSlug,
    setSelectedStudioSlug,
    cart,
    setCartDrawerOpen,
    setSearchOpen,
    demoAdminActive,
    enterDemoAdmin,
  } = useStorefront();

  const itemCount = cart?.totals.itemCount ?? 0;
  const activeStudio =
    studios.find(s => s.slug === selectedStudioSlug) ?? studios[0];
  const activeStudioStatus = activeStudio
    ? computeStudioLiveStatus(activeStudio, now)
    : null;

  const handleOpenDemoAdmin = async () => {
    setMobileMenuOpen(false);
    if (!demoAdminActive) {
      await enterDemoAdmin();
    }
    setLocation("/admin/overview");
  };

  const toggleStudio = () => {
    if (studios.length < 2) return;
    const idx = studios.findIndex(s => s.slug === selectedStudioSlug);
    const next = studios[(idx + 1) % studios.length];
    if (next) setSelectedStudioSlug(next.slug);
  };

  return (
    <header className="no-print sticky top-0 z-40 w-full bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E5E5E5]">
      {merchandising.announcementEnabled && merchandising.announcementText && (
        <div className="w-full bg-[#0A0A0A] text-[#FFFFFF] px-4 py-2 text-center text-[11px] sm:text-[12px] tracking-[0.02em]">
          <Link
            href={merchandising.announcementHref || "/studios"}
            className="inline-block hover:underline underline-offset-4"
          >
            {merchandising.announcementText}
          </Link>
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Menu + Brand Mark */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(v => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#E5E5E5] text-[#0A0A0A] lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>

          <Link href="/" className="shrink-0" aria-label="Tarin House Home">
            <BrandMark />
          </Link>
        </div>

        {/* Center: Single-line Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7"
        >
          {NAV_LINKS.map(item => {
            const active =
              location === item.href ||
              (item.href !== "/" && location.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[13px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "text-[#0A0A0A] underline underline-offset-8 decoration-[#0A0A0A]"
                    : "text-[#52525B] hover:text-[#0A0A0A]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Studio Switcher + Search + Bag + Demo Admin */}
        <div className="flex items-center gap-2 shrink-0">
          {activeStudio && activeStudioStatus && (
            <button
              type="button"
              onClick={toggleStudio}
              title="Switch active flagship pickup studio"
              className="hidden xl:inline-flex h-9 items-center gap-2 rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] px-2.5 text-[11px] text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors whitespace-nowrap"
            >
              <MapPin className="h-3.5 w-3.5 text-[#52525B]" strokeWidth={1.5} />
              <span className="font-medium">{activeStudio.city}</span>
              <span className="tabular-mono text-[#666666]">
                {activeStudioStatus.localTime}
              </span>
              <span
                className={
                  activeStudioStatus.isOpen
                    ? "h-1.5 w-1.5 rounded-full bg-[#0A0A0A]"
                    : "h-1.5 w-1.5 rounded-full border border-[#8C8C8C]"
                }
              />
            </button>
          )}

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search catalog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-transparent text-[#0A0A0A] hover:border-[#E5E5E5] hover:bg-[#FAFAFA] transition-colors"
          >
            <Search className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Open shopping bag (${itemCount} items)`}
            data-testid="header-bag-button"
            className="inline-flex h-10 items-center gap-2 rounded-[2px] border border-[#0A0A0A] bg-[#0A0A0A] px-3 text-[12px] font-medium text-[#FFFFFF] hover:bg-[#262626] transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Bag</span>
            <span className="tabular-mono">({itemCount})</span>
          </button>

          <button
            type="button"
            onClick={handleOpenDemoAdmin}
            data-testid="header-demo-admin-button"
            className="hidden md:inline-flex h-10 items-center gap-1.5 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[12px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A] hover:bg-[#FAFAFA] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{demoAdminActive ? "Admin Console" : "Try Demo Admin"}</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E5E5E5] bg-[#FFFFFF] px-4 py-4 lg:hidden">
          <div className="flex flex-col divide-y divide-[#EAEAEA]">
            {NAV_LINKS.map(item => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 items-center justify-between text-[14px] font-medium text-[#0A0A0A]"
              >
                <span>{item.label}</span>
                <span className="tabular-mono text-[11px] text-[#8C8C8C]">→</span>
              </Link>
            ))}
          </div>

          {studios.length > 0 && (
            <div className="mt-4 border-t border-[#EAEAEA] pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8C8C8C] mb-2">
                Active Pickup Studio
              </p>
              <div className="grid grid-cols-2 gap-2">
                {studios.map(s => {
                  const st = computeStudioLiveStatus(s, now);
                  const active = s.slug === selectedStudioSlug;
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      onClick={() => setSelectedStudioSlug(s.slug)}
                      className={`flex flex-col items-start gap-1 rounded-[2px] border p-2.5 text-left ${
                        active
                          ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                          : "border-[#E5E5E5] bg-[#FAFAFA] text-[#0A0A0A]"
                      }`}
                    >
                      <span className="text-[12px] font-medium">{s.city}</span>
                      <span
                        className={`tabular-mono text-[11px] ${
                          active ? "text-[#D4D4D8]" : "text-[#666666]"
                        }`}
                      >
                        {st.localTime} · {st.isOpen ? "Open" : "Closed"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-[#EAEAEA]">
            <button
              type="button"
              onClick={handleOpenDemoAdmin}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#0A0A0A]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{demoAdminActive ? "Open Admin Console" : "Try Demo Admin"}</span>
            </button>
            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center justify-center rounded-[2px] border border-[#E5E5E5] px-4 text-[13px] font-medium text-[#0A0A0A]"
            >
              View Bag
            </Link>
          </div>
          {demoAdminActive && (
            <div className="mt-2">
              <MonoBadge tone="tonal" dot>
                Demo Admin Session Active
              </MonoBadge>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
