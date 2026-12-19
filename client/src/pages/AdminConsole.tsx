import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Check,
  Download,
  Inbox,
  LayoutGrid,
  LogOut,
  RotateCcw,
  Shield,
  Sliders,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { buildSafeCsv } from "@shared/csv";
import {
  computeStudioLiveStatus,
  DAY_KEYS,
  DAY_LABELS,
} from "@shared/studioHours";
import type {
  CustomerInquiry,
  InquiryStatus,
  MerchandisingConfig,
  StudioLocation,
  StudioStatusOverride,
  WeeklyHoursMap,
} from "@shared/types";
import { startLogin } from "@/const";
import { ensureClientCsrfToken } from "@/lib/csrf";
import { trpc } from "@/lib/trpc";
import { useStorefront } from "@/contexts/StorefrontContext";
import { BrandMark, MonoBadge } from "@/components/BrandMark";
import { StorefrontLayout } from "@/components/StorefrontLayout";

type AdminTab =
  | "overview"
  | "studios"
  | "merchandising"
  | "inquiries"
  | "shopify-setup";

const ADMIN_NAV: Array<{
  id: AdminTab;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: "overview", label: "Overview", href: "/admin/overview", icon: LayoutGrid },
  { id: "studios", label: "Studios & Hours", href: "/admin/studios", icon: Building2 },
  { id: "merchandising", label: "Merchandising", href: "/admin/merchandising", icon: Sliders },
  { id: "inquiries", label: "Inquiries", href: "/admin/inquiries", icon: Inbox },
  { id: "shopify-setup", label: "Shopify Setup", href: "/admin/shopify-setup", icon: Store },
];

function resolveActiveTab(pathname: string): AdminTab {
  if (pathname.startsWith("/admin/studios")) return "studios";
  if (pathname.startsWith("/admin/merchandising")) return "merchandising";
  if (pathname.startsWith("/admin/inquiries")) return "inquiries";
  if (pathname.startsWith("/admin/shopify-setup")) return "shopify-setup";
  return "overview";
}

