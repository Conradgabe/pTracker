"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import Select from "@/components/Select";

type ResourceOpt = { slug: string; name: string };

export default function NotesFilterBar({ resources }: { resources: ResourceOpt[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [resource, setResource] = useState(params.get("resource") || "");

  function apply(next: { q?: string; resource?: string }) {
    const sp = new URLSearchParams();
    const resolvedQ = next.q ?? q;
    const resolvedR = next.resource ?? resource;
    if (resolvedQ) sp.set("q", resolvedQ);
    if (resolvedR) sp.set("resource", resolvedR);
    router.push(sp.size ? `/notes?${sp}` : "/notes");
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply({});
      }}
      className="flex gap-2 items-center"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search summaries and confusions"
        className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 px-3 py-2 text-base"
      />
      <div className="w-36">
        <Select
          ariaLabel="Filter by track"
          value={resource}
          onChange={(v) => {
            setResource(v);
            apply({ resource: v });
          }}
          emptyLabel="All tracks"
          options={resources.map((r) => ({
            value: r.slug,
            label: shortName(r.name),
          }))}
        />
      </div>
      <button className="rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 px-3 py-2 text-sm font-semibold">
        Go
      </button>
    </form>
  );
}

function shortName(n: string) {
  return n.split("—")[0].trim();
}
