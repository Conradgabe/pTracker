"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type Props = {
  id: number;
  code: string;
  title: string;
  done: boolean;
  color: string;
};

export default function SegmentRow({ id, code, title, done, color }: Props) {
  const [local, setLocal] = useState(done);
  const [pending, start] = useTransition();
  const router = useRouter();

  function toggle() {
    const next = !local;
    setLocal(next);
    start(async () => {
      const res = await fetch(`/api/segments/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ done: next }),
      });
      if (!res.ok) {
        setLocal(!next);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <li className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2.5">
      <button
        onClick={toggle}
        disabled={pending}
        aria-pressed={local}
        className="size-5 rounded-md border flex items-center justify-center text-white text-xs transition"
        style={{
          backgroundColor: local ? color : "transparent",
          borderColor: local ? color : undefined,
        }}
      >
        {local ? "✓" : ""}
      </button>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] uppercase tracking-wide text-zinc-500">{code}</div>
        <div className="text-sm truncate">{title}</div>
      </div>
    </li>
  );
}
