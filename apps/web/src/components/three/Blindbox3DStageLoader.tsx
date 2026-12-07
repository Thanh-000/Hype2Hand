"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { SmartPhoto } from "@/components/BrandMark";
import type { Blindbox3DProps } from "./Blindbox3DStage";

function BlindboxHeroFallback({
  fallbackImage = "/h2h-hero.png",
  fallbackAlt = "Hộp Blindbox Hype2Hand niêm phong",
  compact = false,
}: Pick<Blindbox3DProps, "fallbackImage" | "fallbackAlt" | "compact">) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-ink/12 bg-sand ${
        compact ? "aspect-[4/3]" : "aspect-[4/3] lg:aspect-[5/4]"
      }`}
    >
      <SmartPhoto
        src={fallbackImage}
        alt={fallbackAlt}
        ratio={compact ? "aspect-[4/3]" : "aspect-[4/3] lg:aspect-[5/4]"}
        sizes="(max-width: 1024px) 100vw, 50vw"
        priority={!compact}
      />
      <span className="pointer-events-none absolute right-3.5 bottom-3.5 rounded-lg bg-ink/85 px-3 py-1.5 font-mono text-[12px] text-paper">
        3D Studio
      </span>
    </div>
  );
}

let cachedStageComponent: ComponentType<Blindbox3DProps> | null = null;
let stageLoadPromise: Promise<ComponentType<Blindbox3DProps>> | null = null;

function loadStageModule(): Promise<ComponentType<Blindbox3DProps>> {
  if (cachedStageComponent) return Promise.resolve(cachedStageComponent);
  if (!stageLoadPromise) {
    stageLoadPromise = import("./Blindbox3DStage")
      .then((m) => {
        cachedStageComponent = m.Blindbox3DStage;
        return cachedStageComponent;
      })
      .catch((err) => {
        stageLoadPromise = null;
        throw err;
      });
  }
  return stageLoadPromise;
}

/**
 * Zero-CLS progressive Three.js loader:
 * - Paints the prioritized AVIF/WebP hero photo immediately (0 Three.js bytes before LCP/Load).
 * - Once intersecting the viewport after page load (or immediately on pointer/focus),
 *   fetches the Three.js Blindbox3DStage chunk in the background while keeping the exact
 *   hero photo visible until ready, then swaps seamlessly with 0 layout shift.
 */
export function Blindbox3DViewer(props: Blindbox3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(() => cachedStageComponent !== null);
  const [Stage, setStage] = useState<ComponentType<Blindbox3DProps> | null>(
    () => cachedStageComponent
  );

  useEffect(() => {
    if (Stage || shouldLoad) return;
    const el = hostRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: "120px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [Stage, shouldLoad]);

  useEffect(() => {
    if (!inView || shouldLoad || Stage) return;
    let cancelled = false;
    let timer = 0;
    let idleId = 0;

    const activate = () => {
      if (!cancelled) setShouldLoad(true);
    };

    const scheduleAfterPaint = () => {
      const ric = (
        window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === "function") {
        idleId = ric(activate, { timeout: 500 });
      } else {
        timer = window.setTimeout(activate, 180);
      }
    };

    const onWindowLoad = () => {
      timer = window.setTimeout(scheduleAfterPaint, 140);
    };

    if (document.readyState === "complete") {
      onWindowLoad();
    } else {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", onWindowLoad);
      if (timer) window.clearTimeout(timer);
      const cic = (
        window as Window & { cancelIdleCallback?: (id: number) => void }
      ).cancelIdleCallback;
      if (idleId && typeof cic === "function") cic(idleId);
    };
  }, [inView, shouldLoad, Stage]);

  useEffect(() => {
    if (!shouldLoad || Stage) return;
    let active = true;
    void loadStageModule()
      .then((Comp) => {
        if (active) setStage(() => Comp);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [shouldLoad, Stage]);

  if (Stage) {
    return <Stage {...props} />;
  }

  const triggerImmediate = () => {
    if (!shouldLoad) setShouldLoad(true);
  };

  return (
    <div
      ref={hostRef}
      onPointerEnter={triggerImmediate}
      onPointerDown={triggerImmediate}
      onFocus={triggerImmediate}
    >
      <BlindboxHeroFallback
        fallbackImage={props.fallbackImage}
        fallbackAlt={props.fallbackAlt}
        compact={props.compact}
      />
    </div>
  );
}
