"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Package } from "lucide-react";
import { useLocale } from "@/lib/i18n";

export function BrandMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const cls = size === "lg" ? "size-14" : size === "sm" ? "size-8" : "size-10";
  return (
    <svg viewBox="0 0 60 60" className={cls} aria-hidden="true">
      <rect x="2" y="3" width="54" height="54" rx="14" fill="#2D3142" stroke="#FAF9F6" strokeWidth="1" />
      <path d="M14 19v23M44 19v23" stroke="#FAF9F6" strokeWidth="5" strokeLinecap="round" />
      <path
        d="M22 23c1-9 17-8 15 1-1 5-13 10-14 15h15m-4-4 5 4-5 4"
        fill="none"
        stroke="#BF4520"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="49" cy="11" r="9" fill="#BF4520" stroke="#FAF9F6" strokeWidth="2" />
      <path d="m45 11 3 3 5-6" fill="none" stroke="#FAF9F6" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function BrandLockup({ inverted = false }: { inverted?: boolean }) {
  const { t } = useLocale();
  return (
    <span className="inline-flex items-center gap-2.5 text-left">
      <BrandMark size="md" />
      <span>
        <span
          className={`block font-display text-xl font-semibold tracking-tight ${
            inverted ? "text-paper" : "text-ink"
          }`}
        >
          Hype<span className={inverted ? "text-live" : "text-rust"}>2</span>Hand
        </span>
        <span
          className={`hidden text-[13px] leading-tight sm:block ${
            inverted ? "text-paper/75" : "text-muted"
          }`}
        >
          {t("Đồ cũ kiểm định & đấu giá", "Verified Thrift & Auctions")}
        </span>
      </span>
    </span>
  );
}

export function SmartPhoto({
  src,
  alt,
  ratio = "aspect-[4/3]",
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  priority = false,
  zoomOnHover = false,
}: {
  src: string;
  alt: string;
  ratio?: string;
  sizes?: string;
  priority?: boolean;
  zoomOnHover?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState("");
  const isFailed = !src || failedSrc === src;

  return (
    <div className={`relative overflow-hidden bg-sand ${ratio}`}>
      {isFailed ? (
        <div className="grid h-full w-full place-content-center gap-2 p-4 text-center text-sm text-muted">
          <Package className="mx-auto size-6 text-muted" aria-hidden="true" />
          <span className="line-clamp-2">{alt}</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          onError={() => setFailedSrc(src)}
          className={`object-cover ${
            zoomOnHover
              ? "transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
              : ""
          }`}
        />
      )}
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: Array<{ label: string; href?: string }>;
}) {
  return (
    <nav aria-label="Đường dẫn trang" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRight size={14} aria-hidden="true" className="text-ink/35" />}
              {item.href && !isLast ? (
                <Link href={item.href} className="hover:text-rust hover:underline underline-offset-4">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={isLast ? "page" : undefined} className={isLast ? "font-medium text-ink" : ""}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
