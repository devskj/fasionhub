import React, { useState } from "react";
import { Link } from "wouter";
import { ChevronDown } from "lucide-react";
import {
  formatMoneyCents,
  FREE_DELIVERY_THRESHOLD_CENTS,
  STANDARD_DELIVERY_FEE_CENTS,
} from "@shared/cartTotals";
import { useStorefront } from "@/contexts/StorefrontContext";
import { StorefrontLayout } from "@/components/StorefrontLayout";

function LegalShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[960px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
            {title}
          </h1>
          <p className="mt-2 max-w-[60ch] text-[14px] leading-relaxed text-[#52525B]">
            {intro}
          </p>
        </div>
        <div className="mt-10 space-y-8 text-[14px] leading-relaxed text-[#52525B]">
          {children}
        </div>
      </div>
    </StorefrontLayout>
  );
}

const FAQ_ITEMS = [
  {
    q: "How does same-day pickup work in Zurich and Copenhagen?",
    a: "Select Studio Pickup in your shopping bag and choose either Zurich (Talstrasse 84) or Copenhagen (Bredgade 42). Pieces shown as in stock at that location are pressed, packed, and held at the studio counter within 2 hours in Zurich and 3 hours in Copenhagen.",
  },
  {
    q: "How do Tarin House outerwear silhouettes fit?",
    a: "Coats and blazers follow European architectural tailoring with deliberate shoulder ease so heavyweight 5-gauge merino layers comfortably underneath. Choose your regular size for a clean columnar line, or contact our client desk for exact flat measurements.",
  },
  {
    q: "Are duties and VAT included at checkout?",
    a: "All prices shown in EUR include applicable Swiss (8.1%) or EU VAT depending on pickup studio or delivery destination. Final tax and courier rates calculate automatically inside Shopify Checkout once live credentials are connected.",
  },
  {
    q: "Do you offer garment alterations?",
    a: "Yes. Complimentary hemming on Double-Pleat Wool Gabardine Trousers and sleeve adjustments on tailored outerwear are available at both Zurich and Copenhagen flagship studios.",
  },
  {
    q: "How is inventory synchronized with Shopify?",
    a: "Shopify serves as the sole system of record for products, variant stock counts, cart sessions, and hosted checkout via the Storefront GraphQL & Cart API. When store keys are not yet connected, the storefront operates cleanly in Fixture Preview Mode.",
  },
];

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <LegalShell
      eyebrow="Client Guidance"
      title="Frequently Asked Questions"
      intro="Clear answers regarding garment sizing, flagship studio pickup, international delivery, and headless Shopify checkout."
    >
      <div className="divide-y divide-[#E5E5E5] border-t border-b border-[#E5E5E5]">
        {FAQ_ITEMS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-4 py-5 text-left text-[15px] font-medium text-[#0A0A0A]"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${
                    open ? "rotate-180" : ""
                  }`}
                  strokeWidth={1.75}
                />
              </button>
              {open && (
                <p className="pb-5 max-w-[64ch] text-[14px] leading-relaxed text-[#52525B]">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[14px] font-semibold text-[#0A0A0A]">
            Need specific flat garment measurements?
          </p>
          <p className="text-[13px] text-[#666666]">
            Our Zurich and Copenhagen studio staff respond within one business day.
          </p>
        </div>
        <Link
          href="/contact?topic=sizing"
          className="inline-flex h-10 items-center justify-center rounded-[2px] bg-[#0A0A0A] px-5 text-[12px] font-medium text-[#FFFFFF] whitespace-nowrap"
        >
          Contact Client Desk
        </Link>
      </div>
    </LegalShell>
  );
}

export function ShippingPage() {
  const { products } = useStorefront();
  const currencyCode = products[0]?.currencyCode ?? "EUR";
  const thresholdFormatted = formatMoneyCents(
    FREE_DELIVERY_THRESHOLD_CENTS,
    currencyCode
  ).replace(/\.00$/, "");

  return (
    <LegalShell
      eyebrow="Logistics & Pickup"
      title="Shipping & Studio Pickup"
      intro="Transparent courier rates across Europe and complimentary same-day studio pickup in Zurich and Copenhagen."
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-5">
          <p className="tabular-mono text-[11px] text-[#8C8C8C]">STUDIO PICKUP</p>
          <p className="mt-2 tabular-mono text-[20px] font-semibold text-[#0A0A0A]">
            Complimentary
          </p>
          <p className="mt-1 text-[12px] text-[#666666]">
            Ready in 2h (Zurich) or 3h (Copenhagen) during open hours.
          </p>
        </div>
        <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-5">
          <p className="tabular-mono text-[11px] text-[#8C8C8C]">STANDARD COURIER</p>
          <p className="mt-2 tabular-mono text-[20px] font-semibold text-[#0A0A0A]">
            {formatMoneyCents(STANDARD_DELIVERY_FEE_CENTS, currencyCode)}
          </p>
          <p className="mt-1 text-[12px] text-[#666666]">
            2–4 business days via carbon-neutral tracked DHL Express.
          </p>
        </div>
        <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-5">
          <p className="tabular-mono text-[11px] text-[#8C8C8C]">
            ORDERS OVER {thresholdFormatted}
          </p>
          <p className="mt-2 tabular-mono text-[20px] font-semibold text-[#0A0A0A]">
            Complimentary
          </p>
          <p className="mt-1 text-[12px] text-[#666666]">
            Insured signature delivery across Switzerland, EU, UK, and North America.
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold text-[#0A0A0A]">
          Customs, VAT &amp; Packaging
        </h2>
        <p>
          Orders dispatched to Switzerland ship from our Zurich logistics hub with
          8.1% Swiss VAT settled at checkout. Orders bound for EU destinations
          dispatch from Copenhagen with zero additional import duties on delivery.
          Garments travel in reusable unbleached cotton dust covers inside
          plastic-free FSC architectural cartons.
        </p>
      </section>
    </LegalShell>
  );
}

export function ReturnsPage() {
  return (
    <LegalShell
      eyebrow="Client Assurance"
      title="Returns & Studio Exchanges"
      intro="Unworn pieces and unused studio objects may be returned or exchanged within 30 days of receipt."
    >
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold text-[#0A0A0A]">
          30-Day Return Window
        </h2>
        <p>
          Items must remain unworn, unaltered, and accompanied by original studio
          tags and protective packaging. Tailored trousers hemmed upon client
          request are final sale.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold text-[#0A0A0A]">
          Instant Flagship Exchange
        </h2>
        <p>
          Bring any online order directly to Talstrasse 84 (Zurich) or Bredgade 42
          (Copenhagen) for immediate size exchange or refund initiation through
          our connected Shopify POS &amp; Storefront ledger.
        </p>
      </section>
    </LegalShell>
  );
}

export function PrivacyPage() {
  return (
    <LegalShell
      eyebrow="Data Governance"
      title="Privacy & Cookie Notice"
      intro="How Tarin House processes shopping bag cookies, client inquiries, and Shopify checkout redirects."
    >
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold text-[#0A0A0A]">
          Strictly Essential Storefront Cookies
        </h2>
        <p>
          This storefront uses signed, HttpOnly session cookies solely to persist
          your shopping bag across page reloads and enforce CSRF protection on
          form mutations. No third-party advertising trackers are loaded.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold text-[#0A0A0A]">
          Client Inquiries &amp; Checkout Handoff
        </h2>
        <p>
          Appointment and sizing inquiries submitted via our Contact page are
          stored solely to coordinate fittings and measurements. Payment details
          are never handled by this storefront; live checkouts occur exclusively
          on Shopify&apos;s PCI-DSS Level 1 hosted checkout domain.
        </p>
      </section>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell
      eyebrow="Commercial Terms"
      title="Terms of Sale"
      intro="Terms governing online orders, flagship studio reservations, and storefront preview sessions."
    >
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold text-[#0A0A0A]">
          Orders &amp; Shopify Hosted Checkout
        </h2>
        <p>
          Binding purchase contracts are formed only when a live Shopify store is
          connected and payment authorization completes on Shopify&apos;s hosted
          checkout. While running in Fixture Storefront Preview Mode, printable
          bag summaries carry zero payment obligation and no charges are processed.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-[20px] font-semibold text-[#0A0A0A]">
          Object Warranties &amp; Garment Care
        </h2>
        <p>
          CNC-machined lighting carries a five-year serviceable LED driver
          warranty. Structural garment seams are covered for repair at our Zurich
          and Copenhagen flagship studios for the lifetime of the piece.
        </p>
      </section>
    </LegalShell>
  );
}
