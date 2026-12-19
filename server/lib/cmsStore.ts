import crypto from "node:crypto";
import { TRPCError } from "@trpc/server";
import { asc, desc, eq } from "drizzle-orm";
import type { Request, Response } from "express";
import {
  customerInquiries,
  editorialPages,
  studioLocations,
  type CustomerInquiryRow,
  type EditorialPageRow,
  type StudioLocationRow,
} from "../../drizzle/schema";
import {
  DEFAULT_MERCHANDISING_CONFIG,
  ensureDemoSeed,
  SEED_EDITORIALS,
  SEED_INQUIRIES,
  SEED_STUDIOS,
} from "../../seed/demo";
import type {
  CustomerInquiry,
  InquiryStatus,
  InquiryTopic,
  LookbookEditorial,
  MerchandisingConfig,
  StudioLocation,
  StudioStatusOverride,
  WeeklyHoursMap,
} from "../../shared/types";
import { getDb } from "../db";
import {
  appendCrossSiteCookie,
  DEMO_ADMIN_COOKIE_NAME,
  getCookieValue,
} from "./security";

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapStudioRow(row: StudioLocationRow): StudioLocation {
  return {
    id: row.id,
    slug: row.slug,
    code: row.code,
    name: row.name,
    city: row.city,
    country: row.country,
    addressLine: row.addressLine,
    postalCode: row.postalCode,
    timezone: row.timezone,
    phone: row.phone,
    email: row.email,
    pickupLeadTime: row.pickupLeadTime,
    services: safeParseJson<string[]>(row.servicesJson, []),
    weeklyHours: safeParseJson<WeeklyHoursMap>(
      row.weeklyHoursJson,
      JSON.parse(SEED_STUDIOS[0].weeklyHoursJson) as WeeklyHoursMap
    ),
    statusOverride: row.statusOverride,
    overrideNote: row.overrideNote ?? null,
    imageUrl: row.imageUrl,
    sortOrder: row.sortOrder,
  };
}

function mapLookbookRow(row: EditorialPageRow): LookbookEditorial {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle ?? "",
    season: row.season ?? "Permanent",
    excerpt: row.excerpt ?? "",
    bodyMarkdown: row.bodyMarkdown,
    heroImageUrl: row.heroImageUrl ?? "",
    featuredProductHandles: safeParseJson<string[]>(
      row.featuredProductHandlesJson,
      []
    ),
    published: row.published,
    sortOrder: row.sortOrder,
    publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
  };
}

