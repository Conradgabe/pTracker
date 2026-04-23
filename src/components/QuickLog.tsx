"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Select from "./Select";

type Segment = { code: string; title: string; completed: boolean };

type Props = {
  resources: {
    slug: string;
    name: string;
    color: string;
    kind: string;
    nextSegmentCode: string | null;
  }[];
  segmentsBySlug: Record<string, Segment[]>;
};

export default function QuickLog({ resources, segmentsBySlug }: Props) {
  const router = useRouter();
  const [resourceSlug, setResourceSlug] = useState(resources[0]?.slug ?? "");
  const segments = useMemo(() => segmentsBySlug[resourceSlug] ?? [], [resourceSlug, segmentsBySlug]);
  const defaultSegmentCode = useMemo(() => {
    const r = resources.find((x) => x.slug === resourceSlug);
    return r?.nextSegmentCode ?? segments[0]?.code ?? "";
  }, [resources, resourceSlug, segments]);

  const [segmentCode, setSegmentCode] = useState(defaultSegmentCode);
  const [duration, setDuration] = useState<string>("");
  const [summary, setSummary] = useState("");
  const [confusion, setConfusion] = useState("");
  const [markDone, setMarkDone] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onPickResource(slug: string) {
    setResourceSlug(slug);
    const r = resources.find((x) => x.slug === slug);
    const segs = segmentsBySlug[slug] ?? [];
    setSegmentCode(r?.nextSegmentCode ?? segs[0]?.code ?? "");
    setMarkDone(false);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!summary.trim()) return;
    setPending(true);
    setError(null);
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        resourceSlug,
        segmentCode: segmentCode || null,
        durationMin: duration ? Number(duration) : null,
        summary: summary.trim(),
        confusion: confusion.trim() || null,
        markSegmentDone: markDone,
      }),
    });
    setPending(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error || "Something went wrong");
      return;
    }
    setSummary("");
    setConfusion("");
    setDuration("");
    setMarkDone(false);
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3"
    >
      <div className="grid grid-cols-3 gap-2">
        {resources.map((r) => {
          const active = r.slug === resourceSlug;
          return (
            <button
              type="button"
              key={r.slug}
              onClick={() => onPickResource(r.slug)}
              className={
                "rounded-xl px-3 py-3 text-sm font-medium text-left border transition " +
                (active
                  ? "border-transparent text-white"
                  : "border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100")
              }
              style={active ? { backgroundColor: r.color } : {}}
            >
              <span className="block leading-tight">{shortName(r.name)}</span>
              <span className="block text-[11px] opacity-70">{r.kind}</span>
            </button>
          );
        })}
      </div>

      <label className="block">
        <span className="text-xs text-zinc-500">Segment</span>
        <div className="mt-1">
          <Select
            ariaLabel="Segment"
            value={segmentCode}
            onChange={setSegmentCode}
            options={segments.map((s) => ({
              value: s.code,
              label: s.code,
              hint: s.title,
              trailing: s.completed ? "✓" : undefined,
            }))}
          />
        </div>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-xs text-zinc-500">Duration (min)</span>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="mt-1 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-base"
            placeholder="45"
          />
        </label>
        <label className="flex items-end gap-2 pb-1">
          <input
            type="checkbox"
            checked={markDone}
            onChange={(e) => setMarkDone(e.target.checked)}
            disabled={!segmentCode}
            className="size-5"
          />
          <span className="text-sm">Mark segment done</span>
        </label>
      </div>

      <label className="block">
        <span className="text-xs text-zinc-500">What I covered</span>
        <input
          type="text"
          required
          maxLength={500}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className="mt-1 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-base"
          placeholder="One line"
        />
      </label>

      <label className="block">
        <span className="text-xs text-zinc-500">What confused me (optional)</span>
        <textarea
          maxLength={1000}
          value={confusion}
          onChange={(e) => setConfusion(e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-base"
        />
      </label>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <button
        type="submit"
        disabled={pending || !summary.trim()}
        className="w-full rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-4 py-2.5 text-base font-semibold disabled:opacity-50"
      >
        {pending ? "Logging..." : "Log session"}
      </button>
    </form>
  );
}

function shortName(n: string) {
  return n.split("—")[0].trim();
}
