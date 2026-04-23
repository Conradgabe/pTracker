import { Suspense } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { db } from "@/lib/db";
import { resources, segments, sessions } from "@/lib/db/schema";
import { and, desc, eq, like, or } from "drizzle-orm";
import NotesFilterBar from "./NotesFilterBar";

export const dynamic = "force-dynamic";

type SP = { q?: string; resource?: string };

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const resourceSlug = sp.resource || "";

  const allResources = await db.select().from(resources);
  const conds = [];
  if (resourceSlug) {
    const r = allResources.find((x) => x.slug === resourceSlug);
    if (r) conds.push(eq(sessions.resourceId, r.id));
  }
  if (q) {
    conds.push(or(like(sessions.summary, `%${q}%`), like(sessions.confusion, `%${q}%`))!);
  }

  const rows = await db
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
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(sessions.loggedAt))
    .limit(200);

  return (
    <main className="mx-auto max-w-xl px-4 pb-24 pt-6 space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Notes</h1>
          <p className="text-xs text-zinc-500">{rows.length} entr{rows.length === 1 ? "y" : "ies"}</p>
        </div>
        <Link href="/" className="text-sm underline underline-offset-4">
          Home
        </Link>
      </header>

      <Suspense>
        <NotesFilterBar resources={allResources.map((r) => ({ slug: r.slug, name: r.name }))} />
      </Suspense>


      <ul className="space-y-2">
        {rows.map((row) => (
          <li
            key={row.id}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4"
          >
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="inline-block size-2 rounded-full"
                style={{ backgroundColor: row.resourceColor }}
              />
              <span className="text-[11px] uppercase tracking-wide text-zinc-500">
                {shortName(row.resourceName)}
                {row.segmentCode ? ` · ${row.segmentCode}` : ""}
              </span>
              <span className="ml-auto text-[11px] text-zinc-500">
                {format(new Date(row.loggedAt), "MMM d, HH:mm")}
                {row.durationMin ? ` · ${row.durationMin}m` : ""}
              </span>
            </div>
            <p className="text-sm">{row.summary}</p>
            {row.confusion && (
              <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
                ⚠︎ {row.confusion}
              </p>
            )}
          </li>
        ))}
        {rows.length === 0 && (
          <li className="text-sm text-zinc-500">No sessions logged yet.</li>
        )}
      </ul>
    </main>
  );
}

function shortName(n: string) {
  return n.split("—")[0].trim();
}
