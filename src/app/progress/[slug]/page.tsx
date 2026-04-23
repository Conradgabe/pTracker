import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { resources, segments } from "@/lib/db/schema";
import { asc, eq } from "drizzle-orm";
import SegmentRow from "./SegmentRow";

export const dynamic = "force-dynamic";

export default async function ProgressPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resource = await db.query.resources.findFirst({
    where: eq(resources.slug, slug),
  });
  if (!resource) notFound();

  const segs = await db
    .select()
    .from(segments)
    .where(eq(segments.resourceId, resource.id))
    .orderBy(asc(segments.idx));

  const done = segs.filter((s) => s.completedAt !== null).length;

  return (
    <main className="mx-auto max-w-xl px-4 pb-24 pt-6 space-y-4">
      <header className="flex items-center justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold truncate">{resource.name}</h1>
          <p className="text-xs text-zinc-500">
            {done}/{segs.length} complete
          </p>
        </div>
        <Link href="/" className="text-sm underline underline-offset-4">
          Home
        </Link>
      </header>

      <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
        <div
          className="h-full"
          style={{
            width: `${segs.length ? (done / segs.length) * 100 : 0}%`,
            backgroundColor: resource.color,
          }}
        />
      </div>

      <ul className="space-y-1.5">
        {segs.map((s) => (
          <SegmentRow
            key={s.id}
            id={s.id}
            code={s.code}
            title={s.title}
            done={s.completedAt !== null}
            color={resource.color}
          />
        ))}
      </ul>
    </main>
  );
}
