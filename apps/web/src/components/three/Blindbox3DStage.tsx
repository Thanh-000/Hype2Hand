"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Box, Eye, Image as ImageIcon, PackageOpen, RotateCcw, Sparkles } from "lucide-react";
import { SmartPhoto } from "@/components/BrandMark";
import { useLocale } from "@/lib/i18n";
import {
  getCachedEnTranslator,
  loadEnTranslator,
  type EnTranslateFn,
} from "@/lib/enTranslatorLoader";

export interface Blindbox3DProps {
  title?: string;
  subtitle?: string;
  priceLabel?: string;
  accentHex?: string;
  rarityLabel?: string;
  mascotCardImage?: string;
  fallbackImage?: string;
  fallbackAlt?: string;
  compact?: boolean;
  defaultOpen?: boolean;
}

interface HotspotMeta {
  id: string;
  label: string;
  detail: string;
  world: [number, number, number];
  onlyWhenOpen?: boolean;
}

const HOTSPOTS: HotspotMeta[] = [
  {
    id: "seal",
    label: "Dấu niêm phong H²H",
    detail: "Huy hiệu niêm phong kim loại chống mở 1 lần, gắn liền hồ sơ kiểm định 12 bước.",
    world: [0.36, 0.2, 0.96],
  },
  {
    id: "kraft",
    label: "Hộp Kraft tái chế",
    detail: "Bìa kraft dệt mịn tái chế 100%, không màng co nhựa, bảo vệ chống sốc khi vận chuyển.",
    world: [-0.96, -0.2, 0.22],
  },
  {
    id: "card",
    label: "Thẻ HypeFox + Free Pass",
    detail: "Mở hộp nhận ngẫu nhiên 1/64 thẻ linh vật HypeFox Foil cùng 01 vé vào phòng đấu giá.",
    world: [0.46, 0.98, 0.14],
    onlyWhenOpen: true,
  },
];

/**
 * Minimalist icon-first designer kraft packaging textures (zero dense walls of text,
 * crisp sculptural H²H emblem, clean accent band & geometric icons).
 */
