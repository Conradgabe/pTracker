import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  color: text("color").notNull(),
  totalSegments: integer("total_segments").notNull().default(0),
});

export const segments = pgTable(
  "segments",
  {
    id: serial("id").primaryKey(),
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    idx: integer("idx").notNull(),
    code: text("code").notNull(),
    title: text("title").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => ({
    byResource: index("segments_resource_idx").on(t.resourceId, t.idx),
  })
);

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    loggedAt: timestamp("logged_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    forDate: date("for_date").notNull(),
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    segmentId: integer("segment_id").references(() => segments.id, {
      onDelete: "set null",
    }),
    durationMin: integer("duration_min"),
    summary: text("summary").notNull(),
    confusion: text("confusion"),
  },
  (t) => ({
    byDate: index("sessions_for_date_idx").on(t.forDate),
    byResource: index("sessions_resource_idx").on(t.resourceId),
  })
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: serial("id").primaryKey(),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    uniqEndpoint: uniqueIndex("push_subs_endpoint_uniq").on(t.endpoint),
  })
);

export type Resource = typeof resources.$inferSelect;
export type Segment = typeof segments.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;
