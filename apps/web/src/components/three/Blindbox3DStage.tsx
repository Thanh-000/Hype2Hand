"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Box, Eye, Image as ImageIcon, PackageOpen, RotateCcw, Sparkles } from "lucide-react";
import { SmartPhoto } from "@/components/BrandMark";

export interface Blindbox3DProps {
  title?: string;
  subtitle?: string;
  priceLabel?: string;
  accentHex?: string;
  rarityLabel?: string;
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
    label: "Tem niêm phong QR",
    detail: "Tem chống mở 1 lần chứa mã tra cứu 12 bước kiểm định & ảnh gốc trước khi đóng hộp.",
    world: [0.35, 0.05, 0.96],
  },
  {
    id: "kraft",
    label: "Hộp Kraft tái chế",
    detail: "Giấy kraft sóng 3 lớp tái chế 100%, không dùng màng co nhựa, chịu lực vận chuyển.",
    world: [-0.96, -0.22, 0.22],
  },
  {
    id: "card",
    label: "Thẻ sưu tầm + Free Pass",
    detail: "Mỗi hộp tặng ngẫu nhiên 1/64 thẻ Lucky Foil và 01 vé miễn phí vào phòng đấu giá C2C.",
    world: [0.46, 0.96, 0.14],
    onlyWhenOpen: true,
  },
];