function createDesignerBoxTextures(
  title: string,
  priceLabel: string,
  accentHex: string,
  lowEnd: boolean
) {
  const size = 512;

  // 1. Tactile matte kraft-cream side texture
  const sideCanvas = document.createElement("canvas");
  sideCanvas.width = size;
  sideCanvas.height = size;
  const ctx = sideCanvas.getContext("2d")!;

  const baseGrad = ctx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, "#E2D1B8");
  baseGrad.addColorStop(0.5, "#D7C2A4");
  baseGrad.addColorStop(1, "#CBB291");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle tactile linen-kraft micro-grain
  let seed = 77;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const grainCount = lowEnd ? 380 : 1100;
  for (let i = 0; i < grainCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 10;
    const a = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(86, 62, 38, 0.08)" : "rgba(255, 250, 240, 0.13)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  // Clean bottom navy collector sleeve band on all 4 sides
  ctx.fillStyle = "#262A3A";
  ctx.fillRect(0, size - 92, size, 92);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, size - 98, size, 6);

  // Subtle side emblem icon (geometric star + recycle chevron)
  ctx.strokeStyle = "rgba(45, 49, 66, 0.22)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size * 0.42, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(45, 49, 66, 0.28)";
  ctx.font = "700 32px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("H²H", size / 2, size * 0.42 + 11);

  const sideTex = new THREE.CanvasTexture(sideCanvas);
  sideTex.colorSpace = THREE.SRGBColorSpace;
  sideTex.anisotropy = lowEnd ? 1 : 4;

  // 2. Icon-First Minimalist Front Face (NO overlapping text, sculptural emblem focus)
  const frontCanvas = document.createElement("canvas");
  frontCanvas.width = size;
  frontCanvas.height = size;
  const fctx = frontCanvas.getContext("2d")!;
  fctx.drawImage(sideCanvas, 0, 0);

  // Clean upper kraft area (redraw clean center over side watermark)
  fctx.fillStyle = baseGrad;
  fctx.fillRect(40, 40, size - 80, size - 150);

  // Delicate double editorial frame
  fctx.strokeStyle = "rgba(45, 49, 66, 0.24)";
  fctx.lineWidth = 2;
  fctx.strokeRect(32, 32, size - 64, size - 154);

  // Center Sculptural Circular Emblem Crest (Icon-Forward!)
  const cx = size / 2;
  const cy = 228;
  fctx.fillStyle = "#262A3A";
  fctx.beginPath();
  fctx.arc(cx, cy, 86, 0, Math.PI * 2);
  fctx.fill();

  // Warm gold outer crest ring
  fctx.strokeStyle = "#E8B96A";
  fctx.lineWidth = 5;
  fctx.beginPath();
  fctx.arc(cx, cy, 74, 0, Math.PI * 2);
  fctx.stroke();

  // Stylized Fox Ear Silhouette Icon above H²H monogram
  fctx.fillStyle = accentHex;
  fctx.beginPath();
  fctx.moveTo(cx - 34, cy - 18);
  fctx.lineTo(cx - 22, cy - 52);
  fctx.lineTo(cx - 4, cy - 26);
  fctx.closePath();
  fctx.fill();
  fctx.beginPath();
  fctx.moveTo(cx + 34, cy - 18);
  fctx.lineTo(cx + 22, cy - 52);
  fctx.lineTo(cx + 4, cy - 26);
  fctx.closePath();
  fctx.fill();

  // Bold H²H Monogram inside emblem
  fctx.fillStyle = "#FAF9F6";
  fctx.font = "800 54px system-ui, -apple-system, sans-serif";
  fctx.textAlign = "center";
  fctx.fillText("H²H", cx, cy + 28);

  // 3 Minimal Icon Badges flanking the crest (Shield · Sparkle · QR)
  const drawMiniIcon = (ix: number, iy: number, color: string, symbol: string) => {
    fctx.fillStyle = color;
    fctx.beginPath();
    fctx.arc(ix, iy, 22, 0, Math.PI * 2);
    fctx.fill();
    fctx.fillStyle = "#FAF9F6";
    fctx.font = "700 20px system-ui, sans-serif";
    fctx.textAlign = "center";
    fctx.fillText(symbol, ix, iy + 7);
  };
  drawMiniIcon(96, cy, "#1B7F5C", "✓");
  drawMiniIcon(size - 96, cy, accentHex, "★");

  // Compact single-line series label + price on the sleek dark navy lower band
  fctx.textAlign = "left";
  fctx.fillStyle = "#FAF9F6";
  const fontPx = title.length > 20 ? 19 : 22;
  fctx.font = `600 ${fontPx}px system-ui, -apple-system, sans-serif`;
  const maxChars = title.length > 20 ? 27 : 21;
  const shortTitle = title.length > maxChars ? `${title.slice(0, maxChars - 1)}…` : title;
  fctx.fillText(shortTitle, 36, size - 37, 292);

  fctx.textAlign = "right";
  fctx.fillStyle = "#F5C97B";
  fctx.font = "700 24px monospace";
  fctx.fillText(priceLabel, size - 36, size - 37);

  const frontTex = new THREE.CanvasTexture(frontCanvas);
  frontTex.colorSpace = THREE.SRGBColorSpace;
  frontTex.anisotropy = lowEnd ? 1 : 4;

  // 3. Linear Bump Map (keep default linear colorSpace)
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext("2d")!;
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, 256, 256);
  const bumpCount = lowEnd ? 240 : 600;
  for (let i = 0; i < bumpCount; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    bctx.fillStyle = rand() > 0.5 ? "#8b8b8b" : "#757575";
    bctx.fillRect(x, y, 3, 1);
  }
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);

  // 4. Clean Satin Ribbon Texture (rich terracotta/accent satin with metallic gold edge trim)
  const ribbonCanvas = document.createElement("canvas");
  ribbonCanvas.width = 256;
  ribbonCanvas.height = 256;
  const rctx = ribbonCanvas.getContext("2d")!;
  rctx.fillStyle = accentHex === "#BF4520" ? "#A63614" : accentHex;
  rctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = "rgba(45, 49, 66, 0.14)";
  rctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = "#E8B96A";
  rctx.fillRect(14, 0, 10, 256);
  rctx.fillRect(232, 0, 10, 256);
  const ribbonTex = new THREE.CanvasTexture(ribbonCanvas);
  ribbonTex.colorSpace = THREE.SRGBColorSpace;

  // 5. Fallback Card Texture (until real mascot image texture loads cleanly)
  const cardCanvas = document.createElement("canvas");
  cardCanvas.width = 256;
  cardCanvas.height = 340;
  const cctx = cardCanvas.getContext("2d")!;
  const cg = cctx.createLinearGradient(0, 0, 256, 340);
  cg.addColorStop(0, "#242838");
  cg.addColorStop(1, "#1B7F5C");
  cctx.fillStyle = cg;
  cctx.fillRect(0, 0, 256, 340);
  cctx.strokeStyle = "#E8B96A";
  cctx.lineWidth = 8;
  cctx.strokeRect(12, 12, 232, 316);
  const fallbackCardTex = new THREE.CanvasTexture(cardCanvas);
  fallbackCardTex.colorSpace = THREE.SRGBColorSpace;

  // 6. Soft Radial Contact Shadow
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shctx = shadowCanvas.getContext("2d")!;
  const shGrad = shctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  shGrad.addColorStop(0, "rgba(45, 49, 66, 0.3)");
  shGrad.addColorStop(0.55, "rgba(45, 49, 66, 0.12)");
  shGrad.addColorStop(1, "rgba(45, 49, 66, 0)");
  shctx.fillStyle = shGrad;
  shctx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  return { sideTex, frontTex, bumpTex, ribbonTex, fallbackCardTex, shadowTex };
}

