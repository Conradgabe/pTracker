import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sessions, segments, resources } from "@/lib/db/schema";
import { and, desc, eq, gte, like, or, sql } from "drizzle-orm";
import { z } from "zod";
import { todayISO } from "@/lib/dates";

const PostBody = z.object({
  resourceSlug: z.string(),
  segmentCode: z.string().optional().nullable(),
  durationMin: z.number().int().positive().optional().nullable(),
  summary: z.string().min(1).max(500),
  confusion: z.string().max(1000).optional().nullable(),
  forDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  markSegmentDone: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const parsed = PostBody.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "bad request", issues: parsed.error.issues }, { status: 400 });
  }
  const b = parsed.data;

  const resource = await db.query.resources.findFirst({
    where: eq(resources.slug, b.resourceSlug),
  });
  if (!resource) {
    return NextResponse.json({ error: "unknown resource" }, { status: 400 });
  }

  let segmentId: number | null = null;
  if (b.segmentCode) {
    const seg = await db.query.segments.findFirst({
      where: and(eq(segments.resourceId, resource.id), eq(segments.code, b.segmentCode)),
    });
    if (!seg) {
      return NextResponse.json({ error: "unknown segment" }, { status: 400 });
    }
    segmentId = seg.id;
    if (b.markSegmentDone && !seg.completedAt) {
      await db
        .update(segments)
        .set({ completedAt: new Date() })
        .where(eq(segments.id, seg.id));
    }
  }

  const [row] = await db
    .insert(sessions)
    .values({
      resourceId: resource.id,
      segmentId,
      durationMin: b.durationMin ?? null,
      summary: b.summary,
      confusion: b.confusion ?? null,
      forDate: b.forDate ?? todayISO(),
    })
    .returning();

  return NextResponse.json({ session: row });
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const resourceSlug = url.searchParams.get("resource") || undefined;
  const q = url.searchParams.get("q") || undefined;
  const sinceDays = Number(url.searchParams.get("sinceDays") || "0");

  const conds = [];
  if (resourceSlug) {
    const r = await db.query.resources.findFirst({
      where: eq(resources.slug, resourceSlug),
    });
    if (r) conds.push(eq(sessions.resourceId, r.id));
    else return NextResponse.json({ sessions: [] });
  }
  if (q) {
    conds.push(
      or(like(sessions.summary, `%${q}%`), like(sessions.confusion, `%${q}%`))!
    );
  }
  if (sinceDays > 0) {
    conds.push(gte(sessions.loggedAt, sql`now() - ${sinceDays}::int * interval '1 day'`));
  }

  const rows = await db
    .select({
      id: sessions.id,
      loggedAt: sessions.loggedAt,
      forDate: sessions.forDate,
      durationMin: sessions.durationMin,
      summary: sessions.summary,
      confusion: sessions.confusion,
      resourceSlug: resources.slug,
      resourceName: resources.name,
      resourceColor: resources.color,
      segmentCode: segments.code,
      segmentTitle: segments.title,
    })
    .from(sessions)
    .innerJoin(resources, eq(sessions.resourceId, resources.id))
    .leftJoin(segments, eq(sessions.segmentId, segments.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(sessions.loggedAt))
    .limit(200);

  return NextResponse.json({ sessions: rows });
}
