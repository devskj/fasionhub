import React, { useMemo, useState } from "react";
import { Link, useSearch } from "wouter";
import { Check, Clock, MapPin } from "lucide-react";
import { toast } from "sonner";
import { computeStudioLiveStatus } from "@shared/studioHours";
import type { CustomerInquiry, InquiryTopic } from "@shared/types";
import { ensureClientCsrfToken } from "@/lib/csrf";
import { trpc } from "@/lib/trpc";
import { useStorefront } from "@/contexts/StorefrontContext";
import { MonoBadge } from "@/components/BrandMark";
import { StorefrontLayout } from "@/components/StorefrontLayout";

const TOPIC_OPTIONS: Array<{ value: InquiryTopic; label: string }> = [
  { value: "private_appointment", label: "Private Studio Appointment" },
  { value: "sizing", label: "Sizing & Garment Measurements" },
  { value: "pickup_support", label: "Same-Day Studio Pickup Support" },
  { value: "press", label: "Press & Archive Loan" },
  { value: "general", label: "General Client Inquiry" },
];

export default function Contact() {
  const searchString = useSearch();
  const initialParams = useMemo(() => {
    const sp = new URLSearchParams(searchString);
    const topicParam = sp.get("topic") as InquiryTopic | null;
    const validTopics = TOPIC_OPTIONS.map(t => t.value);
    return {
      topic:
        topicParam && validTopics.includes(topicParam)
          ? topicParam
          : ("private_appointment" as InquiryTopic),
      studio: sp.get("studio") || "zurich-talstrasse",
      product: sp.get("product") || "",
    };
  }, [searchString]);

  const { studios, products, now } = useStorefront();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<InquiryTopic>(initialParams.topic);
  const [studioSlug, setStudioSlug] = useState<string>(initialParams.studio);
  const [productHandle, setProductHandle] = useState<string>(
    initialParams.product
  );
  const [preferredDate, setPreferredDate] = useState("");
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<CustomerInquiry | null>(null);

  const submitMutation = trpc.inquiries.submit.useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (name.trim().length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!email.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg("Please share at least 10 characters so our studio team can help.");
      return;
    }

    try {
      await ensureClientCsrfToken();
      const record = await submitMutation.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        topic,
        studioSlug: studioSlug || null,
        productHandle: productHandle || null,
        preferredDate: preferredDate || null,
        message: message.trim(),
      });
      setSubmitted(record);
      toast("Inquiry logged", {
        description: `Reference ${record.referenceCode} saved for studio review.`,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to submit inquiry right now. Please try again."
      );
    }
  };

  return (
    <StorefrontLayout>
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#E5E5E5] pb-8">
          <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
            Client Desk · Zurich &amp; Copenhagen
          </p>
          <h1 className="mt-2 font-display text-[34px] sm:text-[42px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
            Contact &amp; Private Appointments
          </h1>
          <p className="mt-2 max-w-[58ch] text-[14px] text-[#52525B]">
            Schedule a one-on-one garment fitting, request exact flat
            measurements, or coordinate archive press loans with our flagship teams.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Form */}
          <div className="lg:col-span-7">
            {submitted ? (
              <div
                data-testid="inquiry-confirmation"
                className="rounded-[2px] border border-[#0A0A0A] bg-[#FAFAFA] p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <MonoBadge tone="solid" dot>
                    Request Received
                  </MonoBadge>
                  <span className="tabular-mono text-[12px] font-semibold text-[#0A0A0A]">
                    {submitted.referenceCode}
                  </span>
                </div>

                <h2 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[#0A0A0A]">
                  Thank you, {submitted.name}.
                </h2>
                <p className="text-[14px] leading-relaxed text-[#52525B]">
                  Your inquiry has been logged with our client desk under{" "}
                  <span className="tabular-mono font-medium text-[#0A0A0A]">
                    {submitted.referenceCode}
                  </span>
                  . Our studio team responds within one business day during local
                  opening hours.
                </p>

                <dl className="grid grid-cols-2 gap-3 border-t border-b border-[#E5E5E5] py-4 text-[12px]">
                  <div>
                    <dt className="text-[#8C8C8C]">Topic</dt>
                    <dd className="mt-0.5 font-medium text-[#0A0A0A]">
                      {TOPIC_OPTIONS.find(t => t.value === submitted.topic)
                        ?.label ?? submitted.topic}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8C8C8C]">Preferred Studio</dt>
                    <dd className="mt-0.5 font-medium text-[#0A0A0A]">
                      {studios.find(s => s.slug === submitted.studioSlug)?.name ??
                        "General Desk"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8C8C8C]">Status</dt>
                    <dd className="mt-0.5 tabular-mono font-medium text-[#0A0A0A] uppercase">
                      {submitted.status}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8C8C8C]">Contact Email</dt>
                    <dd className="mt-0.5 font-medium text-[#0A0A0A] truncate">
                      {submitted.email}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(null);
                      setMessage("");
                    }}
                    className="inline-flex h-10 items-center rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-4 text-[12px] font-medium text-[#0A0A0A]"
                  >
                    Send Another Request
                  </button>
                  <Link
                    href="/collections"
                    className="inline-flex h-10 items-center rounded-[2px] bg-[#0A0A0A] px-4 text-[12px] font-medium text-[#FFFFFF]"
                  >
                    Return to Catalog
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-5 rounded-[2px] border border-[#E5E5E5] bg-[#FFFFFF] p-6 sm:p-8"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="inq-name"
                      className="text-[12px] font-medium text-[#0A0A0A]"
                    >
                      Full Name *
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="e.g. Henrik Lind"
                      className="h-11 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px] text-[#0A0A0A] placeholder:text-[#8C8C8C] focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="inq-email"
                      className="text-[12px] font-medium text-[#0A0A0A]"
                    >
                      Email Address *
                    </label>
                    <input
                      id="inq-email"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="name@studio.example"
                      className="h-11 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px] text-[#0A0A0A] placeholder:text-[#8C8C8C] focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="inq-topic"
                      className="text-[12px] font-medium text-[#0A0A0A]"
                    >
                      Inquiry Topic *
                    </label>
                    <select
                      id="inq-topic"
                      value={topic}
                      onChange={e => setTopic(e.target.value as InquiryTopic)}
                      className="h-11 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                    >
                      {TOPIC_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="inq-studio"
                      className="text-[12px] font-medium text-[#0A0A0A]"
                    >
                      Preferred Pickup Studio
                    </label>
                    <select
                      id="inq-studio"
                      value={studioSlug}
                      onChange={e => setStudioSlug(e.target.value)}
                      className="h-11 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                    >
                      <option value="">No specific studio</option>
                      {studios.map(s => (
                        <option key={s.slug} value={s.slug}>
                          {s.name} ({s.city})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="inq-product"
                      className="text-[12px] font-medium text-[#0A0A0A]"
                    >
                      Piece of Interest (Optional)
                    </label>
                    <select
                      id="inq-product"
                      value={productHandle}
                      onChange={e => setProductHandle(e.target.value)}
                      className="h-11 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                    >
                      <option value="">General catalog</option>
                      {products.map(p => (
                        <option key={p.handle} value={p.handle}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="inq-date"
                      className="text-[12px] font-medium text-[#0A0A0A]"
                    >
                      Preferred Date (Optional)
                    </label>
                    <input
                      id="inq-date"
                      type="date"
                      value={preferredDate}
                      onChange={e => setPreferredDate(e.target.value)}
                      className="h-11 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px] text-[#0A0A0A] focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="inq-message"
                    className="text-[12px] font-medium text-[#0A0A0A]"
                  >
                    Message &amp; Sizing Notes *
                  </label>
                  <textarea
                    id="inq-message"
                    rows={5}
                    required
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder="Share desired sizes to set aside, garment measurements you need, or preferred appointment window..."
                    className="rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] p-3 text-[13px] text-[#0A0A0A] placeholder:text-[#8C8C8C] focus:border-[#0A0A0A] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="rounded-[2px] border border-[#0A0A0A] bg-[#F4F4F5] px-3.5 py-2.5 text-[12px] font-medium text-[#0A0A0A]"
                  >
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  data-testid="submit-inquiry-btn"
                  className="inline-flex h-12 w-full sm:w-auto items-center justify-center rounded-[2px] bg-[#0A0A0A] px-7 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#262626] disabled:bg-[#8C8C8C]"
                >
                  {submitMutation.isPending
                    ? "Submitting Request..."
                    : "Submit Studio Inquiry"}
                </button>
              </form>
            )}
          </div>

          {/* Right Studio Direct Cards */}
          <div className="lg:col-span-5 space-y-4">
            {studios.map(studio => {
              const live = computeStudioLiveStatus(studio, now);
              return (
                <div
                  key={studio.slug}
                  className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular-mono text-[11px] text-[#8C8C8C]">
                      {studio.code} · {studio.timezone}
                    </span>
                    <MonoBadge tone={live.isOpen ? "solid" : "outline"} dot>
                      {live.statusLabel}
                    </MonoBadge>
                  </div>
                  <h2 className="font-display text-[18px] font-semibold text-[#0A0A0A]">
                    {studio.name}
                  </h2>
                  <p className="flex items-center gap-2 text-[13px] text-[#52525B]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    {studio.addressLine}, {studio.postalCode}, {studio.country}
                  </p>
                  <p className="flex items-center gap-2 tabular-mono text-[12px] text-[#666666]">
                    <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    {live.localTime} {live.timezoneAbbr} · {live.nextChangeLabel}
                  </p>
                  <div className="border-t border-[#EAEAEA] pt-3 text-[12px] text-[#52525B] space-y-1">
                    <p className="tabular-mono">{studio.phone}</p>
                    <p>{studio.email}</p>
                  </div>
                </div>
              );
            })}

            <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FFFFFF] p-5 space-y-2">
              <p className="text-[12px] font-semibold text-[#0A0A0A]">
                What happens after submitting?
              </p>
              <ul className="space-y-1.5 text-[12px] text-[#52525B]">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A0A0A]" strokeWidth={2} />
                  <span>Every inquiry receives a unique tracking reference code.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0A0A0A]" strokeWidth={2} />
                  <span>Studio staff reserve requested sizes for 24 hours upon confirmation.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </StorefrontLayout>
  );
}
