import Link from "next/link";
import { ResourceWithProgress } from "@/lib/queries";
import { formatDistanceToNowStrict } from "date-fns";

export default function ProgressCards({ items }: { items: ResourceWithProgress[] }) {
  return (
    <div className="space-y-2">
      {items.map((r) => {
        const pct = r.totalSegments
          ? Math.round((r.completedSegments / r.totalSegments) * 100)
          : 0;
        return (
          <Link
            key={r.slug}
            href={`/progress/${r.slug}`}
            className="block rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 active:scale-[0.99] transition"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-medium truncate">{r.name}</h3>
                <p className="text-xs text-zinc-500 truncate mt-0.5">
                  {r.nextSegment
                    ? `Next: ${r.nextSegment.code} · ${r.nextSegment.title}`
                    : "All complete"}
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-semibold">
                  {r.completedSegments}/{r.totalSegments}
                </div>
                <div className="text-[11px] text-zinc-500">
                  {r.lastSessionAt
                    ? `${formatDistanceToNowStrict(new Date(r.lastSessionAt))} ago`
                    : "no sessions"}
                </div>
              </div>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, backgroundColor: r.color }}
              />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