function createKraftTextures(title: string, subtitle: string, priceLabel: string, accentHex: string) {
  const size = 512;

  // 1. Albedo Kraft Paper Texture
  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext("2d")!;

  ctx.fillStyle = "#C9A984";
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical corrugation shading
  for (let x = 0; x < size; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? "rgba(74, 52, 32, 0.04)" : "rgba(255, 248, 236, 0.04)";
    ctx.fillRect(x, 0, 3, size);
  }

  // Organic kraft paper fibers
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 14;
    const angle = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.45 ? "rgba(92, 65, 38, 0.13)" : "rgba(247, 236, 217, 0.16)";
    ctx.lineWidth = 0.8 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Subtle edge vignette for cardboard realism
  const edgeGrad = ctx.createRadialGradient(size / 2, size / 2, size * 0.25, size / 2, size / 2, size * 0.72);
  edgeGrad.addColorStop(0, "rgba(255, 250, 240, 0.04)");
  edgeGrad.addColorStop(1, "rgba(65, 44, 24, 0.16)");
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, size, size);

  const sideTex = new THREE.CanvasTexture(albedoCanvas);
  sideTex.colorSpace = THREE.SRGBColorSpace;
  sideTex.anisotropy = 4;

  // 2. Front Label Kraft Texture (cloned base + H2H editorial print)
  const frontCanvas = document.createElement("canvas");
  frontCanvas.width = size;
  frontCanvas.height = size;
  const fctx = frontCanvas.getContext("2d")!;
  fctx.drawImage(albedoCanvas, 0, 0);

  // Editorial navy border stamp
  fctx.strokeStyle = "#2D3142";
  fctx.lineWidth = 6;
  fctx.strokeRect(28, 34, size - 56, size - 68);
  fctx.lineWidth = 2;
  fctx.strokeRect(40, 46, size - 80, size - 92);

  // Top badge pill
  fctx.fillStyle = "#2D3142";
  fctx.fillRect(58, 66, 224, 42);
  fctx.fillStyle = "#FAF9F6";
  fctx.font = "700 22px system-ui, -apple-system, sans-serif";
  fctx.fillText("H²H · CURATED", 76, 94);

  // Verified emerald stamp right
  fctx.fillStyle = "#1B7F5C";
  fctx.fillRect(306, 66, 148, 42);
  fctx.fillStyle = "#FAF9F6";
  fctx.font = "600 18px monospace";
  fctx.fillText("12-STEP OK", 322, 93);

  // Box Title
  fctx.fillStyle = "#2D3142";
  fctx.font = "700 34px system-ui, -apple-system, sans-serif";
  const cleanTitle = title.length > 22 ? `${title.slice(0, 21)}…` : title;
  fctx.fillText(cleanTitle, 58, 178);

  // Subtitle
  fctx.fillStyle = "#4E515F";
  fctx.font = "500 20px system-ui, -apple-system, sans-serif";
  const cleanSub = subtitle.length > 34 ? `${subtitle.slice(0, 33)}…` : subtitle;
  fctx.fillText(cleanSub, 58, 214);

  // Accent divider bar
  fctx.fillStyle = accentHex;
  fctx.fillRect(58, 240, size - 116, 8);

  // Spec grid
  fctx.fillStyle = "#2D3142";
  fctx.font = "600 17px monospace";
  fctx.fillText("PRICE", 58, 290);
  fctx.fillText("BONUS", 252, 290);

  fctx.fillStyle = accentHex;
  fctx.font = "700 28px monospace";
  fctx.fillText(priceLabel, 58, 326);

  fctx.fillStyle = "#1B7F5C";
  fctx.font = "700 22px system-ui, -apple-system, sans-serif";
  fctx.fillText("+01 FREE PASS", 252, 324);

  // Authentic QR block + barcode footer
  fctx.fillStyle = "#FAF9F6";
  fctx.fillRect(58, 362, 92, 92);
  fctx.fillStyle = "#2D3142";
  const qrPattern = [
    "111010111",
    "101001101",
    "111010111",
    "000110000",
    "101101011",
    "010011100",
    "111010101",
    "101001010",
    "111011111",
  ];
  for (let r = 0; r < qrPattern.length; r++) {
    for (let c = 0; c < qrPattern[r].length; c++) {
      if (qrPattern[r][c] === "1") {
        fctx.fillRect(68 + c * 8, 372 + r * 8, 7, 7);
      }
    }
  }

  fctx.fillStyle = "#2D3142";
  fctx.font = "600 16px monospace";
  fctx.fillText("QR INSPECTION SEAL", 170, 392);
  fctx.fillStyle = "#4E515F";
  fctx.font = "500 15px monospace";
  fctx.fillText("ESCROW 48H · 7D REFUND", 170, 418);
  fctx.fillText("LOT-VN-2026-H2H", 170, 444);

  const frontTex = new THREE.CanvasTexture(frontCanvas);
  frontTex.colorSpace = THREE.SRGBColorSpace;
  frontTex.anisotropy = 4;

  // 3. Linear Bump Map (scalar: keep linear colorSpace)
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext("2d")!;
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 4) {
    bctx.fillStyle = x % 8 === 0 ? "#8c8c8c" : "#747474";
    bctx.fillRect(x, 0, 2, 256);
  }
  const bumpTex = new THREE.CanvasTexture(bumpCanvas);

  // 4. Rust Security Seal Texture
  const sealCanvas = document.createElement("canvas");
  sealCanvas.width = 512;
  sealCanvas.height = 128;
  const sctx = sealCanvas.getContext("2d")!;
  sctx.fillStyle = accentHex;
  sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = "rgba(250, 249, 246, 0.35)";
  sctx.lineWidth = 3;
  sctx.strokeRect(8, 10, 496, 108);
  sctx.fillStyle = "#FAF9F6";
  sctx.font = "700 24px monospace";
  sctx.fillText("HYPE2HAND · SEALED · VERIFIED", 38, 72);
  const sealTex = new THREE.CanvasTexture(sealCanvas);
  sealTex.colorSpace = THREE.SRGBColorSpace;
  sealTex.anisotropy = 4;

  // 5. Collector Card Foil Texture
  const cardCanvas = document.createElement("canvas");
  cardCanvas.width = 384;
  cardCanvas.height = 512;
  const cctx = cardCanvas.getContext("2d")!;
  const grad = cctx.createLinearGradient(0, 0, 384, 512);
  grad.addColorStop(0, "#242838");
  grad.addColorStop(0.5, "#2D3142");
  grad.addColorStop(1, "#182924");
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, 384, 512);

  // Metallic frame
  cctx.strokeStyle = "#E8B96A";
  cctx.lineWidth = 10;
  cctx.strokeRect(18, 18, 348, 476);
  cctx.strokeStyle = accentHex;
  cctx.lineWidth = 3;
  cctx.strokeRect(32, 32, 320, 448);

  // Geometric crest (editorial star seal)
  cctx.save();
  cctx.translate(192, 210);
  cctx.strokeStyle = "#E8B96A";
  cctx.lineWidth = 4;
  cctx.beginPath();
  cctx.arc(0, 0, 76, 0, Math.PI * 2);
  cctx.stroke();
  cctx.beginPath();
  cctx.arc(0, 0, 56, 0, Math.PI * 2);
  cctx.strokeStyle = "rgba(255, 120, 79, 0.7)";
  cctx.stroke();
  cctx.fillStyle = "#FAF9F6";
  cctx.font = "700 44px system-ui, sans-serif";
  cctx.textAlign = "center";
  cctx.fillText("H²H", 0, 14);
  cctx.restore();

  cctx.fillStyle = "#E8B96A";
  cctx.font = "700 18px monospace";
  cctx.textAlign = "center";
  cctx.fillText("COLLECTOR SERIES · #01/64", 192, 76);

  cctx.fillStyle = "#FAF9F6";
  cctx.font = "700 26px system-ui, sans-serif";
  cctx.fillText("THẺ MAY MẮN H²H", 192, 344);

  cctx.fillStyle = "#1B7F5C";
  cctx.fillRect(76, 370, 232, 42);
  cctx.fillStyle = "#FAF9F6";
  cctx.font = "700 18px monospace";
  cctx.fillText("LEGENDARY FOIL", 192, 397);

  cctx.fillStyle = "rgba(250, 249, 246, 0.72)";
  cctx.font = "500 15px monospace";
  cctx.fillText("VERIFIED · +01 AUCTION PASS", 192, 452);

  const cardTex = new THREE.CanvasTexture(cardCanvas);
  cardTex.colorSpace = THREE.SRGBColorSpace;
  cardTex.anisotropy = 4;

  // 6. Soft Radial Contact Shadow Texture
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const shctx = shadowCanvas.getContext("2d")!;
  const shGrad = shctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  shGrad.addColorStop(0, "rgba(45, 49, 66, 0.34)");
  shGrad.addColorStop(0.55, "rgba(45, 49, 66, 0.14)");
  shGrad.addColorStop(1, "rgba(45, 49, 66, 0)");
  shctx.fillStyle = shGrad;
  shctx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  return { sideTex, frontTex, bumpTex, sealTex, cardTex, shadowTex };
}

