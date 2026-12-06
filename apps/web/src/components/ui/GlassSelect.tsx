"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface GlassSelectOption<T extends string = string> {
  value: T;
  label: string;
  hint?: string;
  icon?: ReactNode;
}

interface GlassSelectProps<T extends string = string> {
  value: T;
  options: GlassSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  prefixLabel?: string;
  align?: "left" | "right";
  className?: string;
}

/**
 * Custom Frosted-Glass Popover Select (replaces harsh OS native <select> popups):
 * - Keyboard accessible (ArrowUp/ArrowDown/Enter/Escape).
 * - Click-outside dismissal & crisp check indicator.
 * - Matches Hype2Hand's warm pearlescent glass aesthetic across Desktop & Mobile.
 */
export function GlassSelect<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  prefixLabel,
  align = "right",
  className = "",
}: GlassSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const current = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = options.findIndex((o) => o.value === value);
        const nextIdx =
          e.key === "ArrowDown"
            ? (idx + 1) % options.length
            : (idx - 1 + options.length) % options.length;
        if (options[nextIdx]) onChange(options[nextIdx].value);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, options, value, onChange]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((prev) => !prev)}
        className={`h2h-btn inline-flex min-h-10 items-center justify-between gap-2.5 rounded-xl border px-3.5 text-sm font-medium transition-all ${
          open
            ? "border-rust/55 bg-surface text-ink shadow-sm ring-2 ring-rust/15"
            : "border-ink/12 bg-paper/85 text-ink hover:border-ink/25 hover:bg-surface"
        }`}
      >
        <span className="inline-flex items-center gap-2 truncate">
          {prefixLabel && <span className="text-xs font-normal text-muted">{prefixLabel}</span>}
          {current?.icon && <span className="shrink-0 text-rust">{current.icon}</span>}
          <span className="truncate font-semibold text-ink">{current?.label}</span>
        </span>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`shrink-0 text-muted transition-transform duration-200 ${
            open ? "rotate-180 text-rust" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute top-[calc(100%+8px)] z-50 min-w-[220px] overflow-hidden rounded-2xl border border-paper/85 bg-surface/96 p-1.5 shadow-[0_22px_50px_-14px_rgba(32,36,52,0.3)] ring-1 ring-ink/8 backdrop-blur-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? "bg-ink text-paper font-semibold shadow-xs"
                      : "text-ink hover:bg-rust/8 hover:text-rust"
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center gap-2.5">
                    {opt.icon && (
                      <span className={active ? "text-amber-300" : "text-rust/80"}>
                        {opt.icon}
                      </span>
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5">
                    {opt.hint && (
                      <span
                        className={`font-mono text-[11px] ${
                          active ? "text-paper/75" : "text-muted"
                        }`}
                      >
                        {opt.hint}
                      </span>
                    )}
                    {active && <Check size={14} aria-hidden="true" className="text-amber-300" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