export function Blindbox3DStage({
  title = "Blindbox Vintage Curated",
  priceLabel = "299.000₫",
  accentHex = "#BF4520",
  rarityLabel = "Thẻ HypeFox · Secret 3.2%",
  mascotCardImage = "/images/mascot/card-secret.jpg",
  fallbackImage = "/h2h-hero.png",
  fallbackAlt = "Hộp Blindbox Hype2Hand niêm phong",
  compact = false,
  defaultOpen = false,
}: Blindbox3DProps) {
  const { locale } = useLocale();
  const [enTranslator, setEnTranslator] = useState<EnTranslateFn | null>(() =>
    getCachedEnTranslator()
  );

  useEffect(() => {
    if (locale !== "en" || enTranslator) return;
    let active = true;
    void loadEnTranslator()
      .then((fn) => {
        if (active) setEnTranslator(() => fn);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [locale, enTranslator]);

  const waitingForEnDict = locale === "en" && !enTranslator;
  const displayTitle = locale === "en" && enTranslator ? enTranslator(title) : title;
  const displayPriceLabel =
    locale === "en" && enTranslator ? enTranslator(priceLabel) : priceLabel;

  const containerRef = useRef<HTMLDivElement>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [staticMode, setStaticMode] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [showHotspots, setShowHotspots] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);

  const openRef = useRef(isOpen);
  openRef.current = isOpen;
  const showHotspotsRef = useRef(showHotspots);
  showHotspotsRef.current = showHotspots;

  const targetRotRef = useRef({ x: 0.24, y: -0.46 });
  const currentRotRef = useRef({ x: 0.24, y: -0.46 });
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });
  const resetSignalRef = useRef(false);
  const wakeRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    wakeRenderRef.current?.();
  }, [isOpen, showHotspots]);

  useEffect(() => {
    if (staticMode || webglFailed || waitingForEnDict) return;
    const container = containerRef.current;
    if (!container) return;

    const isMobileViewport = () => window.innerWidth < 768;
    const isLowEnd =
      isMobileViewport() || (navigator.hardwareConcurrency || 4) <= 4;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isLowEnd,
        alpha: true,
        powerPreference: isLowEnd ? "default" : "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionMql.matches;
    const applyPixelRatio = () => {
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, isMobileViewport() ? 1.25 : 1.75)
      );
    };
    applyPixelRatio();
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio softbox IBL via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.68;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 1.52, 5.45);
    camera.lookAt(0, 0.2, 0);

    // Warm studio 3-point lighting with subtle pearlescent rim
    scene.add(new THREE.HemisphereLight(0xfffaf3, 0x383e56, 0.95));
    const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.35);
    keyLight.position.set(4.2, 6.2, 5.2);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xbce8de, 0.78);
    rimLight.position.set(-4.5, 3.2, -3.8);
    scene.add(rimLight);

    const textures = createDesignerBoxTextures(displayTitle, displayPriceLabel, accentHex, isLowEnd);
    let loadedMascotTex: THREE.Texture | null = null;
    let disposed = false;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const kraftSideMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.sideTex,
        bumpMap: textures.bumpTex,
        bumpScale: 0.012,
        roughness: 0.78,
        metalness: 0.04,
      })
    );
    const kraftFrontMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.frontTex,
        bumpMap: textures.bumpTex,
        bumpScale: 0.01,
        roughness: 0.72,
        metalness: 0.06,
      })
    );
    const innerLiningMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e2232,
        roughness: 0.85,
        metalness: 0.08,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2b669,
        roughness: 0.24,
        metalness: 0.88,
      })
    );
    const ribbonMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.ribbonTex,
        roughness: 0.5,
        metalness: 0.1,
        sheen: isLowEnd ? 0 : 0.35,
        sheenColor: new THREE.Color(0xf4c99e),
      })
    );
    const tissueMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf7f2e8,
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    const cardFrontMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.fallbackCardTex,
        roughness: 0.18,
        metalness: 0.22,
        clearcoat: isLowEnd ? 0.6 : 1.0,
        clearcoatRoughness: 0.08,
        iridescence: isLowEnd ? 0.6 : 0.92,
        iridescenceIOR: 1.36,
        iridescenceThicknessMinimum: 120,
        iridescenceThicknessMaximum: 440,
      })
    );
    const cardEdgeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe8b96a,
        roughness: 0.22,
        metalness: 0.85,
      })
    );
    const passMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1b7f5c,
        roughness: 0.26,
        metalness: 0.35,
        clearcoat: isLowEnd ? 0.5 : 0.9,
        clearcoatRoughness: 0.12,
      })
    );

    // Load real Chibi HypeFox illustration onto the 3D collector card inside the box!
    const loader = new THREE.TextureLoader();
    loader.load(mascotCardImage, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = isLowEnd ? 1 : 4;
      loadedMascotTex = tex;
      cardFrontMat.map = tex;
      cardFrontMat.needsUpdate = true;
      wakeRenderRef.current?.();
    });

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const boxGroup = new THREE.Group();
    rootGroup.add(boxGroup);

    const W = 1.82;
    const H = 1.44;
    const D = 1.82;
    const T = 0.065;

    // Hollow 5-wall designer kraft box
    const bottomMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, T, D)), kraftSideMat);
    bottomMesh.position.y = -H / 2 + T / 2;
    boxGroup.add(bottomMesh);

    const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, H, T)), [
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
      kraftFrontMat,
      innerLiningMat,
    ]);
    frontWall.position.z = D / 2 - T / 2;
    boxGroup.add(frontWall);

    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, H, T)), [
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
      innerLiningMat,
      kraftSideMat,
    ]);
    backWall.position.z = -D / 2 + T / 2;
    boxGroup.add(backWall);

    const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(T, H, D - T * 2)), [
      innerLiningMat,
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
    ]);
    leftWall.position.x = -W / 2 + T / 2;
    boxGroup.add(leftWall);

    const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(T, H, D - T * 2)), [
      kraftSideMat,
      innerLiningMat,
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
      kraftSideMat,
    ]);
    rightWall.position.x = W / 2 - T / 2;
    boxGroup.add(rightWall);

    // Sleek brushed-gold bottom corner accents
    const cornerGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.12, 0.095));
    const corners: [number, number, number][] = [
      [-W / 2 + 0.02, -H / 2 + 0.05, D / 2 - 0.02],
      [W / 2 - 0.02, -H / 2 + 0.05, D / 2 - 0.02],
      [-W / 2 + 0.02, -H / 2 + 0.05, -D / 2 + 0.02],
      [W / 2 - 0.02, -H / 2 + 0.05, -D / 2 + 0.02],
    ];
    for (const [cx, cy, cz] of corners) {
      const bracket = new THREE.Mesh(cornerGeo, goldMat);
      bracket.position.set(cx, cy, cz);
      boxGroup.add(bracket);
    }

    // Hinged top kraft flaps
    const flapGeo = trackGeo(new THREE.BoxGeometry(W / 2 - 0.012, T * 0.85, D - 0.02));
    const leftFlapPivot = new THREE.Group();
    leftFlapPivot.position.set(-W / 2 + T / 2, H / 2, 0);
    const leftFlapMesh = new THREE.Mesh(flapGeo, kraftSideMat);
    leftFlapMesh.position.set(W / 4 - T / 2, T * 0.42, 0);
    leftFlapPivot.add(leftFlapMesh);
    boxGroup.add(leftFlapPivot);

    const rightFlapPivot = new THREE.Group();
    rightFlapPivot.position.set(W / 2 - T / 2, H / 2, 0);
    const rightFlapMesh = new THREE.Mesh(flapGeo, kraftSideMat);
    rightFlapMesh.position.set(-(W / 4 - T / 2), T * 0.42, 0);
    rightFlapPivot.add(rightFlapMesh);
    boxGroup.add(rightFlapPivot);

    // Sculptural Satin Ribbon + Metallic Seal Medallion (NO text overlap!)
    const ribbonGroup = new THREE.Group();
    const ribbonTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.018, D + 0.03)), ribbonMat);
    ribbonTop.position.set(0, H / 2 + T * 0.92, 0);
    ribbonGroup.add(ribbonTop);

    const ribbonCross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + 0.03, 0.018, 0.24)), ribbonMat);
    ribbonCross.position.set(0, H / 2 + T * 0.94, 0);
    ribbonGroup.add(ribbonCross);

    // Brushed gold embossed wax/foil seal medal sitting cleanly atop the ribbon intersection
    const sealMedal = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.23, 0.045, isLowEnd ? 20 : 36)),
      goldMat
    );
    sealMedal.position.set(0, H / 2 + T * 1.15, 0);
    ribbonGroup.add(sealMedal);

    const sealRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.17, 0.018, isLowEnd ? 10 : 16, isLowEnd ? 20 : 36)),
      ribbonMat
    );
    sealRing.rotation.x = Math.PI / 2;
    sealRing.position.set(0, H / 2 + T * 1.48, 0);
    ribbonGroup.add(sealRing);

    boxGroup.add(ribbonGroup);

    // Tissue cushion inside cavity
    const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W - 0.22, 0.24, D - 0.22)), tissueMat);
    cushion.position.y = -0.18;
    boxGroup.add(cushion);

    // Rising Full-Art Chibi HypeFox Collector Card + Emerald Free Pass inside
    const cardGroup = new THREE.Group();
    cardGroup.position.set(0, 0.04, 0.04);
    const cardGeo = trackGeo(new THREE.BoxGeometry(0.86, 1.16, 0.032));
    const cardMesh = new THREE.Mesh(cardGeo, [
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
      cardFrontMat,
      cardFrontMat,
    ]);
    cardGroup.add(cardMesh);

    const passMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.24, 0.026)), passMat);
    passMesh.position.set(0.36, -0.26, -0.07);
    passMesh.rotation.z = -0.16;
    cardGroup.add(passMesh);
    boxGroup.add(cardGroup);

    // Soft radial contact shadow + subtle pearlescent turntable ring
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    const shadowPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 3.4)), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -H / 2 - 0.12;
    rootGroup.add(shadowPlane);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x2d3142,
        transparent: true,
        opacity: 0.13,
        side: THREE.DoubleSide,
      })
    );
    const turntableRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.42, 1.445, isLowEnd ? 36 : 64)),
      ringMat
    );
    turntableRing.rotation.x = -Math.PI / 2;
    turntableRing.position.y = -H / 2 - 0.115;
    rootGroup.add(turntableRing);

    let inViewport = true;
    let tabVisible = !document.hidden;
    let contextLost = false;
    let prevTime = performance.now();
    let lastRenderAt = 0;
    let elapsed = 0;
    const projVec = new THREE.Vector3();
    let openProgress = openRef.current ? 1 : 0;
    let rafId = 0;
    let singleRafId = 0;

    const renderFrame = (delta: number) => {
      if (contextLost || disposed) return;
      elapsed += delta;

      if (resetSignalRef.current) {
        targetRotRef.current = { x: 0.24, y: -0.46 };
        velocityRef.current = { x: 0, y: 0 };
        resetSignalRef.current = false;
      }

      if (!draggingRef.current) {
        targetRotRef.current.y += velocityRef.current.y;
        targetRotRef.current.x = THREE.MathUtils.clamp(
          targetRotRef.current.x + velocityRef.current.x,
          -0.42,
          0.68
        );
        velocityRef.current.x *= Math.pow(0.06, delta);
        velocityRef.current.y *= Math.pow(0.06, delta);

        if (!reducedMotion) {
          targetRotRef.current.y += delta * 0.24;
        }
      }

      const damp = reducedMotion ? 1 : 1 - Math.exp(-delta * 10);
      currentRotRef.current.x = THREE.MathUtils.lerp(currentRotRef.current.x, targetRotRef.current.x, damp);
      currentRotRef.current.y = THREE.MathUtils.lerp(currentRotRef.current.y, targetRotRef.current.y, damp);

      boxGroup.rotation.x = currentRotRef.current.x;
      boxGroup.rotation.y = currentRotRef.current.y;
      boxGroup.position.y = reducedMotion ? 0.02 : Math.sin(elapsed * 1.45) * 0.045;

      const targetOpen = openRef.current ? 1 : 0;
      openProgress = THREE.MathUtils.lerp(openProgress, targetOpen, reducedMotion ? 1 : 1 - Math.exp(-delta * 6.5));

      const flapAngle = openProgress * 2.02;
      leftFlapPivot.rotation.z = flapAngle;
      rightFlapPivot.rotation.z = -flapAngle;

      // Ribbon & seal medal gracefully lift away when opening
      const sealVis = Math.max(0, 1 - openProgress * 3.0);
      ribbonGroup.visible = sealVis > 0.02;
      ribbonGroup.position.y = openProgress * 0.36;
      ribbonGroup.scale.setScalar(Math.max(0.01, sealVis));

      // Chibi HypeFox Collector Card rises smoothly out of the box
      cardGroup.position.y = THREE.MathUtils.lerp(0.02, 1.04, openProgress);
      cardGroup.rotation.y = openProgress * (reducedMotion ? 0.14 : Math.sin(elapsed * 1.8) * 0.22);
      cardGroup.rotation.x = -openProgress * 0.08;
      cardGroup.scale.setScalar(THREE.MathUtils.lerp(0.76, 0.96, openProgress));

      camera.position.y = THREE.MathUtils.lerp(1.52, 1.78, openProgress);
      camera.position.z = THREE.MathUtils.lerp(5.45, 6.45, openProgress);
      camera.lookAt(0, THREE.MathUtils.lerp(0.18, 0.44, openProgress), 0);

      const shadowScale = 1 - boxGroup.position.y * 0.4;
      shadowPlane.scale.set(shadowScale, shadowScale, 1);

      renderer.render(scene, camera);

      const width = container.clientWidth;
      const height = container.clientHeight;
      for (const spot of HOTSPOTS) {
        const el = hotspotRefs.current[spot.id];
        if (!el) continue;
        if (!showHotspotsRef.current || (spot.onlyWhenOpen && openProgress < 0.55)) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }
        projVec.set(spot.world[0], spot.world[1], spot.world[2]);
        boxGroup.localToWorld(projVec);
        projVec.project(camera);
        const visible = projVec.z < 1 && projVec.x > -0.9 && projVec.x < 0.9 && projVec.y > -0.78 && projVec.y < 0.72;
        if (!visible) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
        } else {
          const sx = (projVec.x * 0.5 + 0.5) * width;
          const sy = (-projVec.y * 0.5 + 0.5) * height;
          el.style.opacity = "1";
          el.style.pointerEvents = "auto";
          el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (singleRafId) {
        window.cancelAnimationFrame(singleRafId);
        singleRafId = 0;
      }
    };

    const requestSingleFrame = () => {
      if (!inViewport || !tabVisible || contextLost || disposed || singleRafId) return;
      singleRafId = window.requestAnimationFrame(() => {
        singleRafId = 0;
        renderFrame(0);
      });
    };

    const animate = (now: number) => {
      if (!inViewport || !tabVisible || contextLost || reducedMotion || disposed) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(animate);

      // Throttle idle mobile frames to ~30fps while keeping drag/unbox & desktop locked at 60fps
      const targetOpen = openRef.current ? 1 : 0;
      const isIdleMobile =
        isMobileViewport() &&
        !draggingRef.current &&
        Math.abs(openProgress - targetOpen) < 0.01 &&
        Math.abs(velocityRef.current.x) < 0.0005 &&
        Math.abs(velocityRef.current.y) < 0.0005;
      if (isIdleMobile && now - lastRenderAt < 33) {
        return;
      }
      lastRenderAt = now;

      const delta = Math.min(Math.max((now - prevTime) / 1000, 0), 0.05);
      prevTime = now;
      renderFrame(delta);
    };

    const syncLoop = () => {
      if (!inViewport || !tabVisible || contextLost || disposed) {
        stopLoop();
        return;
      }
      if (reducedMotion) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        requestSingleFrame();
        return;
      }
      if (!rafId) {
        prevTime = performance.now();
        lastRenderAt = 0;
        rafId = window.requestAnimationFrame(animate);
      }
    };

    wakeRenderRef.current = () => {
      if (reducedMotion) {
        requestSingleFrame();
      } else {
        syncLoop();
      }
    };

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      applyPixelRatio();
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      if (reducedMotion) {
        requestSingleFrame();
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    const postMountTimer = window.setTimeout(updateSize, 80);

    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
        syncLoop();
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const onVisibility = () => {
      tabVisible = !document.hidden;
      syncLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      syncLoop();
    };
    motionMql.addEventListener("change", onMotionChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
    };
    const onContextRestored = () => {
      contextLost = false;
      syncLoop();
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    renderFrame(0);
    syncLoop();

    return () => {
      disposed = true;
      wakeRenderRef.current = null;
      stopLoop();
      window.clearTimeout(postMountTimer);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motionMql.removeEventListener("change", onMotionChange);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      Object.values(textures).forEach((t) => t.dispose());
      loadedMascotTex?.dispose();
      envRT.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [displayTitle, displayPriceLabel, accentHex, mascotCardImage, staticMode, webglFailed, waitingForEnDict]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    velocityRef.current = { x: 0, y: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    targetRotRef.current.y += dx * 0.0085;
    targetRotRef.current.x = THREE.MathUtils.clamp(targetRotRef.current.x + dy * 0.006, -0.42, 0.68);
    velocityRef.current = { x: dy * 0.0022, y: dx * 0.0032 };
    wakeRenderRef.current?.();
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      targetRotRef.current.y -= 0.3;
      wakeRenderRef.current?.();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      targetRotRef.current.y += 0.3;
      wakeRenderRef.current?.();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      targetRotRef.current.x = THREE.MathUtils.clamp(targetRotRef.current.x - 0.16, -0.42, 0.68);
      wakeRenderRef.current?.();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      targetRotRef.current.x = THREE.MathUtils.clamp(targetRotRef.current.x + 0.16, -0.42, 0.68);
      wakeRenderRef.current?.();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setIsOpen((prev) => !prev);
    } else if (e.key.toLowerCase() === "r") {
      e.preventDefault();
      resetSignalRef.current = true;
      wakeRenderRef.current?.();
    }
  };

  const activeSpotInfo = HOTSPOTS.find((h) => h.id === activeHotspot) ?? null;

  if (staticMode || webglFailed) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-ink/12 bg-sand">
        <SmartPhoto
          src={fallbackImage}
          alt={fallbackAlt}
          ratio={compact ? "aspect-[4/3]" : "aspect-[4/3] lg:aspect-[5/4]"}
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority={!compact}
        />
        {!webglFailed && (
          <button
            type="button"
            onClick={() => setStaticMode(false)}
            className="h2h-btn absolute top-3.5 right-3.5 inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-ink/15 bg-paper/95 px-3 text-[13px] font-medium text-ink shadow-sm backdrop-blur-xs hover:bg-surface"
          >
            <Box size={15} aria-hidden="true" className="text-rust" /> Xem hộp 3D
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`h2h-holo-stage relative overflow-hidden rounded-2xl border border-ink/12 select-none ${
        compact ? "aspect-[4/3]" : "aspect-[4/3] lg:aspect-[5/4]"
      }`}
    >
      {/* Top ambient studio metadata strip */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex max-w-[66%] items-center gap-1.5 truncate rounded-full border border-ink/12 bg-paper/90 px-3 py-1 font-mono text-[12px] font-medium text-ink backdrop-blur-xs">
          <Sparkles size={13} aria-hidden="true" className="shrink-0 text-rust" />
          <span className="truncate">
            3D Studio <span className="hidden sm:inline">· {rarityLabel}</span>
          </span>
        </span>

        <button
          type="button"
          onClick={() => setStaticMode(true)}
          className="h2h-btn pointer-events-auto inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-ink/12 bg-paper/90 px-2.5 text-[13px] font-medium text-ink backdrop-blur-xs hover:bg-surface"
          title="Chuyển sang ảnh chụp tĩnh"
        >
          <ImageIcon size={14} aria-hidden="true" /> Ảnh tĩnh
        </button>
      </div>

      {/* Interactive WebGL Canvas */}
      <div
        ref={containerRef}
        role="application"
        tabIndex={0}
        aria-label={
          locale === "en"
            ? `Interactive 3D model of ${displayTitle} box. Drag or use arrow keys to rotate 360 degrees, press Space to open or close the lid, press R to reset the view.`
            : `Mô hình 3D tương tác hộp ${title}. Kéo chuột hoặc dùng phím mũi tên để xoay 360 độ, nhấn Space để mở hoặc đóng nắp hộp, nhấn R để đặt lại góc nhìn.`
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="h-full w-full cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-rust"
      />

      {/* Projected 3D Hotspots */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {HOTSPOTS.map((spot) => {
          const selected = activeHotspot === spot.id;
          return (
            <button
              key={spot.id}
              ref={(el) => {
                hotspotRefs.current[spot.id] = el;
              }}
              type="button"
              onClick={() => setActiveHotspot(selected ? null : spot.id)}
              aria-expanded={selected}
              style={{ opacity: 0 }}
              className={`pointer-events-auto absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium shadow-md transition-opacity duration-200 ${
                selected
                  ? "border-rust bg-rust text-paper"
                  : "border-ink/20 bg-paper/92 text-ink backdrop-blur-xs hover:border-rust"
              }`}
            >
              <span
                className={`size-2 rounded-full ${selected ? "bg-paper" : "bg-rust"}`}
                aria-hidden="true"
              />
              <span>{spot.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Hotspot Callout Card */}
      {activeSpotInfo && (
        <div
          role="status"
          className="absolute right-4 bottom-16 left-4 z-20 rounded-xl border border-ink/15 bg-ink/95 p-3.5 text-sm text-paper shadow-xl backdrop-blur-xs sm:right-auto sm:max-w-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-paper">{activeSpotInfo.label}</p>
            <button
              type="button"
              onClick={() => setActiveHotspot(null)}
              className="text-xs text-paper/70 hover:text-paper"
              aria-label="Đóng chú thích"
            >
              Đóng
            </button>
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-paper/85">{activeSpotInfo.detail}</p>
        </div>
      )}

      {/* Bottom Interactive Controls Bar */}
      <div className="absolute right-3.5 bottom-3.5 left-3.5 z-10 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev);
          }}
          aria-pressed={isOpen}
          className="h2h-btn inline-flex min-h-10 items-center gap-2 rounded-lg bg-ink px-3.5 text-[13px] font-medium text-paper shadow-md hover:bg-ink/90"
        >
          {isOpen ? (
            <>
              <Box size={15} aria-hidden="true" className="text-live" /> Đóng niêm phong
            </>
          ) : (
            <>
              <PackageOpen size={15} aria-hidden="true" className="text-live" /> Mở hộp xem thẻ
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showHotspots}
            onClick={() => {
              const next = !showHotspots;
              setShowHotspots(next);
              setActiveHotspot(next ? (isOpen ? "card" : "seal") : null);
            }}
            className={`h2h-btn inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[13px] font-medium backdrop-blur-xs ${
              showHotspots
                ? "border-rust bg-rust text-paper"
                : "border-ink/15 bg-paper/92 text-ink hover:bg-surface"
            }`}
          >
            <Eye size={14} aria-hidden="true" className={showHotspots ? "text-paper" : "text-rust"} /> Điểm kiểm định
          </button>
          <button
            type="button"
            onClick={() => {
              resetSignalRef.current = true;
              wakeRenderRef.current?.();
            }}
            aria-label="Đặt lại góc nhìn 3D"
            className="h2h-btn grid size-10 place-items-center rounded-lg border border-ink/15 bg-paper/92 text-ink backdrop-blur-xs hover:bg-surface"
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