export function Blindbox3DStage({
  title = "Blindbox Vintage Curated",
  subtitle = "12 bước kiểm định · Công khai tỷ lệ",
  priceLabel = "299.000₫",
  accentHex = "#BF4520",
  rarityLabel = "Tỷ lệ Secret 3.2%",
  fallbackImage = "/h2h-hero.png",
  fallbackAlt = "Hộp Blindbox Hype2Hand niêm phong",
  compact = false,
  defaultOpen = false,
}: Blindbox3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [staticMode, setStaticMode] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [showHotspots, setShowHotspots] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);

  const openRef = useRef(isOpen);
  openRef.current = isOpen;
  const showHotspotsRef = useRef(showHotspots);
  showHotspotsRef.current = showHotspots;

  const targetRotRef = useRef({ x: 0.24, y: -0.52 });
  const currentRotRef = useRef({ x: 0.24, y: -0.52 });
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });
  const resetSignalRef = useRef(false);

  useEffect(() => {
    if (staticMode || webglFailed) return;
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
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio softbox IBL via built-in RoomEnvironment (zero network fetch)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.62;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 1.52, 5.45);
    camera.lookAt(0, 0.2, 0);

    // Warm editorial 3-point lighting rig (cheap, zero heavy shadow-map passes)
    scene.add(new THREE.HemisphereLight(0xfffaf3, 0x3b3f54, 0.9));
    const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.35);
    keyLight.position.set(4.2, 6.2, 5.2);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xd7e1f2, 0.72);
    rimLight.position.set(-4.5, 3.2, -3.8);
    scene.add(rimLight);

    const textures = createKraftTextures(title, subtitle, priceLabel, accentHex);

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
        bumpScale: 0.015,
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const kraftFrontMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.frontTex,
        bumpMap: textures.bumpTex,
        bumpScale: 0.012,
        roughness: 0.76,
        metalness: 0.05,
      })
    );
    const innerLiningMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x222636,
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd2a866,
        roughness: 0.28,
        metalness: 0.86,
      })
    );
    const sealMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.sealTex,
        roughness: 0.36,
        metalness: 0.14,
      })
    );
    const tissueMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4efe6,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    const cardFrontMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        map: textures.cardTex,
        roughness: 0.22,
        metalness: 0.34,
        clearcoat: 1.0,
        clearcoatRoughness: 0.09,
        iridescence: 0.92,
        iridescenceIOR: 1.34,
        iridescenceThicknessRange: [120, 420],
      })
    );
    const cardEdgeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe8b96a,
        roughness: 0.24,
        metalness: 0.82,
      })
    );
    const passMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1b7f5c,
        roughness: 0.28,
        metalness: 0.3,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      })
    );

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const boxGroup = new THREE.Group();
    rootGroup.add(boxGroup);

    const W = 1.84;
    const H = 1.46;
    const D = 1.84;
    const T = 0.065; // cardboard wall thickness

    // Hollow 5-sided kraft box (so opening reveals a real interior cavity!)
    const bottomMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, T, D)), kraftSideMat);
    bottomMesh.position.y = -H / 2 + T / 2;
    boxGroup.add(bottomMesh);

    // Front wall has the printed H2H label on +Z face
    const frontWallMats = [kraftSideMat, kraftSideMat, kraftSideMat, kraftSideMat, kraftFrontMat, innerLiningMat];
    const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, H, T)), frontWallMats);
    frontWall.position.z = D / 2 - T / 2;
    boxGroup.add(frontWall);

    const backWallMats = [kraftSideMat, kraftSideMat, kraftSideMat, kraftSideMat, innerLiningMat, kraftSideMat];
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W, H, T)), backWallMats);
    backWall.position.z = -D / 2 + T / 2;
    boxGroup.add(backWall);

    const leftWallMats = [innerLiningMat, kraftSideMat, kraftSideMat, kraftSideMat, kraftSideMat, kraftSideMat];
    const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(T, H, D - T * 2)), leftWallMats);
    leftWall.position.x = -W / 2 + T / 2;
    boxGroup.add(leftWall);

    const rightWallMats = [kraftSideMat, innerLiningMat, kraftSideMat, kraftSideMat, kraftSideMat, kraftSideMat];
    const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(T, H, D - T * 2)), rightWallMats);
    rightWall.position.x = W / 2 - T / 2;
    boxGroup.add(rightWall);

    // Brass corner brackets (editorial craft accent)
    const cornerGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.14, 0.11));
    const cornerPositions: [number, number, number][] = [
      [-W / 2 + 0.02, -H / 2 + 0.05, D / 2 - 0.02],
      [W / 2 - 0.02, -H / 2 + 0.05, D / 2 - 0.02],
      [-W / 2 + 0.02, -H / 2 + 0.05, -D / 2 + 0.02],
      [W / 2 - 0.02, -H / 2 + 0.05, -D / 2 + 0.02],
    ];
    for (const [cx, cy, cz] of cornerPositions) {
      const bracket = new THREE.Mesh(cornerGeo, brassMat);
      bracket.position.set(cx, cy, cz);
      boxGroup.add(bracket);
    }

    // Hinged top kraft flaps (left & right pivot outward on open)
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

    // Front security QR tape seal strip (peels smoothly as lid opens)
    const sealTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.016, D + 0.04)), sealMat);
    sealTop.position.set(0, H / 2 + T * 0.9, 0);
    boxGroup.add(sealTop);

    const sealFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.018)), sealMat);
    sealFront.position.set(0, H / 2 - 0.16, D / 2 + 0.01);
    boxGroup.add(sealFront);

    // Interior tissue cushion
    const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W - 0.22, 0.24, D - 0.22)), tissueMat);
    cushion.position.y = -0.18;
    boxGroup.add(cushion);

    // Rising Holographic Collector Card inside the box
    const cardGroup = new THREE.Group();
    cardGroup.position.set(0, 0.05, 0.04);
    const cardGeo = trackGeo(new THREE.BoxGeometry(0.84, 1.14, 0.032));
    const cardMesh = new THREE.Mesh(cardGeo, [
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
      cardEdgeMat,
      cardFrontMat,
      cardFrontMat,
    ]);
    cardGroup.add(cardMesh);

    // Emerald Free Session Pass badge tucked slightly behind/beside card
    const passMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.24, 0.026)), passMat);
    passMesh.position.set(0.36, -0.26, -0.07);
    passMesh.rotation.z = -0.16;
    cardGroup.add(passMesh);
    boxGroup.add(cardGroup);

    // Baked soft radial contact shadow + minimal architectural turntable ring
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
        opacity: 0.12,
        side: THREE.DoubleSide,
      })
    );
    const turntableRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.42, 1.445, 64)), ringMat);
    turntableRing.rotation.x = -Math.PI / 2;
    turntableRing.position.y = -H / 2 - 0.115;
    rootGroup.add(turntableRing);

    // Sizing with ResizeObserver + post-mount defensive re-measure (avoids 300x150 bug)
    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    const postMountTimer = window.setTimeout(updateSize, 80);

    // Visibility & offscreen pausing for battery/GPU stewardship
    let inViewport = true;
    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    let tabVisible = !document.hidden;
    const onVisibility = () => {
      tabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Frame-rate independent animation loop
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();
    let openProgress = openRef.current ? 1 : 0;
    let rafId = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (!inViewport || !tabVisible) {
        clock.getDelta();
        return;
      }
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (resetSignalRef.current) {
        targetRotRef.current = { x: 0.24, y: -0.52 };
        velocityRef.current = { x: 0, y: 0 };
        resetSignalRef.current = false;
      }

      // Gentle studio turntable sway when idle & motion allowed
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

      // Smooth hinged unboxing lid + rising collector card
      const targetOpen = openRef.current ? 1 : 0;
      openProgress = THREE.MathUtils.lerp(openProgress, targetOpen, reducedMotion ? 1 : 1 - Math.exp(-delta * 6.5));

      const flapAngle = openProgress * 2.02; // ~115 degrees open
      leftFlapPivot.rotation.z = flapAngle;
      rightFlapPivot.rotation.z = -flapAngle;

      // Security seal lifts & fades out cleanly when opened
      const sealVis = Math.max(0, 1 - openProgress * 3.2);
      sealTop.visible = sealVis > 0.02;
      sealFront.visible = sealVis > 0.02;
      sealTop.position.y = H / 2 + T * 0.9 + openProgress * 0.28;
      sealFront.scale.y = Math.max(0.01, sealVis);

      // Collector card glides upward out of the kraft cavity
      cardGroup.position.y = THREE.MathUtils.lerp(0.02, 1.02, openProgress);
      cardGroup.rotation.y = openProgress * (reducedMotion ? 0.14 : Math.sin(elapsed * 1.8) * 0.22);
      cardGroup.rotation.x = -openProgress * 0.08;
      cardGroup.scale.setScalar(THREE.MathUtils.lerp(0.76, 0.94, openProgress));

      // Smoothly dolly camera slightly back when lid opens so full flaps & rising card stay framed cleanly
      camera.position.y = THREE.MathUtils.lerp(1.52, 1.78, openProgress);
      camera.position.z = THREE.MathUtils.lerp(5.45, 6.45, openProgress);
      camera.lookAt(0, THREE.MathUtils.lerp(0.18, 0.42, openProgress), 0);

      // Ground contact shadow softens subtly with box hover
      const shadowScale = 1 - boxGroup.position.y * 0.4;
      shadowPlane.scale.set(shadowScale, shadowScale, 1);

      renderer.render(scene, camera);

      // Project 3D hotspot anchors directly to DOM buttons (zero React state re-renders!)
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

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(postMountTimer);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      Object.values(textures).forEach((t) => t.dispose());
      envRT.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [title, subtitle, priceLabel, accentHex, staticMode, webglFailed]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    velocityRef.current = { x: 0, y: 0 };
    setHasInteracted(true);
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
      setHasInteracted(true);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      targetRotRef.current.y += 0.3;
      setHasInteracted(true);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      targetRotRef.current.x = THREE.MathUtils.clamp(targetRotRef.current.x - 0.16, -0.42, 0.68);
      setHasInteracted(true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      targetRotRef.current.x = THREE.MathUtils.clamp(targetRotRef.current.x + 0.16, -0.42, 0.68);
      setHasInteracted(true);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setIsOpen((prev) => !prev);
      setHasInteracted(true);
    } else if (e.key.toLowerCase() === "r") {
      e.preventDefault();
      resetSignalRef.current = true;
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
      className={`relative overflow-hidden rounded-2xl border border-ink/12 bg-[radial-gradient(circle_at_50%_38%,#FFFFFF_0%,#F4F1EA_58%,#EAE5DA_100%)] select-none ${
        compact ? "aspect-[4/3]" : "aspect-[4/3] lg:aspect-[5/4]"
      }`}
    >
      {/* Top ambient studio metadata strip */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex items-center justify-between gap-2">
        <span className="inline-flex max-w-[66%] items-center gap-1.5 truncate rounded-full border border-ink/12 bg-paper/92 px-3 py-1 font-mono text-[12px] font-medium text-ink backdrop-blur-xs">
          <Sparkles size={13} aria-hidden="true" className="shrink-0 text-rust" />
          <span className="truncate">
            3D Studio <span className="hidden sm:inline">· {rarityLabel}</span>
          </span>
        </span>

        <button
          type="button"
          onClick={() => setStaticMode(true)}
          className="h2h-btn pointer-events-auto inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-ink/12 bg-paper/92 px-2.5 text-[13px] font-medium text-ink backdrop-blur-xs hover:bg-surface"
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
        aria-label={`Mô hình 3D tương tác hộp ${title}. Kéo chuột hoặc dùng phím mũi tên để xoay 360 độ, nhấn Space để mở hoặc đóng nắp hộp, nhấn R để đặt lại góc nhìn.`}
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

      {/* Subtle rotation hint before first interaction */}
      {!hasInteracted && !activeSpotInfo && (
        <p className="pointer-events-none absolute bottom-16 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ink/75 px-3 py-1 text-[12px] font-medium text-paper backdrop-blur-xs">
          Kéo để xoay 360° · Chạm nút để mở hộp
        </p>
      )}

      {/* Bottom Interactive Controls Bar */}
      <div className="absolute right-3.5 bottom-3.5 left-3.5 z-10 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setIsOpen((prev) => !prev);
            setHasInteracted(true);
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
              setHasInteracted(true);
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
              setHasInteracted(true);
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