function mapInquiryRow(row: CustomerInquiryRow): CustomerInquiry {
  return {
    id: row.id,
    referenceCode: row.referenceCode,
    name: row.name,
    email: row.email,
    topic: row.topic,
    studioSlug: row.studioSlug ?? null,
    productHandle: row.productHandle ?? null,
    preferredDate: row.preferredDate ?? null,
    message: row.message,
    status: row.status,
    internalNotes: row.internalNotes ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listStudiosFromDb(): Promise<StudioLocation[]> {
  await ensureDemoSeed();
  const db = await getDb();
  if (!db) {
    return SEED_STUDIOS.map((s, idx) =>
      mapStudioRow({
        ...(s as StudioLocationRow),
        id: idx + 1,
        overrideNote: s.overrideNote ?? null,
        statusOverride: s.statusOverride ?? "auto",
        sortOrder: s.sortOrder ?? idx,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    );
  }
  const rows = await db
    .select()
    .from(studioLocations)
    .orderBy(asc(studioLocations.sortOrder), asc(studioLocations.id));
  return rows.map(mapStudioRow);
}

export async function getMerchandisingFromDb(): Promise<MerchandisingConfig> {
  await ensureDemoSeed();
  const db = await getDb();
  if (!db) return { ...DEFAULT_MERCHANDISING_CONFIG };

  const rows = await db
    .select()
    .from(editorialPages)
    .where(eq(editorialPages.slug, "site-merchandising"))
    .limit(1);

  if (rows.length === 0) return { ...DEFAULT_MERCHANDISING_CONFIG };
  const parsed = safeParseJson<Partial<MerchandisingConfig>>(
    rows[0].configJson,
    {}
  );
  return {
    ...DEFAULT_MERCHANDISING_CONFIG,
    ...parsed,
    featuredCollectionOrder:
      Array.isArray(parsed.featuredCollectionOrder) &&
      parsed.featuredCollectionOrder.length > 0
        ? parsed.featuredCollectionOrder
        : DEFAULT_MERCHANDISING_CONFIG.featuredCollectionOrder,
  };
}

export async function listLookbooksFromDb(
  includeUnpublished = false
): Promise<LookbookEditorial[]> {
  await ensureDemoSeed();
  const db = await getDb();
  if (!db) {
    return SEED_EDITORIALS.filter(e => e.kind === "lookbook").map((e, idx) =>
      mapLookbookRow({
        ...(e as EditorialPageRow),
        id: idx + 10,
        subtitle: e.subtitle ?? null,
        season: e.season ?? null,
        excerpt: e.excerpt ?? null,
        heroImageUrl: e.heroImageUrl ?? null,
        featuredProductHandlesJson: e.featuredProductHandlesJson ?? null,
        configJson: null,
        published: e.published ?? true,
        sortOrder: e.sortOrder ?? idx,
        publishedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    );
  }

  const rows = await db
    .select()
    .from(editorialPages)
    .where(eq(editorialPages.kind, "lookbook"))
    .orderBy(asc(editorialPages.sortOrder), asc(editorialPages.id));

  const mapped = rows.map(mapLookbookRow);
  return includeUnpublished ? mapped : mapped.filter(l => l.published);
}

export async function listInquiriesFromDb(): Promise<CustomerInquiry[]> {
  await ensureDemoSeed();
  const db = await getDb();
  if (!db) {
    return SEED_INQUIRIES.map((i, idx) =>
      mapInquiryRow({
        ...(i as CustomerInquiryRow),
        id: idx + 1,
        studioSlug: i.studioSlug ?? null,
        productHandle: i.productHandle ?? null,
        preferredDate: i.preferredDate ?? null,
        status: i.status ?? "new",
        internalNotes: i.internalNotes ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
    );
  }
  const rows = await db
    .select()
    .from(customerInquiries)
    .orderBy(desc(customerInquiries.createdAt), desc(customerInquiries.id));
  return rows.map(mapInquiryRow);
}

export async function createCustomerInquiryInDb(input: {
  name: string;
  email: string;
  topic: InquiryTopic;
  studioSlug?: string | null;
  productHandle?: string | null;
  preferredDate?: string | null;
  message: string;
}): Promise<CustomerInquiry> {
  await ensureDemoSeed();
  const db = await getDb();
  if (!db) {
    throw new Error("Database is not available");
  }

  const referenceCode = `INQ-${new Date().getUTCFullYear()}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;

  await db.insert(customerInquiries).values({
    referenceCode,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    topic: input.topic,
    studioSlug: input.studioSlug || null,
    productHandle: input.productHandle || null,
    preferredDate: input.preferredDate || null,
    message: input.message.trim(),
    status: "new",
    internalNotes: null,
  });

  const rows = await db
    .select()
    .from(customerInquiries)
    .where(eq(customerInquiries.referenceCode, referenceCode))
    .limit(1);

  if (rows.length === 0) {
    throw new Error("Failed to verify persisted customer inquiry");
  }
  return mapInquiryRow(rows[0]);
}

// ============================================================================
// Real Production Admin Mutations (only invoked by adminProcedure)
// ============================================================================

export async function updateStudioInDb(input: {
  slug: string;
  pickupLeadTime?: string;
  statusOverride?: StudioStatusOverride;
  overrideNote?: string | null;
  weeklyHours?: WeeklyHoursMap;
}): Promise<StudioLocation> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  const patch: Partial<StudioLocationRow> = {};
  if (input.pickupLeadTime !== undefined)
    patch.pickupLeadTime = input.pickupLeadTime;
  if (input.statusOverride !== undefined)
    patch.statusOverride = input.statusOverride;
  if (input.overrideNote !== undefined)
    patch.overrideNote = input.overrideNote || null;
  if (input.weeklyHours !== undefined)
    patch.weeklyHoursJson = JSON.stringify(input.weeklyHours);

  await db
    .update(studioLocations)
    .set(patch)
    .where(eq(studioLocations.slug, input.slug));

  const updated = await db
    .select()
    .from(studioLocations)
    .where(eq(studioLocations.slug, input.slug))
    .limit(1);
  if (updated.length === 0) throw new Error("Studio not found");
  return mapStudioRow(updated[0]);
}

export async function updateMerchandisingInDb(
  patch: Partial<MerchandisingConfig>
): Promise<MerchandisingConfig> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const current = await getMerchandisingFromDb();
  const next: MerchandisingConfig = {
    ...current,
    ...patch,
  };

  await db
    .update(editorialPages)
    .set({ configJson: JSON.stringify(next) })
    .where(eq(editorialPages.slug, "site-merchandising"));

  return next;
}

export async function updateLookbookInDb(input: {
  slug: string;
  published?: boolean;
  sortOrder?: number;
}): Promise<LookbookEditorial> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  const patch: Partial<EditorialPageRow> = {};
  if (input.published !== undefined) patch.published = input.published;
  if (input.sortOrder !== undefined) patch.sortOrder = input.sortOrder;

  await db
    .update(editorialPages)
    .set(patch)
    .where(eq(editorialPages.slug, input.slug));

  const rows = await db
    .select()
    .from(editorialPages)
    .where(eq(editorialPages.slug, input.slug))
    .limit(1);
  if (rows.length === 0) throw new Error("Lookbook story not found");
  return mapLookbookRow(rows[0]);
}

export async function updateInquiryInDb(input: {
  id: number;
  status?: InquiryStatus;
  internalNotes?: string | null;
}): Promise<CustomerInquiry> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  const patch: Partial<CustomerInquiryRow> = {};
  if (input.status !== undefined) patch.status = input.status;
  if (input.internalNotes !== undefined)
    patch.internalNotes = input.internalNotes ?? null;

  await db
    .update(customerInquiries)
    .set(patch)
    .where(eq(customerInquiries.id, input.id));

  const rows = await db
    .select()
    .from(customerInquiries)
    .where(eq(customerInquiries.id, input.id))
    .limit(1);
  if (rows.length === 0) throw new Error("Inquiry not found");
  return mapInquiryRow(rows[0]);
}

// ============================================================================
// Isolated Signed-Out Demo Admin Overlay
// Never elevates to adminProcedure and NEVER modifies production MySQL rows.
// ============================================================================

interface DemoAdminOverlay {
  createdAt: number;
  lastAccessAt: number;
  studioPatches: Record<
    string,
    Partial<Pick<StudioLocation, "pickupLeadTime" | "statusOverride" | "overrideNote" | "weeklyHours">>
  >;
  merchandisingPatch: Partial<MerchandisingConfig>;
  lookbookPatches: Record<string, Partial<Pick<LookbookEditorial, "published" | "sortOrder">>>;
  inquiryPatches: Record<
    number,
    Partial<Pick<CustomerInquiry, "status" | "internalNotes">> & { updatedAt: string }
  >;
}

const MAX_DEMO_SESSIONS = 200;
const DEMO_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours
const demoOverlays = new Map<string, DemoAdminOverlay>();

/**
 * Isolated sample-only datasets for signed-out Demo Admin.
 * Never reads live `customer_inquiries` or unpublished `editorial_pages` rows from MySQL.
 */
const SAMPLE_BASE_ISO = "2026-12-18T09:00:00.000Z";

function buildSampleDemoLookbooks(): LookbookEditorial[] {
  return SEED_EDITORIALS.filter(e => e.kind === "lookbook").map((e, idx) =>
    mapLookbookRow({
      ...(e as EditorialPageRow),
      id: 1000 + idx + 1,
      subtitle: e.subtitle ?? null,
      season: e.season ?? null,
      excerpt: e.excerpt ?? null,
      heroImageUrl: e.heroImageUrl ?? null,
      featuredProductHandlesJson: e.featuredProductHandlesJson ?? null,
      configJson: null,
      published: e.published ?? true,
      sortOrder: e.sortOrder ?? idx,
      publishedAt: new Date(SAMPLE_BASE_ISO),
      createdAt: new Date(SAMPLE_BASE_ISO),
      updatedAt: new Date(SAMPLE_BASE_ISO),
    })
  );
}

function buildSampleDemoInquiries(): CustomerInquiry[] {
  return SEED_INQUIRIES.map((i, idx) =>
    mapInquiryRow({
      ...(i as CustomerInquiryRow),
      id: 1000 + idx + 1,
      studioSlug: i.studioSlug ?? null,
      productHandle: i.productHandle ?? null,
      preferredDate: i.preferredDate ?? null,
      status: i.status ?? "new",
      internalNotes: i.internalNotes ?? null,
      createdAt: new Date(SAMPLE_BASE_ISO),
      updatedAt: new Date(SAMPLE_BASE_ISO),
    })
  );
}

function pruneDemoOverlays(): void {
  const now = Date.now();
  for (const [sid, entry] of demoOverlays.entries()) {
    if (now - entry.lastAccessAt > DEMO_TTL_MS) {
      demoOverlays.delete(sid);
    }
  }
  while (demoOverlays.size > MAX_DEMO_SESSIONS) {
    const oldestKey = demoOverlays.keys().next().value;
    if (!oldestKey) break;
    demoOverlays.delete(oldestKey);
  }
}

export function getDemoSessionId(req: Request): string | null {
  const sid = getCookieValue(req, DEMO_ADMIN_COOKIE_NAME);
  if (sid && /^[a-f0-9]{24,48}$/.test(sid)) {
    return sid;
  }
  return null;
}

export function startDemoAdminSession(req: Request, res: Response): string {
  pruneDemoOverlays();
  const existing = getDemoSessionId(req);
  const sid = existing ?? crypto.randomBytes(16).toString("hex");
  if (!demoOverlays.has(sid)) {
    demoOverlays.set(sid, {
      createdAt: Date.now(),
      lastAccessAt: Date.now(),
      studioPatches: {},
      merchandisingPatch: {},
      lookbookPatches: {},
      inquiryPatches: {},
    });
  } else {
    demoOverlays.get(sid)!.lastAccessAt = Date.now();
  }
  appendCrossSiteCookie(res, req, DEMO_ADMIN_COOKIE_NAME, sid, {
    httpOnly: true,
    maxAgeSeconds: 60 * 60 * 4,
  });
  return sid;
}

export function stopDemoAdminSession(req: Request, res: Response): void {
  const sid = getDemoSessionId(req);
  if (sid) {
    demoOverlays.delete(sid);
  }
  appendCrossSiteCookie(res, req, DEMO_ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    maxAgeSeconds: 0,
  });
}

export function resetDemoAdminSession(req: Request, res: Response): void {
  const sid = startDemoAdminSession(req, res);
  demoOverlays.set(sid, {
    createdAt: Date.now(),
    lastAccessAt: Date.now(),
    studioPatches: {},
    merchandisingPatch: {},
    lookbookPatches: {},
    inquiryPatches: {},
  });
}

function getActiveOverlay(req: Request): DemoAdminOverlay | null {
  const sid = getDemoSessionId(req);
  if (!sid) return null;
  const entry = demoOverlays.get(sid);
  if (!entry) return null;
  entry.lastAccessAt = Date.now();
  return entry;
}

export async function getEffectiveStudios(req?: Request): Promise<StudioLocation[]> {
  const base = await listStudiosFromDb();
  const overlay = req ? getActiveOverlay(req) : null;
  if (!overlay) return base;
  return base.map(s => {
    const patch = overlay.studioPatches[s.slug];
    return patch ? { ...s, ...patch } : s;
  });
}

export async function getEffectiveMerchandising(
  req?: Request
): Promise<MerchandisingConfig> {
  const base = await getMerchandisingFromDb();
  const overlay = req ? getActiveOverlay(req) : null;
  if (!overlay) return base;
  return { ...base, ...overlay.merchandisingPatch };
}

/**
 * Public storefront lookbooks — strictly reads published DB rows only so a Demo Admin
 * overlay can never reveal or publish an unpublished editorial draft from MySQL.
 */
export async function getEffectiveLookbooks(
  req?: Request
): Promise<LookbookEditorial[]> {
  const base = await listLookbooksFromDb(false);
  const overlay = req ? getActiveOverlay(req) : null;
  const merged = overlay
    ? base
        .map(l => {
          const patch = overlay.lookbookPatches[l.slug];
          return patch ? { ...l, ...patch } : l;
        })
        .sort((a, b) => a.sortOrder - b.sortOrder)
    : base;
  return merged.filter(l => l.published);
}

/**
 * Sample-only lookbooks for signed-out Demo Admin.
 * Operates exclusively on static SEED_EDITORIALS fixtures; never queries MySQL drafts.
 */
export function getDemoLookbooks(req: Request): LookbookEditorial[] {
  const base = buildSampleDemoLookbooks();
  const overlay = getActiveOverlay(req);
  if (!overlay) return base;
  return base
    .map(l => {
      const patch = overlay.lookbookPatches[l.slug];
      return patch ? { ...l, ...patch } : l;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Sample-only inquiries for signed-out Demo Admin.
 * Operates exclusively on static SEED_INQUIRIES fixtures; never queries live customer_inquiries.
 */
export function getDemoInquiries(
  req: Request
): CustomerInquiry[] {
  const base = buildSampleDemoInquiries();
  const overlay = getActiveOverlay(req);
  if (!overlay) return base;
  return base.map(inq => {
    const patch = overlay.inquiryPatches[inq.id];
    return patch ? { ...inq, ...patch } : inq;
  });
}

export async function patchDemoStudio(
  req: Request,
  res: Response,
  input: {
    slug: string;
    pickupLeadTime?: string;
    statusOverride?: StudioStatusOverride;
    overrideNote?: string | null;
    weeklyHours?: WeeklyHoursMap;
  }
): Promise<StudioLocation> {
  const existingStudios = await listStudiosFromDb();
  if (!existingStudios.some(s => s.slug === input.slug)) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Studio not found" });
  }
  const sid = startDemoAdminSession(req, res);
  const overlay = demoOverlays.get(sid)!;
  overlay.studioPatches[input.slug] = {
    ...(overlay.studioPatches[input.slug] ?? {}),
    ...(input.pickupLeadTime !== undefined
      ? { pickupLeadTime: input.pickupLeadTime }
      : {}),
    ...(input.statusOverride !== undefined
      ? { statusOverride: input.statusOverride }
      : {}),
    ...(input.overrideNote !== undefined
      ? { overrideNote: input.overrideNote || null }
      : {}),
    ...(input.weeklyHours !== undefined ? { weeklyHours: input.weeklyHours } : {}),
  };
  const all = await getEffectiveStudios(req);
  const found = all.find(s => s.slug === input.slug);
  if (!found) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Studio not found" });
  }
  return found;
}

export async function patchDemoMerchandising(
  req: Request,
  res: Response,
  patch: Partial<MerchandisingConfig>
): Promise<MerchandisingConfig> {
  const sid = startDemoAdminSession(req, res);
  const overlay = demoOverlays.get(sid)!;
  overlay.merchandisingPatch = { ...overlay.merchandisingPatch, ...patch };
  return getEffectiveMerchandising(req);
}

export async function patchDemoLookbook(
  req: Request,
  res: Response,
  input: { slug: string; published?: boolean; sortOrder?: number }
): Promise<LookbookEditorial> {
  const sampleLookbooks = buildSampleDemoLookbooks();
  if (!sampleLookbooks.some(l => l.slug === input.slug)) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Lookbook story not found",
    });
  }
  const sid = startDemoAdminSession(req, res);
  const overlay = demoOverlays.get(sid)!;
  overlay.lookbookPatches[input.slug] = {
    ...(overlay.lookbookPatches[input.slug] ?? {}),
    ...(input.published !== undefined ? { published: input.published } : {}),
    ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
  };
  const all = getDemoLookbooks(req);
  const found = all.find(l => l.slug === input.slug);
  if (!found) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Lookbook story not found",
    });
  }
  return found;
}

export async function patchDemoInquiry(
  req: Request,
  res: Response,
  input: { id: number; status?: InquiryStatus; internalNotes?: string | null }
): Promise<CustomerInquiry> {
  const sampleInquiries = buildSampleDemoInquiries();
  if (!sampleInquiries.some(i => i.id === input.id)) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Inquiry not found" });
  }
  const sid = startDemoAdminSession(req, res);
  const overlay = demoOverlays.get(sid)!;
  overlay.inquiryPatches[input.id] = {
    ...(overlay.inquiryPatches[input.id] ?? {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.internalNotes !== undefined
      ? { internalNotes: input.internalNotes ?? null }
      : {}),
    updatedAt: new Date().toISOString(),
  };
  const all = getDemoInquiries(req);
  const found = all.find(i => i.id === input.id);
  if (!found) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Inquiry not found" });
  }
  return found;
}

export function isDemoAdminActive(req: Request): boolean {
  return getActiveOverlay(req) !== null;
}

export function getDemoChangeCount(req: Request): number {
  const overlay = getActiveOverlay(req);
  if (!overlay) return 0;
  return (
    Object.keys(overlay.studioPatches).length +
    Object.keys(overlay.merchandisingPatch).length +
    Object.keys(overlay.lookbookPatches).length +
    Object.keys(overlay.inquiryPatches).length
  );
}
