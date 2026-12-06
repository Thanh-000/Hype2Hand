"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Lock, RotateCcw, ScanLine, ShieldCheck, Sparkles } from "lucide-react";

export type TrustVisualMode = "escrow" | "uv_scan" | "encryption";

const MODE_META: Record<
  TrustVisualMode,
  {
    label: string;
    badge: string;
    caption: string;
    ringColor: number;
    scanVisible: boolean;
    cycleSpeed: number;
    hueOffset: number;
  }
> = {
  escrow: {
    label: "Escrow 48h",
    badge: "3D Vault · Khóa bảo chứng 48h",
    caption: "Tạm giữ tiền an toàn cho tới khi đối chiếu thực tế.",
    ringColor: 0xf0c678,
    scanVisible: false,
    cycleSpeed: 0.58,
    hueOffset: 0,
  },
  uv_scan: {
    label: "Quét UV 12 bước",
    badge: "3D Scanner · HypeVerified UV-C",
    caption: "Soi lỗi cận cảnh, vệ sinh khử khuẩn & gắn QR Passport.",
    ringColor: 0x5ee6b8,
    scanVisible: true,
    cycleSpeed: 0.72,
    hueOffset: 3.4,
  },
  encryption: {
    label: "Mã hóa 91/2025",
    badge: "3D Cipher · PBKDF2-SHA256 & TLS",
    caption: "Bảo vệ dữ liệu cá nhân & chống gian lận đấu giá.",
    ringColor: 0xf4c878,
    scanVisible: false,
    cycleSpeed: 0.95,
    hueOffset: 2.2,
  },
};

/**
 * Curated pearlescent hologram spectrum (6 jewel-tone stops) for continuous
 * smooth color cycling on the 3D shield body, inner crest, and dynamic rim lighting.
 */
const SHIELD_PRISM_STOPS = [
  new THREE.Color(0xe45a2d), // Sunset Terracotta
  new THREE.Color(0xec6b98), // Rose Champagne Hologram
  new THREE.Color(0x7c5ce8), // Royal Amethyst Prism
  new THREE.Color(0x2878ea), // Sapphire Crystal
  new THREE.Color(0x19a97c), // HypeVerified Emerald Mint
  new THREE.Color(0xe89b2d), // Solar Amber Gold
];

function sampleSpectrum(phase: number, out: THREE.Color): THREE.Color {
  const n = SHIELD_PRISM_STOPS.length;
  const wrapped = ((phase % n) + n) % n;
  const idxA = Math.floor(wrapped);
  const idxB = (idxA + 1) % n;
  const frac = wrapped - idxA;
  // Smoothstep easing between stops for silky transitions
  const t = frac * frac * (3 - 2 * frac);
  return out.copy(SHIELD_PRISM_STOPS[idxA]).lerp(SHIELD_PRISM_STOPS[idxB], t);
}

function createShieldShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 1.18);
  s.bezierCurveTo(0.45, 1.16, 0.88, 1.02, 0.96, 0.84);
  s.bezierCurveTo(0.98, 0.18, 0.84, -0.58, 0, -1.16);
  s.bezierCurveTo(-0.84, -0.58, -0.98, 0.18, -0.96, 0.84);
  s.bezierCurveTo(-0.88, 1.02, -0.45, 1.16, 0, 1.18);
  return s;
}

function createCheckmarkShape(): THREE.Shape {
  const c = new THREE.Shape();
  c.moveTo(-0.34, 0.02);
  c.lineTo(-0.1, -0.24);
  c.lineTo(0.4, 0.34);
  c.lineTo(0.28, 0.45);
  c.lineTo(-0.1, 0.01);
  c.lineTo(-0.23, 0.14);
  c.closePath();
  return c;
}

/**
 * Interactive 360° Three.js PBR Sculpture for Hype2Hand Trust & Policies Center:
 * - Sculpted beveled crystal-and-navy shield framed in brushed champagne gold.
 * - Floating emerald crystalline checkmark + golden padlock charm + dual gyroscope security rings.
 * - 3 live interactive modes (Escrow 48h / UV 12-Step Scan / Encryption 91/2025).
 * - Zero deprecated Three.js APIs; full GPU resource disposal on unmount.
 */
