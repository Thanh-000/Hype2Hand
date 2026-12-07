"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";

function TrustShieldPlaceholder() {
  return (
    <div className="h2h-holo-stage flex h-[390px] w-full flex-col items-center justify-center gap-3 rounded-3xl border border-paper/80 p-6 text-center">
      <div className="grid size-16 place-items-center rounded-2xl border border-rust/25 bg-surface/85 text-rust shadow-md">
        <ShieldCheck size={32} aria-hidden="true" />
      </div>
      <p className="font-mono text-xs font-semibold tracking-wide text-ink uppercase">
        3D Vault · Escrow 48h
      </p>
      <p className="max-w-xs text-xs text-muted">
        Đang khởi tạo mô hình Khiên bảo chứng 3D tương tác…
      </p>
    </div>
  );
}

const TrustShield3DStageDynamic = dynamic(
  () => import("./TrustShield3DStage").then((m) => m.TrustShield3DStage),
  {
    ssr: false,
    loading: () => <TrustShieldPlaceholder />,
  }
);

export function TrustShield3DViewer() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || shouldLoad) return;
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
  }, [shouldLoad]);

  useEffect(() => {
    if (!inView || shouldLoad) return;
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
        idleId = ric(activate, { timeout: 600 });
      } else {
        timer = window.setTimeout(activate, 220);
      }
    };

    const onWindowLoad = () => {
      timer = window.setTimeout(scheduleAfterPaint, 160);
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
  }, [inView, shouldLoad]);

  const triggerImmediate = () => {
    if (!shouldLoad) setShouldLoad(true);
  };

  if (shouldLoad) {
    return <TrustShield3DStageDynamic />;
  }

  return (
    <div
      ref={hostRef}
      onPointerEnter={triggerImmediate}
      onPointerDown={triggerImmediate}
      onFocus={triggerImmediate}
    >
      <TrustShieldPlaceholder />
    </div>
  );
}
