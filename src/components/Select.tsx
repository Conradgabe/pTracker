"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export type SelectOption = {
  value: string;
  label: string;
  hint?: string;
  trailing?: string;
};

type Props = {
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  emptyLabel?: string;
  name?: string;
  disabled?: boolean;
  ariaLabel?: string;
};

export default function Select({
  value,
  onChange,
  options,
  placeholder,
  emptyLabel = "(none)",
  disabled,
  ariaLabel,
  name,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const selected =
    value === "" ? null : options.find((o) => o.value === value) ?? null;

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open && listRef.current && value) {
      const el = listRef.current.querySelector<HTMLElement>(
        `[data-value="${CSS.escape(value)}"]`
      );
      el?.scrollIntoView({ block: "center" });
    }
  }, [open, value]);

  return (
    <div className="relative" ref={rootRef}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        onClick={() => !disabled && setOpen((v) => !v)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className="w-full flex items-center justify-between gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-base text-left text-zinc-900 dark:text-zinc-100 disabled:opacity-50"
      >
        <span className="truncate">
          {selected ? (
            <>
              <span>{selected.label}</span>
              {selected.hint && (
                <span className="text-zinc-500"> · {selected.hint}</span>
              )}
            </>
          ) : (
            <span className="text-zinc-500">{placeholder ?? emptyLabel}</span>
          )}
        </span>
        <ChevronDown className="size-4 text-zinc-500 shrink-0" />
      </button>

      {open && (
        <div
          ref={listRef}
          role="listbox"
          className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg"
        >
          <button
            type="button"
            data-value=""
            role="option"
            aria-selected={value === ""}
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className={
              "w-full text-left px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 " +
              (value === "" ? "bg-zinc-100 dark:bg-zinc-800 font-medium" : "")
            }
          >
            {emptyLabel}
          </button>
          {options.map((o) => {
            const active = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                data-value={o.value}
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={
                  "w-full flex items-center justify-between gap-2 text-left px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 " +
                  (active
                    ? "bg-zinc-100 dark:bg-zinc-800 font-medium"
                    : "")
                }
              >
                <span className="truncate">
                  <span>{o.label}</span>
                  {o.hint && (
                    <span className="text-zinc-500"> · {o.hint}</span>
                  )}
                </span>
                {o.trailing && (
                  <span className="text-emerald-500 text-xs shrink-0">
                    {o.trailing}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
