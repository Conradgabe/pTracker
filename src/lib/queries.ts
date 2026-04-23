import { db } from "./db";
import { resources, segments, sessions } from "./db/schema";
import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { last7DaysISO } from "./dates";

export type ResourceWithProgress = {
  id: number;
  slug: string;
  name: string;
  kind: string;
  color: string;
  totalSegments: number;
  completedSegments: number;
  nextSegment: { code: string; title: string } | null;
  lastSessionAt: Date | null;
};

export async function getResourcesWithProgress(): Promise<ResourceWithProgress[]> {
  const allResources = await db.select().from(resources).orderBy(asc(resources.id));

  const results: ResourceWithProgress[] = [];
  for (const r of allResources) {
    const segs = await db
      .select()
      .from(segments)
      .where(eq(segments.resourceId, r.id))
      .orderBy(asc(segments.idx));

    const completed = segs.filter((s) => s.completedAt !== null).length;
    const next = segs.find((s) => s.completedAt === null) ?? null;

    const last = await db
      .select({ loggedAt: sessions.loggedAt })
      .from(sessions)
      .where(eq(sessions.resourceId, r.id))
      .orderBy(desc(sessions.loggedAt))
      .limit(1);

    results.push({
      id: r.id,
      slug: r.slug,
      name: r.name,
      kind: r.kind,
      color: r.color,
      totalSegments: r.totalSegments,
      completedSegments: completed,
      nextSegment: next ? { code: next.code, title: next.title } : null,
      lastSessionAt: last[0]?.loggedAt ?? null,
    });
  }
  return results;
}

export type WeeklyCell = { date: string; count: number; totalMinutes: number };

export async function getWeeklyMatrix(): Promise<
  { slug: string; name: string; color: string; cells: WeeklyCell[] }[]
> {
  const days = last7DaysISO();
  const allResources = await db.select().from(resources).orderBy(asc(resources.id));

  const rows = await db
    .select({
      resourceId: sessions.resourceId,
      forDate: sessions.forDate,
      count: sql<number>`count(*)::int`,
      totalMin: sql<number>`coalesce(sum(${sessions.durationMin}), 0)::int`,
    })
    .from(sessions)
    .where(gte(sessions.forDate, days[0]))
    .groupBy(sessions.resourceId, sessions.forDate);

  const keyed = new Map<string, { count: number; totalMin: number }>();
  for (const row of rows) {
    keyed.set(`${row.resourceId}:${row.forDate}`, {
      count: row.count,
      totalMin: row.totalMin,
    });
  }

  return allResources.map((r) => ({
    slug: r.slug,
    name: r.name,
    color: r.color,
    cells: days.map((d) => {
      const v = keyed.get(`${r.id}:${d}`);
      return {
        date: d,
        count: v?.count ?? 0,
        totalMinutes: v?.totalMin ?? 0,
      };
    }),
  }));
}

export async function getSegmentsForResource(slug: string) {
  const r = await db.query.resources.findFirst({ where: eq(resources.slug, slug) });
  if (!r) return [];
  return db
    .select()
    .from(segments)
    .where(eq(segments.resourceId, r.id))
    .orderBy(asc(segments.idx));
}

export async function getRecentSessions(limit = 30) {
  return db
    .select({
      id: sessions.id,
      loggedAt: sessions.loggedAt,
      forDate: sessions.forDate,
      summary: sessions.summary,
      confusion: sessions.confusion,
      durationMin: sessions.durationMin,
      resourceSlug: resources.slug,
      resourceName: resources.name,
      resourceColor: resources.color,
      segmentCode: segments.code,
      segmentTitle: segments.title,
    })
    .from(sessions)
    .innerJoin(resources, eq(sessions.resourceId, resources.id))
    .leftJoin(segments, eq(sessions.segmentId, segments.id))
    .orderBy(desc(sessions.loggedAt))
    .limit(limit);
}

export async function getAllResources() {
  return db.select().from(resources).orderBy(asc(resources.id));
}

export async function getSegmentsByResourceMap() {
  const allResources = await db.select().from(resources).orderBy(asc(resources.id));
  const result: Record<string, { code: string; title: string; completed: boolean }[]> = {};
  for (const r of allResources) {
    const segs = await db
      .select()
      .from(segments)
      .where(eq(segments.resourceId, r.id))
      .orderBy(asc(segments.idx));
    result[r.slug] = segs.map((s) => ({
      code: s.code,
      title: s.title,
      completed: s.completedAt !== null,
    }));
  }
  return result;
}

export { and };
