"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export type CursorZone = "auction" | "blindbox" | "normal";

function resolveCursorZone(pathname: string | null): CursorZone {
  if (!pathname) return "normal";
  if (pathname === "/auctions" || pathname.startsWith("/auctions/")) {
    return "auction";
  }
  if (pathname === "/blindbox" || pathname.startsWith("/blindbox/")) {
    return "blindbox";
  }
  return "normal";
}

export function DynamicCursorController(): null {
  const pathname = usePathname();
  const zone = resolveCursorZone(pathname);

  useEffect(() => {
    document.documentElement.dataset.cursorZone = zone;
  }, [zone]);

  useEffect(() => {
    return () => {
      delete document.documentElement.dataset.cursorZone;
    };
  }, []);

  return null;
}
