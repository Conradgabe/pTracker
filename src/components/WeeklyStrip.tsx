import { shortDate } from "@/lib/dates";

type Cell = { date: string; count: number; totalMinutes: number };
type Row = { slug: string; name: string; color: string; cells: Cell[] };

export default function WeeklyStrip({ rows }: { rows: Row[] }) {
  const headerDates = rows[0]?.cells.map((c) => c.date) ?? [];
  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-medium text-zinc-500">Last 7 days</h2>
      </div>
      <div className="space-y-2">
        <div className="grid grid-cols-[auto_repeat(7,minmax(0,1fr))] gap-1.5 text-[10px] text-zinc-500">
          <div />
          {headerDates.map((d) => (
            <div key={d} className="text-center">
              {shortDate(d).split(" ")[1]}
            </div>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.slug} className="grid grid-cols-[auto_repeat(7,minmax(0,1fr))] gap-1.5 items-center">
            <div className="text-xs font-medium truncate pr-2 w-20">
              {shortName(row.name)}
            </div>
            {row.cells.map((c) => {
              const opacity = cellOpacity(c.count, c.totalMinutes);
              return (
                <div
                  key={c.date}
                  title={`${c.date} — ${c.count} session${c.count === 1 ? "" : "s"}${
                    c.totalMinutes ? `, ${c.totalMinutes} min` : ""
                  }`}
                  className="aspect-square rounded-md border border-zinc-200 dark:border-zinc-800"
                  style={{
                    backgroundColor: c.count > 0 ? row.color : undefined,
                    opacity: c.count > 0 ? opacity : 1,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function cellOpacity(count: number, minutes: number) {
  if (count === 0) return 1;
  const m = minutes || 15;
  if (m < 20) return 0.4;
  if (m < 45) return 0.7;
  return 1;
}

function shortName(n: string) {
  return n.split("—")[0].trim();
}
