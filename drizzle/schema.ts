import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * 1. Core user table backing Manus OAuth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * 2. Flagship pickup studios (Zurich & Copenhagen) with IANA timezones and weekly hours.
 */
export const studioLocations = mysqlTable("studio_locations", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 64 }).notNull().unique(),
  code: varchar("code", { length: 16 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  city: varchar("city", { length: 80 }).notNull(),
  country: varchar("country", { length: 80 }).notNull(),
  addressLine: varchar("addressLine", { length: 255 }).notNull(),
  postalCode: varchar("postalCode", { length: 32 }).notNull(),
  timezone: varchar("timezone", { length: 64 }).notNull(),
  phone: varchar("phone", { length: 64 }).notNull(),
  email: varchar("email", { length: 160 }).notNull(),
  pickupLeadTime: varchar("pickupLeadTime", { length: 80 }).notNull(),
  servicesJson: text("servicesJson").notNull(),
  weeklyHoursJson: text("weeklyHoursJson").notNull(),
  statusOverride: mysqlEnum("statusOverride", [
    "auto",
    "force_open",
    "force_closed",
  ])
    .default("auto")
    .notNull(),
  overrideNote: varchar("overrideNote", { length: 255 }),
  imageUrl: varchar("imageUrl", { length: 512 }).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StudioLocationRow = typeof studioLocations.$inferSelect;
export type InsertStudioLocationRow = typeof studioLocations.$inferInsert;

/**
 * 3. Editorial lookbook stories and lightweight merchandising configuration.
 */
export const editorialPages = mysqlTable("editorial_pages", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 96 }).notNull().unique(),
  kind: mysqlEnum("kind", ["lookbook", "merchandising_config"]).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  subtitle: varchar("subtitle", { length: 300 }),
  season: varchar("season", { length: 64 }),
  excerpt: text("excerpt"),
  bodyMarkdown: text("bodyMarkdown").notNull(),
  heroImageUrl: varchar("heroImageUrl", { length: 512 }),
  featuredProductHandlesJson: text("featuredProductHandlesJson"),
  configJson: text("configJson"),
  published: boolean("published").default(true).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  publishedAt: timestamp("publishedAt").defaultNow(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EditorialPageRow = typeof editorialPages.$inferSelect;
export type InsertEditorialPageRow = typeof editorialPages.$inferInsert;

/**
 * 4. Customer sizing, press, pickup support, and private appointment inquiries.
 */
export const customerInquiries = mysqlTable("customer_inquiries", {
  id: int("id").autoincrement().primaryKey(),
  referenceCode: varchar("referenceCode", { length: 32 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 200 }).notNull(),
  topic: mysqlEnum("topic", [
    "sizing",
    "private_appointment",
    "press",
    "pickup_support",
    "general",
  ]).notNull(),
  studioSlug: varchar("studioSlug", { length: 64 }),
  productHandle: varchar("productHandle", { length: 120 }),
  preferredDate: varchar("preferredDate", { length: 32 }),
  message: text("message").notNull(),
  status: mysqlEnum("status", ["new", "scheduled", "resolved"])
    .default("new")
    .notNull(),
  internalNotes: text("internalNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CustomerInquiryRow = typeof customerInquiries.$inferSelect;
export type InsertCustomerInquiryRow = typeof customerInquiries.$inferInsert;

/**
 * Durable MySQL rate-limit buckets for public mutation protection.
 */
export const rateLimitBuckets = mysqlTable("rate_limit_buckets", {
  bucketKey: varchar("bucketKey", { length: 191 }).primaryKey(),
  count: int("count").default(0).notNull(),
  resetAt: timestamp("resetAt").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RateLimitBucketRow = typeof rateLimitBuckets.$inferSelect;