function downloadCsvFile(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const studioColumnHelper = createColumnHelper<StudioLocation>();
const inquiryColumnHelper = createColumnHelper<CustomerInquiry>();

export default function AdminConsole() {
  const [location] = useLocation();
  const activeTab = resolveActiveTab(location);

  const {
    now,
    products,
    demoAdminActive,
    demoChangeCount,
    enterDemoAdmin,
    exitDemoAdmin,
    resetDemoAdmin,
    refreshStorefront,
  } = useStorefront();

  const meQuery = trpc.auth.me.useQuery(undefined, {
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  const isRealAdmin = meQuery.data?.role === "admin";
  const canAccessConsole = isRealAdmin || demoAdminActive;
  const activeMode: "live_admin" | "demo_admin" = isRealAdmin
    ? "live_admin"
    : "demo_admin";

  const liveDashboard = trpc.admin.dashboard.useQuery(undefined, {
    enabled: isRealAdmin,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

  const demoDashboard = trpc.demoAdmin.dashboard.useQuery(undefined, {
    enabled: !isRealAdmin && demoAdminActive,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

  const dashboard = isRealAdmin ? liveDashboard.data : demoDashboard.data;
  const loadingDashboard = isRealAdmin
    ? liveDashboard.isLoading
    : demoDashboard.isLoading;

  // Live vs Demo Admin mutations (never cross boundaries)
  const liveUpdateStudio = trpc.admin.updateStudio.useMutation();
  const demoUpdateStudio = trpc.demoAdmin.updateStudio.useMutation();

  const liveUpdateMerch = trpc.admin.updateMerchandising.useMutation();
  const demoUpdateMerch = trpc.demoAdmin.updateMerchandising.useMutation();

  const liveUpdateLookbook = trpc.admin.updateLookbook.useMutation();
  const demoUpdateLookbook = trpc.demoAdmin.updateLookbook.useMutation();

  const liveUpdateInquiry = trpc.admin.updateInquiry.useMutation();
  const demoUpdateInquiry = trpc.demoAdmin.updateInquiry.useMutation();

  const logoutMutation = trpc.auth.logout.useMutation();

  // Studio table & inline editor state
  const [studioSearch, setStudioSearch] = useState("");
  const [studioSorting, setStudioSorting] = useState<SortingState>([]);
  const [editingStudioSlug, setEditingStudioSlug] = useState<string | null>(null);
  const [studioDraft, setStudioDraft] = useState<{
    pickupLeadTime: string;
    statusOverride: StudioStatusOverride;
    overrideNote: string;
    weeklyHours: WeeklyHoursMap;
  } | null>(null);

  // Merchandising form state
  const [merchForm, setMerchForm] = useState<MerchandisingConfig | null>(null);
  useEffect(() => {
    if (dashboard?.merchandising) {
      setMerchForm(dashboard.merchandising);
    }
  }, [dashboard?.merchandising]);

  // Inquiry table filters & inline notes editor
  const [inquirySearch, setInquirySearch] = useState("");
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<
    "all" | InquiryStatus
  >("all");
  const [inquiryStudioFilter, setInquiryStudioFilter] = useState<string>("all");
  const [inquirySorting, setInquirySorting] = useState<SortingState>([]);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  // Set page title & noindex
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = `Storefront Console (${activeTab}) — Nori & Co.`;
  }, [activeTab]);

  // Filtered studio data
  const filteredStudios = useMemo(() => {
    const list = dashboard?.studios ?? [];
    const q = studioSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      s =>
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.timezone.toLowerCase().includes(q)
    );
  }, [dashboard?.studios, studioSearch]);

  // Filtered inquiry data
  const filteredInquiries = useMemo(() => {
    const list = dashboard?.inquiries ?? [];
    const q = inquirySearch.trim().toLowerCase();
    return list.filter(item => {
      if (inquiryStatusFilter !== "all" && item.status !== inquiryStatusFilter) {
        return false;
      }
      if (
        inquiryStudioFilter !== "all" &&
        (item.studioSlug ?? "") !== inquiryStudioFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.referenceCode} ${item.name} ${item.email} ${item.topic} ${item.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    dashboard?.inquiries,
    inquirySearch,
    inquiryStatusFilter,
    inquiryStudioFilter,
  ]);

  const handleOpenStudioEditor = (studio: StudioLocation) => {
    setEditingStudioSlug(studio.slug);
    setStudioDraft({
      pickupLeadTime: studio.pickupLeadTime,
      statusOverride: studio.statusOverride,
      overrideNote: studio.overrideNote ?? "",
      weeklyHours: JSON.parse(JSON.stringify(studio.weeklyHours)) as WeeklyHoursMap,
    });
  };

  const handleSaveStudio = async () => {
    if (!editingStudioSlug || !studioDraft) return;
    await ensureClientCsrfToken();
    const payload = {
      slug: editingStudioSlug,
      pickupLeadTime: studioDraft.pickupLeadTime.trim(),
      statusOverride: studioDraft.statusOverride,
      overrideNote: studioDraft.overrideNote.trim() || null,
      weeklyHours: studioDraft.weeklyHours,
    };
    if (isRealAdmin) {
      await liveUpdateStudio.mutateAsync(payload);
    } else {
      await demoUpdateStudio.mutateAsync(payload);
    }
    await refreshStorefront();
    toast("Studio schedule updated", {
      description:
        activeMode === "demo_admin"
          ? "Saved to isolated Demo Admin session."
          : "Persisted to Cloud MySQL.",
    });
    setEditingStudioSlug(null);
    setStudioDraft(null);
  };

  const handleSaveMerchandising = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchForm) return;
    await ensureClientCsrfToken();
    if (isRealAdmin) {
      await liveUpdateMerch.mutateAsync(merchForm);
    } else {
      await demoUpdateMerch.mutateAsync(merchForm);
    }
    await refreshStorefront();
    toast("Merchandising saved", {
      description: "Homepage announcement, hero copy, and collection order updated.",
    });
  };

  const handleMoveCollection = (idx: number, direction: -1 | 1) => {
    if (!merchForm) return;
    const next = [...merchForm.featuredCollectionOrder];
    const target = idx + direction;
    if (target < 0 || target >= next.length) return;
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setMerchForm({ ...merchForm, featuredCollectionOrder: next });
  };

  const handleToggleLookbook = async (slug: string, published: boolean) => {
    await ensureClientCsrfToken();
    if (isRealAdmin) {
      await liveUpdateLookbook.mutateAsync({ slug, published });
    } else {
      await demoUpdateLookbook.mutateAsync({ slug, published });
    }
    await refreshStorefront();
    toast(published ? "Lookbook published" : "Lookbook hidden");
  };

  const handleUpdateInquiryStatus = async (
    id: number,
    status: InquiryStatus
  ) => {
    await ensureClientCsrfToken();
    if (isRealAdmin) {
      await liveUpdateInquiry.mutateAsync({ id, status });
    } else {
      await demoUpdateInquiry.mutateAsync({ id, status });
    }
    await refreshStorefront();
    toast("Inquiry status updated", {
      description: `Status set to ${status.toUpperCase()}.`,
    });
  };

  const handleSaveInquiryNote = async (id: number) => {
    await ensureClientCsrfToken();
    const internalNotes = noteDraft.trim() || null;
    if (isRealAdmin) {
      await liveUpdateInquiry.mutateAsync({ id, internalNotes });
    } else {
      await demoUpdateInquiry.mutateAsync({ id, internalNotes });
    }
    await refreshStorefront();
    setEditingNoteId(null);
    setNoteDraft("");
    toast("Studio notes saved");
  };

  // TanStack Table — Studios
  const studioColumns = useMemo(
    () => [
      studioColumnHelper.accessor("code", {
        header: "Code",
        cell: info => (
          <span className="tabular-mono font-semibold text-[#0A0A0A]">
            {info.getValue()}
          </span>
        ),
      }),
      studioColumnHelper.accessor("name", {
        header: "Studio",
        cell: info => (
          <div>
            <p className="font-medium text-[#0A0A0A]">{info.getValue()}</p>
            <p className="text-[11px] text-[#666666]">
              {info.row.original.addressLine}, {info.row.original.city}
            </p>
          </div>
        ),
      }),
      studioColumnHelper.accessor("timezone", {
        header: "IANA Timezone",
        cell: info => {
          const live = computeStudioLiveStatus(info.row.original, now);
          return (
            <div>
              <p className="tabular-mono text-[12px] text-[#0A0A0A]">
                {live.localTime} {live.timezoneAbbr}
              </p>
              <p className="tabular-mono text-[11px] text-[#8C8C8C]">
                {info.getValue()}
              </p>
            </div>
          );
        },
      }),
      studioColumnHelper.accessor("statusOverride", {
        header: "Live Status",
        cell: info => {
          const live = computeStudioLiveStatus(info.row.original, now);
          return (
            <div className="flex flex-col items-start gap-1">
              <MonoBadge tone={live.isOpen ? "solid" : "outline"} dot>
                {live.statusLabel}
              </MonoBadge>
              <span className="text-[11px] text-[#666666]">
                Mode: {info.getValue()}
              </span>
            </div>
          );
        },
      }),
      studioColumnHelper.accessor("pickupLeadTime", {
        header: "Pickup Lead",
        cell: info => (
          <span className="text-[12px] text-[#52525B]">{info.getValue()}</span>
        ),
      }),
      studioColumnHelper.display({
        id: "actions",
        header: "Action",
        cell: info => (
          <button
            type="button"
            onClick={() => handleOpenStudioEditor(info.row.original)}
            data-testid={`edit-studio-${info.row.original.code}`}
            className="inline-flex h-8 items-center rounded-[2px] border border-[#0A0A0A] px-3 text-[11px] font-medium text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#FFFFFF]"
          >
            Edit Hours
          </button>
        ),
      }),
    ],
    [now]
  );

  const studiosTable = useReactTable({
    data: filteredStudios,
    columns: studioColumns,
    state: { sorting: studioSorting },
    onSortingChange: setStudioSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // TanStack Table — Inquiries
  const inquiryColumns = useMemo(
    () => [
      inquiryColumnHelper.accessor("referenceCode", {
        header: "Reference",
        cell: info => (
          <span className="tabular-mono text-[12px] font-semibold text-[#0A0A0A]">
            {info.getValue()}
          </span>
        ),
      }),
      inquiryColumnHelper.accessor("name", {
        header: "Client",
        cell: info => (
          <div>
            <p className="font-medium text-[#0A0A0A]">{info.getValue()}</p>
            <p className="text-[11px] text-[#666666]">
              {info.row.original.email}
            </p>
          </div>
        ),
      }),
      inquiryColumnHelper.accessor("topic", {
        header: "Topic",
        cell: info => (
          <div>
            <p className="text-[12px] font-medium text-[#0A0A0A]">
              {info.getValue().replace(/_/g, " ")}
            </p>
            {info.row.original.productHandle && (
              <p className="tabular-mono text-[11px] text-[#8C8C8C]">
                {info.row.original.productHandle}
              </p>
            )}
          </div>
        ),
      }),
      inquiryColumnHelper.accessor("studioSlug", {
        header: "Studio",
        cell: info => {
          const slug = info.getValue();
          const st = dashboard?.studios.find(s => s.slug === slug);
          return (
            <span className="tabular-mono text-[12px] text-[#52525B]">
              {st ? st.code : "GEN"}
            </span>
          );
        },
      }),
      inquiryColumnHelper.accessor("status", {
        header: "Status",
        cell: info => {
          const row = info.row.original;
          return (
            <select
              aria-label={`Status for ${row.referenceCode}`}
              data-testid={`inquiry-status-${row.referenceCode}`}
              value={row.status}
              onChange={e =>
                void handleUpdateInquiryStatus(
                  row.id,
                  e.target.value as InquiryStatus
                )
              }
              className="h-8 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-2 text-[11px] font-medium uppercase text-[#0A0A0A]"
            >
              <option value="new">NEW</option>
              <option value="scheduled">SCHEDULED</option>
              <option value="resolved">RESOLVED</option>
            </select>
          );
        },
      }),
      inquiryColumnHelper.display({
        id: "notes",
        header: "Message & Notes",
        cell: info => {
          const row = info.row.original;
          const isEditing = editingNoteId === row.id;
          return (
            <div className="max-w-[260px] space-y-1">
              <p className="text-[12px] text-[#52525B] line-clamp-2">
                {row.message}
              </p>
              {isEditing ? (
                <div className="flex items-center gap-1 pt-1">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={e => setNoteDraft(e.target.value)}
                    placeholder="Internal studio note..."
                    className="h-7 flex-1 rounded-[2px] border border-[#0A0A0A] px-2 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveInquiryNote(row.id)}
                    className="h-7 rounded-[2px] bg-[#0A0A0A] px-2 text-[10px] font-medium text-[#FFFFFF]"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNoteId(row.id);
                    setNoteDraft(row.internalNotes ?? "");
                  }}
                  className="text-[11px] text-[#8C8C8C] underline underline-offset-2 hover:text-[#0A0A0A]"
                >
                  {row.internalNotes ? `Note: ${row.internalNotes}` : "+ Add note"}
                </button>
              )}
            </div>
          );
        },
      }),
    ],
    [dashboard?.studios, editingNoteId, noteDraft]
  );

  const inquiriesTable = useReactTable({
    data: filteredInquiries,
    columns: inquiryColumns,
    state: { sorting: inquirySorting },
    onSortingChange: setInquirySorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // 1-to-1 Reconciled Formula-Safe CSV Exports (strictly matching active table rows)
  const handleExportStudiosCsv = () => {
    const visibleRows = studiosTable.getRowModel().rows.map(r => r.original);
    const csv = buildSafeCsv(visibleRows, [
      { header: "code", accessor: s => s.code },
      { header: "name", accessor: s => s.name },
      { header: "city", accessor: s => s.city },
      { header: "country", accessor: s => s.country },
      { header: "timezone", accessor: s => s.timezone },
      {
        header: "live_status",
        accessor: s => computeStudioLiveStatus(s, now).statusLabel,
      },
      { header: "status_override", accessor: s => s.statusOverride },
      { header: "pickup_lead_time", accessor: s => s.pickupLeadTime },
      { header: "phone", accessor: s => s.phone },
      { header: "email", accessor: s => s.email },
    ]);
    downloadCsvFile("nori-studios-export.csv", csv);
    toast("Studios CSV exported", {
      description: `${visibleRows.length} studio rows exported (formula-safe).`,
    });
  };

  const handleExportInquiriesCsv = () => {
    const visibleRows = inquiriesTable.getRowModel().rows.map(r => r.original);
    const csv = buildSafeCsv(visibleRows, [
      { header: "reference_code", accessor: r => r.referenceCode },
      { header: "name", accessor: r => r.name },
      { header: "email", accessor: r => r.email },
      { header: "topic", accessor: r => r.topic },
      { header: "studio_slug", accessor: r => r.studioSlug ?? "" },
      { header: "product_handle", accessor: r => r.productHandle ?? "" },
      { header: "preferred_date", accessor: r => r.preferredDate ?? "" },
      { header: "status", accessor: r => r.status },
      { header: "message", accessor: r => r.message },
      { header: "internal_notes", accessor: r => r.internalNotes ?? "" },
    ]);
    downloadCsvFile("nori-inquiries-export.csv", csv);
    toast("Inquiries CSV exported", {
      description: `${visibleRows.length} filtered inquiry rows exported (1-to-1 with UI).`,
    });
  };

  // Signed-out Gate (when neither real admin nor Demo Admin is active)
  if (!canAccessConsole) {
    return (
      <StorefrontLayout>
        <div className="mx-auto flex min-h-[68vh] max-w-[680px] flex-col justify-center px-4 py-16 sm:px-6">
          <div className="rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] p-7 sm:p-10 space-y-6">
            <div className="flex items-center justify-between gap-2">
              <MonoBadge tone="solid" dot>
                Protected Storefront Console
              </MonoBadge>
              <Shield className="h-4 w-4 text-[#0A0A0A]" strokeWidth={1.75} />
            </div>

            <div>
              <h1 className="font-display text-[28px] sm:text-[34px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                Nori &amp; Co. Storefront Customizer
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-[#52525B]">
                Manage multi-branch studio hours, homepage announcement &amp;
                collection order, client fitting inquiries, and Shopify Storefront
                API readiness.
              </p>
            </div>

            <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-1.5 text-[12px] text-[#52525B]">
              <p className="font-semibold text-[#0A0A0A]">
                Isolated Signed-Out Demo Admin Available
              </p>
              <p>
                Visitors can launch an isolated per-session Demo Admin sandbox
                to test editing studio hours, reordering collections, triaging
                inquiries, and exporting CSV without modifying live database
                records or elevating to{" "}
                <span className="tabular-mono text-[#0A0A0A]">
                  adminProcedure
                </span>
                .
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => void enterDemoAdmin()}
                data-testid="enter-demo-admin-btn"
                className="inline-flex h-12 flex-1 items-center justify-center rounded-[2px] bg-[#0A0A0A] px-6 text-[13px] font-medium text-[#FFFFFF] hover:bg-[#262626]"
              >
                Try Demo Admin
              </button>
              <button
                type="button"
                onClick={() => startLogin()}
                className="inline-flex h-12 items-center justify-center rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-5 text-[13px] font-medium text-[#0A0A0A] hover:bg-[#FAFAFA]"
              >
                Sign in with Manus OAuth
              </button>
            </div>

            <div className="border-t border-[#EAEAEA] pt-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-[12px] text-[#52525B] hover:text-[#0A0A0A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Return to Storefront</span>
              </Link>
            </div>
          </div>
        </div>
      </StorefrontLayout>
    );
  }

  // Active Admin Console Shell — Fixed-Width Sidebar + Stable Scrollbar Gutter (0px Tab Shift)
  const openStudiosCount = (dashboard?.studios ?? []).filter(
    s => computeStudioLiveStatus(s, now).isOpen
  ).length;
  const newInquiriesCount = (dashboard?.inquiries ?? []).filter(
    i => i.status === "new"
  ).length;
  const totalVariants = products.reduce((sum, p) => sum + p.variants.length, 0);

  return (
    <div
      data-testid="admin-console-shell"
      className="flex min-h-screen lg:h-screen w-full flex-col lg:flex-row lg:overflow-hidden bg-[#FFFFFF] text-[#0A0A0A]"
    >
      {/* Fixed-Width Left Sidebar (248px locked on desktop) */}
      <aside
        data-testid="admin-sidebar"
        className="w-full lg:w-[248px] lg:shrink-0 lg:h-screen lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-[#E5E5E5] bg-[#FAFAFA] flex flex-col justify-between"
      >
        <div>
          <div className="flex h-16 items-center justify-between border-b border-[#E5E5E5] px-5">
            <Link href="/" aria-label="Return to Nori & Co. storefront">
              <BrandMark />
            </Link>
            <MonoBadge tone={isRealAdmin ? "solid" : "tonal"}>
              {isRealAdmin ? "Live" : "Demo"}
            </MonoBadge>
          </div>

          {/* Desktop vertical nav / Mobile horizontal snap rail */}
          <nav
            aria-label="Admin sections"
            className="snap-rail gap-1.5 p-3 lg:flex lg:flex-col lg:overflow-visible lg:p-3"
          >
            {ADMIN_NAV.map(item => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  data-testid={`admin-tab-${item.id}`}
                  className={`snap-start shrink-0 flex h-10 items-center gap-2.5 rounded-[2px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#0A0A0A] text-[#FFFFFF]"
                      : "text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#0A0A0A]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block border-t border-[#E5E5E5] p-4 pb-16 space-y-2.5">
          <Link
            href="/"
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] text-[12px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>View Live Storefront</span>
          </Link>

          {isRealAdmin ? (
            <button
              type="button"
              onClick={async () => {
                await logoutMutation.mutateAsync();
                window.location.href = "/";
              }}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[2px] border border-[#E5E5E5] text-[12px] text-[#666666] hover:text-[#0A0A0A]"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Sign Out</span>
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void resetDemoAdmin()}
                data-testid="demo-reset-btn"
                className="flex h-9 flex-1 items-center justify-center gap-1 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] text-[11px] font-medium text-[#0A0A0A] hover:border-[#0A0A0A]"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={() => void exitDemoAdmin()}
                data-testid="demo-exit-btn"
                className="flex h-9 flex-1 items-center justify-center gap-1 rounded-[2px] border border-[#E5E5E5] bg-[#FFFFFF] text-[11px] text-[#52525B] hover:text-[#0A0A0A]"
              >
                <LogOut className="h-3 w-3" strokeWidth={1.75} />
                <span>Exit</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Right Scroll Pane with Forced Stable Scrollbar Gutter -> 0px Shift */}
      <main
        data-testid="admin-main-pane"
        className="flex-1 min-w-0 lg:h-screen admin-scroll-pane bg-[#FFFFFF]"
      >
        {/* Top Mode Banner */}
        {!isRealAdmin && (
          <div className="border-b border-[#0A0A0A] bg-[#0A0A0A] px-5 py-2.5 text-[#FFFFFF]">
            <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-2 text-[12px]">
              <p>
                <span className="font-semibold">Signed-Out Demo Admin</span> —
                Changes stay isolated to your browser session (
                <span className="tabular-mono">
                  {dashboard?.demoChangeCount ?? demoChangeCount} edits
                </span>
                ) and never write to production tables.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void resetDemoAdmin()}
                  data-testid="banner-demo-reset"
                  className="rounded-[2px] border border-[#52525B] px-2.5 py-1 text-[11px] hover:border-[#FFFFFF]"
                >
                  Reset Demo
                </button>
                <button
                  type="button"
                  onClick={() => void exitDemoAdmin()}
                  data-testid="banner-demo-exit"
                  className="rounded-[2px] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#0A0A0A]"
                >
                  Exit Demo
                </button>
              </div>
            </div>
          </div>
        )}

        <div
          data-testid="admin-content-container"
          className="mx-auto max-w-[1080px] px-4 py-7 sm:px-8"
        >
          {loadingDashboard || !dashboard ? (
            <div className="space-y-4">
              <div className="h-10 w-64 bg-[#F4F4F5] animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-24 bg-[#F4F4F5] animate-pulse" />
                <div className="h-24 bg-[#F4F4F5] animate-pulse" />
                <div className="h-24 bg-[#F4F4F5] animate-pulse" />
                <div className="h-24 bg-[#F4F4F5] animate-pulse" />
              </div>
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {activeTab === "overview" && (
                <div className="space-y-8">
                  <div className="border-b border-[#E5E5E5] pb-5">
                    <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
                      Storefront Operations ·{" "}
                      {isRealAdmin ? "Cloud MySQL Live" : "Isolated Demo Session"}
                    </p>
                    <h1 className="mt-1 font-display text-[28px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                      Overview
                    </h1>
                  </div>

                  {/* 2-col Mobile / 4-col Desktop KPI Tiles */}
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
                    <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                      <p className="text-[11px] text-[#666666]">
                        Studios Open Now
                      </p>
                      <p className="mt-1.5 tabular-mono text-[24px] font-semibold text-[#0A0A0A]">
                        {openStudiosCount}/{dashboard.studios.length}
                      </p>
                    </div>
                    <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                      <p className="text-[11px] text-[#666666]">
                        New Client Inquiries
                      </p>
                      <p className="mt-1.5 tabular-mono text-[24px] font-semibold text-[#0A0A0A]">
                        {newInquiriesCount}
                      </p>
                    </div>
                    <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                      <p className="text-[11px] text-[#666666]">
                        Catalog / Variants
                      </p>
                      <p className="mt-1.5 tabular-mono text-[24px] font-semibold text-[#0A0A0A]">
                        {products.length} / {totalVariants}
                      </p>
                    </div>
                    <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                      <p className="text-[11px] text-[#666666]">
                        Shopify Adapter
                      </p>
                      <p className="mt-1.5 tabular-mono text-[18px] font-semibold text-[#0A0A0A]">
                        {dashboard.shopifyStatus.mode === "live"
                          ? "Live API"
                          : "Preview"}
                      </p>
                    </div>
                  </div>

                  {/* Live Flagship Status Cards */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-[14px] font-semibold text-[#0A0A0A]">
                        Live Flagship Pickup Clocks
                      </h2>
                      <Link
                        href="/admin/studios"
                        className="text-[12px] font-medium text-[#52525B] underline underline-offset-4 hover:text-[#0A0A0A]"
                      >
                        Manage Hours
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {dashboard.studios.map(studio => {
                        const live = computeStudioLiveStatus(studio, now);
                        return (
                          <div
                            key={studio.slug}
                            className="rounded-[2px] border border-[#E5E5E5] p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-[14px]">
                                {studio.name}
                              </span>
                              <MonoBadge
                                tone={live.isOpen ? "solid" : "outline"}
                                dot
                              >
                                {live.statusLabel}
                              </MonoBadge>
                            </div>
                            <p className="tabular-mono text-[12px] text-[#52525B]">
                              {live.localTime} {live.timezoneAbbr} ·{" "}
                              {live.nextChangeLabel}
                            </p>
                            <p className="text-[12px] text-[#666666]">
                              {studio.pickupLeadTime} · Override:{" "}
                              <span className="tabular-mono">
                                {studio.statusOverride}
                              </span>
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recent Inquiries Snapshot */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-[14px] font-semibold text-[#0A0A0A]">
                        Recent Client Inquiries ({dashboard.inquiries.length})
                      </h2>
                      <Link
                        href="/admin/inquiries"
                        className="text-[12px] font-medium text-[#52525B] underline underline-offset-4 hover:text-[#0A0A0A]"
                      >
                        Open Inquiry Desk
                      </Link>
                    </div>
                    <div className="divide-y divide-[#EAEAEA] rounded-[2px] border border-[#E5E5E5]">
                      {dashboard.inquiries.slice(0, 4).map(inq => (
                        <div
                          key={inq.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13px]"
                        >
                          <div className="min-w-0">
                            <span className="tabular-mono text-[11px] font-semibold text-[#0A0A0A] mr-2">
                              {inq.referenceCode}
                            </span>
                            <span className="font-medium text-[#0A0A0A]">
                              {inq.name}
                            </span>
                            <span className="text-[#666666]">
                              {" "}
                              — {inq.topic.replace(/_/g, " ")}
                            </span>
                          </div>
                          <MonoBadge
                            tone={inq.status === "new" ? "solid" : "tonal"}
                          >
                            {inq.status}
                          </MonoBadge>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: STUDIOS & LIVE HOURS (TanStack Table + CSV + Inline Editor) */}
              {activeTab === "studios" && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-3 border-b border-[#E5E5E5] pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
                        Multi-Branch Pickup Locations
                      </p>
                      <h1 className="mt-1 font-display text-[28px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                        Studios &amp; Live Hours
                      </h1>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportStudiosCsv}
                      data-testid="export-studios-csv"
                      className="inline-flex h-10 items-center gap-1.5 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-4 text-[12px] font-medium text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#FFFFFF]"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>
                        Export CSV ({studiosTable.getRowModel().rows.length})
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="search"
                      value={studioSearch}
                      onChange={e => setStudioSearch(e.target.value)}
                      placeholder="Filter studios by city, code, or timezone..."
                      className="h-10 w-full max-w-sm rounded-[2px] border border-[#D4D4D8] px-3 text-[13px] focus:border-[#0A0A0A] focus:outline-none"
                    />
                  </div>

                  <div className="overflow-x-auto rounded-[2px] border border-[#E5E5E5]">
                    <table className="w-full text-left text-[13px] border-collapse">
                      <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-[11px] uppercase tracking-[0.08em] text-[#666666]">
                        {studiosTable.getHeaderGroups().map(hg => (
                          <tr key={hg.id}>
                            {hg.headers.map(header => (
                              <th
                                key={header.id}
                                className="px-4 py-3 font-medium whitespace-nowrap"
                              >
                                {header.isPlaceholder ? null : (
                                  <button
                                    type="button"
                                    onClick={header.column.getToggleSortingHandler()}
                                    className="inline-flex items-center gap-1 hover:text-[#0A0A0A]"
                                  >
                                    {flexRender(
                                      header.column.columnDef.header,
                                      header.getContext()
                                    )}
                                    {header.column.getCanSort() && (
                                      <ArrowUpDown className="h-3 w-3" />
                                    )}
                                  </button>
                                )}
                              </th>
                            ))}
                          </tr>
                        ))}
                      </thead>
                      <tbody className="divide-y divide-[#EAEAEA]">
                        {studiosTable.getRowModel().rows.map(row => (
                          <tr key={row.id} className="hover:bg-[#FAFAFA]">
                            {row.getVisibleCells().map(cell => (
                              <td key={cell.id} className="px-4 py-3.5 align-top">
                                {flexRender(
                                  cell.column.columnDef.cell,
                                  cell.getContext()
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Inline Studio Schedule Editor */}
                  {editingStudioSlug && studioDraft && (
                    <div
                      data-testid="studio-editor-panel"
                      className="rounded-[2px] border border-[#0A0A0A] bg-[#FAFAFA] p-5 space-y-5"
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-[18px] font-semibold">
                          Editing Schedule:{" "}
                          {dashboard.studios.find(
                            s => s.slug === editingStudioSlug
                          )?.name ?? editingStudioSlug}
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStudioSlug(null);
                            setStudioDraft(null);
                          }}
                          className="text-[12px] text-[#666666] hover:text-[#0A0A0A]"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-[#52525B]">
                            Live Status Override
                          </label>
                          <select
                            data-testid="studio-override-select"
                            value={studioDraft.statusOverride}
                            onChange={e =>
                              setStudioDraft({
                                ...studioDraft,
                                statusOverride: e.target
                                  .value as StudioStatusOverride,
                              })
                            }
                            className="h-10 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px]"
                          >
                            <option value="auto">Automatic (IANA Hours)</option>
                            <option value="force_open">Force Open Now</option>
                            <option value="force_closed">Force Closed Now</option>
                          </select>
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-[#52525B]">
                            Pickup Lead Time
                          </label>
                          <input
                            type="text"
                            value={studioDraft.pickupLeadTime}
                            onChange={e =>
                              setStudioDraft({
                                ...studioDraft,
                                pickupLeadTime: e.target.value,
                              })
                            }
                            className="h-10 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px]"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-[#52525B]">
                            Override Note (Optional)
                          </label>
                          <input
                            type="text"
                            value={studioDraft.overrideNote}
                            onChange={e =>
                              setStudioDraft({
                                ...studioDraft,
                                overrideNote: e.target.value,
                              })
                            }
                            placeholder="e.g. Private press preview"
                            className="h-10 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[13px]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {DAY_KEYS.map(day => {
                          const entry = studioDraft.weeklyHours[day];
                          return (
                            <div
                              key={day}
                              className="rounded-[2px] border border-[#E5E5E5] bg-[#FFFFFF] p-3 space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[12px] font-semibold">
                                  {DAY_LABELS[day]}
                                </span>
                                <label className="inline-flex items-center gap-1 text-[11px] text-[#666666]">
                                  <input
                                    type="checkbox"
                                    checked={entry.closed}
                                    onChange={e =>
                                      setStudioDraft({
                                        ...studioDraft,
                                        weeklyHours: {
                                          ...studioDraft.weeklyHours,
                                          [day]: {
                                            ...entry,
                                            closed: e.target.checked,
                                          },
                                        },
                                      })
                                    }
                                  />
                                  Closed
                                </label>
                              </div>
                              {!entry.closed && (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="time"
                                    value={entry.open}
                                    onChange={e =>
                                      setStudioDraft({
                                        ...studioDraft,
                                        weeklyHours: {
                                          ...studioDraft.weeklyHours,
                                          [day]: {
                                            ...entry,
                                            open: e.target.value,
                                          },
                                        },
                                      })
                                    }
                                    className="h-8 flex-1 rounded-[2px] border border-[#D4D4D8] px-1.5 text-[11px] tabular-mono"
                                  />
                                  <span className="text-[11px]">–</span>
                                  <input
                                    type="time"
                                    value={entry.close}
                                    onChange={e =>
                                      setStudioDraft({
                                        ...studioDraft,
                                        weeklyHours: {
                                          ...studioDraft.weeklyHours,
                                          [day]: {
                                            ...entry,
                                            close: e.target.value,
                                          },
                                        },
                                      })
                                    }
                                    className="h-8 flex-1 rounded-[2px] border border-[#D4D4D8] px-1.5 text-[11px] tabular-mono"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleSaveStudio()}
                          data-testid="save-studio-btn"
                          className="inline-flex h-10 items-center rounded-[2px] bg-[#0A0A0A] px-5 text-[12px] font-medium text-[#FFFFFF]"
                        >
                          Save Studio Schedule
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: MERCHANDISING & EDITORIAL */}
              {activeTab === "merchandising" && merchForm && (
                <div className="space-y-8">
                  <div className="border-b border-[#E5E5E5] pb-5">
                    <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
                      Storefront Presentation
                    </p>
                    <h1 className="mt-1 font-display text-[28px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                      Merchandising &amp; Lookbook
                    </h1>
                  </div>

                  <form
                    onSubmit={handleSaveMerchandising}
                    className="space-y-6 rounded-[2px] border border-[#E5E5E5] p-5 sm:p-6"
                  >
                    <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-4">
                      <div>
                        <h2 className="text-[14px] font-semibold text-[#0A0A0A]">
                          Top Announcement Bar
                        </h2>
                        <p className="text-[12px] text-[#666666]">
                          Displayed above the sticky monochrome navigation bar.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-[12px] font-medium">
                        <input
                          type="checkbox"
                          checked={merchForm.announcementEnabled}
                          onChange={e =>
                            setMerchForm({
                              ...merchForm,
                              announcementEnabled: e.target.checked,
                            })
                          }
                        />
                        Enabled
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2 flex flex-col gap-1.5">
                        <label className="text-[12px] font-medium">
                          Announcement Text
                        </label>
                        <input
                          type="text"
                          value={merchForm.announcementText}
                          onChange={e =>
                            setMerchForm({
                              ...merchForm,
                              announcementText: e.target.value,
                            })
                          }
                          className="h-10 rounded-[2px] border border-[#D4D4D8] px-3 text-[13px]"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[12px] font-medium">
                          Target Route
                        </label>
                        <input
                          type="text"
                          value={merchForm.announcementHref}
                          onChange={e =>
                            setMerchForm({
                              ...merchForm,
                              announcementHref: e.target.value,
                            })
                          }
                          className="h-10 rounded-[2px] border border-[#D4D4D8] px-3 text-[13px] tabular-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 border-t border-[#EAEAEA] pt-5">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[12px] font-medium">
                          Homepage Hero Headline
                        </label>
                        <input
                          type="text"
                          value={merchForm.heroHeadline}
                          onChange={e =>
                            setMerchForm({
                              ...merchForm,
                              heroHeadline: e.target.value,
                            })
                          }
                          className="h-10 rounded-[2px] border border-[#D4D4D8] px-3 text-[13px]"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[12px] font-medium">
                          Homepage Hero Subtext
                        </label>
                        <textarea
                          rows={2}
                          value={merchForm.heroSubtext}
                          onChange={e =>
                            setMerchForm({
                              ...merchForm,
                              heroSubtext: e.target.value,
                            })
                          }
                          className="rounded-[2px] border border-[#D4D4D8] p-3 text-[13px]"
                        />
                      </div>
                    </div>

                    {/* Featured Collection Order */}
                    <div className="border-t border-[#EAEAEA] pt-5 space-y-3">
                      <h2 className="text-[14px] font-semibold text-[#0A0A0A]">
                        Featured Collection Order
                      </h2>
                      <div className="divide-y divide-[#EAEAEA] rounded-[2px] border border-[#E5E5E5]">
                        {merchForm.featuredCollectionOrder.map((handle, idx) => {
                          const col = dashboard.collections.find(
                            c => c.handle === handle
                          );
                          return (
                            <div
                              key={handle}
                              className="flex items-center justify-between px-4 py-3 text-[13px]"
                            >
                              <div className="flex items-center gap-3">
                                <span className="tabular-mono text-[11px] text-[#8C8C8C]">
                                  0{idx + 1}
                                </span>
                                <span className="font-medium text-[#0A0A0A]">
                                  {col?.title ?? handle}
                                </span>
                                <span className="tabular-mono text-[11px] text-[#8C8C8C]">
                                  /collections/{handle}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveCollection(idx, -1)}
                                  aria-label={`Move ${handle} up`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#D4D4D8] disabled:opacity-35 hover:border-[#0A0A0A]"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    idx ===
                                    merchForm.featuredCollectionOrder.length - 1
                                  }
                                  onClick={() => handleMoveCollection(idx, 1)}
                                  aria-label={`Move ${handle} down`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-[#D4D4D8] disabled:opacity-35 hover:border-[#0A0A0A]"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        data-testid="save-merchandising-btn"
                        className="inline-flex h-10 items-center rounded-[2px] bg-[#0A0A0A] px-5 text-[12px] font-medium text-[#FFFFFF]"
                      >
                        Save Merchandising Changes
                      </button>
                    </div>
                  </form>

                  {/* Lookbook Editorial Visibility */}
                  <div className="space-y-3">
                    <h2 className="text-[14px] font-semibold text-[#0A0A0A]">
                      Lookbook Editorial Visibility
                    </h2>
                    <div className="divide-y divide-[#EAEAEA] rounded-[2px] border border-[#E5E5E5]">
                      {dashboard.lookbooks.map(story => (
                        <div
                          key={story.slug}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                        >
                          <div>
                            <p className="text-[13px] font-medium text-[#0A0A0A]">
                              {story.title}
                            </p>
                            <p className="tabular-mono text-[11px] text-[#8C8C8C]">
                              {story.season} · /lookbook/{story.slug}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleLookbook(
                                story.slug,
                                !story.published
                              )
                            }
                            className={`h-8 rounded-[2px] border px-3 text-[11px] font-medium ${
                              story.published
                                ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                                : "border-[#D4D4D8] bg-[#FFFFFF] text-[#52525B]"
                            }`}
                          >
                            {story.published ? "Published" : "Hidden"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: INQUIRIES (TanStack Table + Filter + Status Triage + 1-to-1 CSV) */}
              {activeTab === "inquiries" && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-3 border-b border-[#E5E5E5] pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
                        {isRealAdmin
                          ? "Client Desk Triage · Live Cloud DB"
                          : "Sample Inquiries · Isolated Demo Dataset"}
                      </p>
                      <h1 className="mt-1 font-display text-[28px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                        Customer Inquiries
                      </h1>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportInquiriesCsv}
                      data-testid="export-inquiries-csv"
                      className="inline-flex h-10 items-center gap-1.5 rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] px-4 text-[12px] font-medium text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#FFFFFF]"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>
                        Export CSV ({inquiriesTable.getRowModel().rows.length})
                      </span>
                    </button>
                  </div>

                  {/* Filter Bar */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="search"
                      value={inquirySearch}
                      onChange={e => setInquirySearch(e.target.value)}
                      placeholder="Search ref, client, email, or message..."
                      className="h-10 w-full sm:w-64 rounded-[2px] border border-[#D4D4D8] px-3 text-[13px] focus:border-[#0A0A0A] focus:outline-none"
                    />

                    {(["all", "new", "scheduled", "resolved"] as const).map(
                      st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setInquiryStatusFilter(st)}
                          data-testid={`filter-inq-${st}`}
                          className={`h-10 rounded-[2px] border px-3 text-[12px] font-medium uppercase ${
                            inquiryStatusFilter === st
                              ? "border-[#0A0A0A] bg-[#0A0A0A] text-[#FFFFFF]"
                              : "border-[#D4D4D8] bg-[#FFFFFF] text-[#52525B]"
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}

                    <select
                      aria-label="Filter inquiries by studio"
                      value={inquiryStudioFilter}
                      onChange={e => setInquiryStudioFilter(e.target.value)}
                      className="h-10 rounded-[2px] border border-[#D4D4D8] bg-[#FFFFFF] px-3 text-[12px]"
                    >
                      <option value="all">All Studios</option>
                      {dashboard.studios.map(s => (
                        <option key={s.slug} value={s.slug}>
                          {s.city} ({s.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="overflow-x-auto rounded-[2px] border border-[#E5E5E5]">
                    <table
                      data-testid="inquiries-table"
                      className="w-full text-left text-[13px] border-collapse"
                    >
                      <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-[11px] uppercase tracking-[0.08em] text-[#666666]">
                        {inquiriesTable.getHeaderGroups().map(hg => (
                          <tr key={hg.id}>
                            {hg.headers.map(header => (
                              <th
                                key={header.id}
                                className="px-4 py-3 font-medium whitespace-nowrap"
                              >
                                {header.isPlaceholder ? null : (
                                  <button
                                    type="button"
                                    onClick={header.column.getToggleSortingHandler()}
                                    className="inline-flex items-center gap-1 hover:text-[#0A0A0A]"
                                  >
                                    {flexRender(
                                      header.column.columnDef.header,
                                      header.getContext()
                                    )}
                                    {header.column.getCanSort() && (
                                      <ArrowUpDown className="h-3 w-3" />
                                    )}
                                  </button>
                                )}
                              </th>
                            ))}
                          </tr>
                        ))}
                      </thead>
                      <tbody className="divide-y divide-[#EAEAEA]">
                        {inquiriesTable.getRowModel().rows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-4 py-10 text-center text-[13px] text-[#666666]"
                            >
                              No inquiries match the current filters.
                            </td>
                          </tr>
                        ) : (
                          inquiriesTable.getRowModel().rows.map(row => (
                            <tr
                              key={row.id}
                              data-testid={`inquiry-row-${row.original.referenceCode}`}
                              className="hover:bg-[#FAFAFA]"
                            >
                              {row.getVisibleCells().map(cell => (
                                <td
                                  key={cell.id}
                                  className="px-4 py-3.5 align-top"
                                >
                                  {flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext()
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 5: SHOPIFY STOREFRONT SETUP & READINESS */}
              {activeTab === "shopify-setup" && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-3 border-b border-[#E5E5E5] pb-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="tabular-mono text-[11px] uppercase tracking-[0.14em] text-[#8C8C8C]">
                        Commerce System of Record
                      </p>
                      <h1 className="mt-1 font-display text-[28px] font-semibold tracking-[-0.03em] text-[#0A0A0A]">
                        Shopify Storefront Setup
                      </h1>
                    </div>
                    <MonoBadge
                      tone={
                        dashboard.shopifyStatus.mode === "live"
                          ? "solid"
                          : "tonal"
                      }
                      dot
                    >
                      {dashboard.shopifyStatus.mode === "live"
                        ? "Live Shopify Storefront API"
                        : "Fixture Storefront Preview Mode"}
                    </MonoBadge>
                  </div>

                  {/* Runtime Env Readiness Matrix */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-[2px] border border-[#E5E5E5] p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="tabular-mono text-[12px] font-semibold">
                          SHOPIFY_STORE_DOMAIN
                        </span>
                        <MonoBadge
                          tone={
                            dashboard.shopifyStatus.hasDomain
                              ? "solid"
                              : "outline"
                          }
                        >
                          {dashboard.shopifyStatus.hasDomain
                            ? "Configured"
                            : "Not Set"}
                        </MonoBadge>
                      </div>
                      <p className="text-[12px] text-[#666666]">
                        {dashboard.shopifyStatus.storeDomain ??
                          "Example: nori-studio.myshopify.com"}
                      </p>
                    </div>

                    <div className="rounded-[2px] border border-[#E5E5E5] p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="tabular-mono text-[12px] font-semibold">
                          SHOPIFY_STOREFRONT_ACCESS_TOKEN
                        </span>
                        <MonoBadge
                          tone={
                            dashboard.shopifyStatus.hasStorefrontToken
                              ? "solid"
                              : "outline"
                          }
                        >
                          {dashboard.shopifyStatus.hasStorefrontToken
                            ? "Configured"
                            : "Not Set"}
                        </MonoBadge>
                      </div>
                      <p className="text-[12px] text-[#666666]">
                        Server-only Storefront GraphQL token (API version{" "}
                        <span className="tabular-mono">
                          {dashboard.shopifyStatus.apiVersion}
                        </span>
                        ). Never exposed to client bundles.
                      </p>
                    </div>
                  </div>

                  {/* Architecture Guarantees */}
                  <div className="rounded-[2px] border border-[#E5E5E5] bg-[#FAFAFA] p-5 space-y-3">
                    <h2 className="text-[14px] font-semibold text-[#0A0A0A]">
                      Adapter &amp; Architecture Guarantees
                    </h2>
                    <ul className="space-y-2 text-[13px] text-[#52525B]">
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0A0A0A]" />
                        <span>
                          <strong>Zero duplicate commerce tables:</strong>{" "}
                          Shopify owns 100% of products, variant stock, carts,
                          and hosted checkout. Cloud MySQL stores only studios,
                          editorial merchandising, and client inquiries.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0A0A0A]" />
                        <span>
                          <strong>Full GraphQL Cart API wired:</strong>{" "}
                          <span className="tabular-mono text-[12px]">
                            cartCreate, cartLinesAdd, cartLinesUpdate,
                            cartLinesRemove, cartDiscountCodesUpdate,
                            cartAttributesUpdate, cartQuery
                          </span>{" "}
                          activate automatically as soon as credentials exist.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0A0A0A]" />
                        <span>
                          <strong>Cross-site embedded preview cookies:</strong>{" "}
                          Signed{" "}
                          <span className="tabular-mono text-[12px]">
                            HttpOnly; Secure; SameSite=None; Partitioned
                          </span>{" "}
                          cart cookies persist across reloads inside Manus
                          Preview and standalone domains.
                        </span>
                      </li>
                    </ul>
                  </div>

                  {/* 1-Step Connection Handoff */}
                  <div className="rounded-[2px] border border-[#0A0A0A] bg-[#FFFFFF] p-5 space-y-3">
                    <h2 className="text-[14px] font-semibold text-[#0A0A0A]">
                      Connect Your Live Shopify Store (1-Step Handoff)
                    </h2>
                    <ol className="list-decimal list-inside space-y-2 text-[13px] text-[#52525B]">
                      <li>
                        Open{" "}
                        <span className="tabular-mono font-medium text-[#0A0A0A]">
                          Settings → Integrations → Shopify
                        </span>{" "}
                        in your Manus project dashboard and authorize your store
                        (or add{" "}
                        <span className="tabular-mono text-[#0A0A0A]">
                          SHOPIFY_STORE_DOMAIN
                        </span>{" "}
                        and{" "}
                        <span className="tabular-mono text-[#0A0A0A]">
                          SHOPIFY_STOREFRONT_ACCESS_TOKEN
                        </span>{" "}
                        in Secrets).
                      </li>
                      <li>
                        For Hydrogen / Storefront channel CLI provisioning, run{" "}
                        <span className="tabular-mono rounded-[2px] bg-[#F4F4F5] px-1.5 py-0.5 text-[12px] text-[#0A0A0A]">
                          npx @shopify/hydrogen@preview setup
                        </span>{" "}
                        and sync your Storefront API token.
                      </li>
                      <li>
                        Reload the storefront — the adapter immediately shifts
                        from Fixture Preview Mode to live catalog inventory and
                        hosted Shopify{" "}
                        <span className="tabular-mono text-[#0A0A0A]">
                          checkoutUrl
                        </span>{" "}
                        handoffs.
                      </li>
                    </ol>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