export function TrustShield3DStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<TrustVisualMode>("escrow");
  const [webglFailed, setWebglFailed] = useState(false);

  const modeRef = useRef<TrustVisualMode>(mode);
  modeRef.current = mode;

  const targetRotRef = useRef({ x: 0.12, y: -0.32 });
  const currentRotRef = useRef({ x: 0.12, y: -0.32 });
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const resetSignalRef = useRef(false);

  useEffect(() => {
    if (webglFailed) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 40);
    camera.position.set(0, 0.1, 5.55);
    camera.lookAt(0, 0, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;

    const keyLight = new THREE.DirectionalLight(0xfff1de, 1.8);
    keyLight.position.set(3.5, 5, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff8e56, 3.2, 12);
    rimLight.position.set(-2.6, 1.4, 2.2);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(0x1b7f5c, 2.4, 10);
    accentLight.position.set(2.4, -1.2, 2.6);
    scene.add(accentLight);

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
      geos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T) => {
      mats.push(m);
      return m;
    };

    const sculpture = new THREE.Group();
    scene.add(sculpture);

    // 1. Sculpted Continuous Color-Morphing Iridescent Prism Shield Body
    const shieldShape = createShieldShape();
    const shieldGeo = trackGeo(
      new THREE.ExtrudeGeometry(shieldShape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.075,
        bevelSize: 0.065,
        bevelSegments: 5,
      })
    );
    shieldGeo.center();

    const shieldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe45a2d,
        emissive: new THREE.Color(0xe45a2d),
        emissiveIntensity: 0.24,
        roughness: 0.16,
        metalness: 0.36,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        iridescence: 1.0,
        iridescenceIOR: 1.38,
        iridescenceThicknessMinimum: 140,
        iridescenceThicknessMaximum: 480,
      })
    );
    const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    sculpture.add(shieldMesh);

    // 2. Brushed Champagne-Gold Outer Rim Frame (centered around shield body for clean 360° silhouette)
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf0c678,
        roughness: 0.18,
        metalness: 0.88,
      })
    );
    const outerRimGeo = trackGeo(
      new THREE.ExtrudeGeometry(shieldShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.11,
        bevelSegments: 4,
      })
    );
    outerRimGeo.center();
    const outerRim = new THREE.Mesh(outerRimGeo, goldMat);
    outerRim.position.z = 0;
    sculpture.add(outerRim);

    // 3. Double-Sided Center Iridescent Crystal Medallion + Pearl Checkmark (both front & back)
    const medallionMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x7c5ce8,
        emissive: new THREE.Color(0x7c5ce8),
        emissiveIntensity: 0.28,
        roughness: 0.14,
        metalness: 0.26,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        iridescence: 1.0,
        iridescenceIOR: 1.35,
        iridescenceThicknessMinimum: 120,
        iridescenceThicknessMaximum: 460,
      })
    );
    const medallionGeo = trackGeo(new THREE.CylinderGeometry(0.54, 0.54, 0.08, 48));
    const medallionRingGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.032, 20, 64));
    const checkGeo = trackGeo(
      new THREE.ExtrudeGeometry(createCheckmarkShape(), {
        depth: 0.07,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.015,
        bevelSegments: 3,
      })
    );
    checkGeo.center();
    const checkMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xfffdf9,
        roughness: 0.1,
        metalness: 0.12,
        clearcoat: 1.0,
        emissive: new THREE.Color(0xfff4e6),
        emissiveIntensity: 0.22,
      })
    );

    const mountCrest = (side: 1 | -1) => {
      const crest = new THREE.Group();
      const disc = new THREE.Mesh(medallionGeo, medallionMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 0.05, 0.19);
      crest.add(disc);

      const ring = new THREE.Mesh(medallionRingGeo, goldMat);
      ring.position.set(0, 0.05, 0.23);
      crest.add(ring);

      const check = new THREE.Mesh(checkGeo, checkMat);
      check.position.set(0.02, 0.06, 0.27);
      crest.add(check);

      if (side === -1) {
        crest.rotation.y = Math.PI;
      }
      sculpture.add(crest);
    };

    mountCrest(1);
    mountCrest(-1);

    // 4. Dual Orbiting Gyroscope Security Rings + 3 Orbiting Gems (Lock, Crystal, Gold Node)
    const ringMat1 = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe8b96a,
        roughness: 0.22,
        metalness: 0.88,
      })
    );
    const ringMat2 = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xff8a54,
        roughness: 0.18,
        metalness: 0.25,
        clearcoat: 1.0,
        transmission: 0.35,
        transparent: true,
        opacity: 0.88,
      })
    );

    const orbitGroup1 = new THREE.Group();
    const gyroRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.52, 0.028, 18, 96)), ringMat1);
    orbitGroup1.add(gyroRing1);

    // Floating Mini 3D Gold Padlock Charm on Orbit 1
    const lockGroup = new THREE.Group();
    const lockBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.26, 0.22, 0.11)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xbf4520, roughness: 0.28, metalness: 0.45 }))
    );
    const lockShackle = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.085, 0.022, 12, 24, Math.PI)),
      goldMat
    );
    lockShackle.position.y = 0.11;
    lockGroup.add(lockBody, lockShackle);
    lockGroup.position.set(1.52, 0, 0);
    orbitGroup1.add(lockGroup);

    // Floating Emerald Verification Octahedron on Opposite Side
    const emeraldGem = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.16, 0)),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x1b7f5c,
          roughness: 0.1,
          metalness: 0.15,
          clearcoat: 1.0,
          iridescence: 0.8,
        })
      )
    );
    emeraldGem.position.set(-1.52, 0, 0);
    orbitGroup1.add(emeraldGem);

    orbitGroup1.rotation.set(0.55, 0.3, 0.25);
    sculpture.add(orbitGroup1);

    const orbitGroup2 = new THREE.Group();
    const gyroRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.74, 0.02, 16, 96)), ringMat2);
    orbitGroup2.add(gyroRing2);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const node = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 20, 20)), goldMat);
      node.position.set(Math.cos(a) * 1.74, Math.sin(a) * 1.74, 0);
      orbitGroup2.add(node);
    }
    orbitGroup2.rotation.set(-0.62, -0.35, 0.15);
    sculpture.add(orbitGroup2);

    // 5. Sweeping UV-C Scanner Halo Plane (visible in 'uv_scan' mode)
    const scanMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38d9a9,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    const scanRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.95, 1.28, 64)), scanMat);
    scanRing.rotation.x = Math.PI / 2;
    sculpture.add(scanRing);

    const updateSize = () => {
      const w = container.clientWidth || 440;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let inViewport = true;
    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    let prevTime = performance.now();
    let elapsed = 0;
    let colorPhase = 0;
    let rafId = 0;
    const shieldTargetColor = new THREE.Color();
    const crestTargetColor = new THREE.Color();
    const orbitTargetColor = new THREE.Color();
    const targetRingColor = new THREE.Color();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!inViewport || document.hidden) {
        prevTime = now;
        return;
      }
      const dt = Math.min(Math.max((now - prevTime) / 1000, 0), 0.05);
      prevTime = now;
      elapsed += dt;

      if (resetSignalRef.current) {
        targetRotRef.current = { x: 0.12, y: -0.32 };
        resetSignalRef.current = false;
      }

      if (!draggingRef.current && !reducedMotion) {
        targetRotRef.current.y += dt * 0.34;
      }

      const damp = reducedMotion ? 1 : 1 - Math.exp(-dt * 8);
      currentRotRef.current.x = THREE.MathUtils.lerp(currentRotRef.current.x, targetRotRef.current.x, damp);
      currentRotRef.current.y = THREE.MathUtils.lerp(currentRotRef.current.y, targetRotRef.current.y, damp);

      sculpture.rotation.x = currentRotRef.current.x;
      sculpture.rotation.y = currentRotRef.current.y;
      sculpture.position.y = reducedMotion ? 0 : Math.sin(elapsed * 1.6) * 0.07;

      // Continuous smooth holographic color cycling on shield body, crest, translucent orbit & dynamic lights
      const cfg = MODE_META[modeRef.current];
      if (!reducedMotion) {
        colorPhase += dt * cfg.cycleSpeed;
      }
      const phase = colorPhase + cfg.hueOffset;
      sampleSpectrum(phase, shieldTargetColor);
      sampleSpectrum(phase + 1.8, crestTargetColor);
      sampleSpectrum(phase + 3.2, orbitTargetColor);

      const colorLerp = reducedMotion ? 1 : Math.min(1, dt * 4.5);
      shieldMat.color.lerp(shieldTargetColor, colorLerp);
      shieldMat.emissive.lerp(shieldTargetColor, colorLerp);
      medallionMat.color.lerp(crestTargetColor, colorLerp);
      medallionMat.emissive.lerp(crestTargetColor, colorLerp);
      ringMat2.color.lerp(orbitTargetColor, colorLerp);
      rimLight.color.lerp(shieldTargetColor, colorLerp);
      accentLight.color.lerp(crestTargetColor, colorLerp);

      targetRingColor.setHex(cfg.ringColor);
      ringMat1.color.lerp(targetRingColor, colorLerp);

      // Subtle living iridescence shimmer thickness wave
      if (!reducedMotion) {
        shieldMat.iridescenceThicknessMaximum = 440 + Math.sin(elapsed * 1.9) * 110;
      }

      if (!reducedMotion) {
        const speedBoost = modeRef.current === "encryption" ? 1.85 : 1.0;
        orbitGroup1.rotation.z += dt * 0.55 * speedBoost;
        orbitGroup2.rotation.z -= dt * 0.42 * speedBoost;
        lockGroup.rotation.y += dt * 1.2;
        emeraldGem.rotation.y -= dt * 1.4;
      }

      const targetScanOpacity = cfg.scanVisible ? 0.48 : 0;
      scanMat.opacity = THREE.MathUtils.lerp(scanMat.opacity, targetScanOpacity, dt * 6);
      scanRing.position.y = Math.sin(elapsed * 2.4) * 0.95;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglFailed]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    targetRotRef.current.y += dx * 0.009;
    targetRotRef.current.x = THREE.MathUtils.clamp(targetRotRef.current.x + dy * 0.007, -0.5, 0.55);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const currentMeta = MODE_META[mode];

  return (
    <div className="h2h-holo-stage relative flex flex-col overflow-hidden rounded-3xl border border-paper/85 shadow-[0_24px_60px_-24px_rgba(45,49,66,0.3)]">
      {/* Top Floating Badge + Reset Button */}
      <div className="pointer-events-none absolute top-3.5 right-3.5 left-3.5 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/12 bg-surface/88 px-3 py-1 font-mono text-[11px] font-semibold text-ink shadow-xs backdrop-blur-md">
          <Sparkles size={12} aria-hidden="true" className="text-rust" />
          {currentMeta.badge}
        </span>

        <button
          type="button"
          onClick={() => {
            resetSignalRef.current = true;
          }}
          aria-label="Đặt lại góc xoay khiên 3D"
          className="h2h-btn pointer-events-auto grid size-9 place-items-center rounded-full border border-ink/12 bg-surface/85 text-ink shadow-xs backdrop-blur-md hover:bg-surface"
        >
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>

      {/* Live 3D WebGL Canvas (fallback to HypeFox Inspector artwork if WebGL unavailable) */}
      {webglFailed ? (
        <div className="flex h-[320px] items-center justify-center p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/mascot/card-normal.jpg"
            alt="Linh vật HypeFox kiểm định 12 bước"
            className="h-full w-auto rounded-2xl object-cover shadow-lg"
          />
        </div>
      ) : (
        <div
          ref={containerRef}
          role="application"
          aria-label="Mô hình khiên bảo mật Escrow 3D xoay 360 độ"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="h-[310px] w-full cursor-grab active:cursor-grabbing sm:h-[340px]"
        />
      )}

      {/* Bottom Interactive 3D Mode Switcher */}
      <div className="relative z-10 border-t border-ink/10 bg-surface/78 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Chế độ hiển thị khiên 3D">
            {(
              [
                ["escrow", ShieldCheck],
                ["uv_scan", ScanLine],
                ["encryption", Lock],
              ] as const
            ).map(([key, Icon]) => {
              const active = mode === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(key)}
                  className={`h2h-btn inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${
                    active
                      ? "bg-ink text-paper shadow-xs"
                      : "border border-ink/12 bg-paper/90 text-ink hover:border-rust/40"
                  }`}
                >
                  <Icon size={12} aria-hidden="true" className={active ? "text-amber-300" : "text-rust"} />
                  <span>{MODE_META[key].label}</span>
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[11px] text-muted">Kéo xoay 360°</span>
        </div>
        <p className="mt-2 text-xs text-muted">{currentMeta.caption}</p>
      </div>
    </div>
  );
}
