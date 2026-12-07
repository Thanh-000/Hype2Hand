"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowUpRight,
  EyeOff,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useLocale } from "@/lib/i18n";
import {
  HypeFoxSprite2D,
  type HypeFoxFacing,
  type HypeFoxPropItem,
  type HypeFoxState,
} from "@/components/mascot/HypeFoxSprite2D";

type BilingualText = {
  vi: string;
  en: string;
};

type AssistantActionLink = {
  href: string;
  label: BilingualText;
};

type ChatMessage = {
  id: string;
  sender: "fox" | "user";
  bilingual?: BilingualText;
  rawText?: string;
  link?: AssistantActionLink;
};

type SupportTopic = {
  id: string;
  chip: BilingualText;
  reply: BilingualText;
  link: AssistantActionLink;
};

const MINIMIZED_STORAGE_KEY = "h2h_mascot_minimized";
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const SUPPORT_TOPICS: SupportTopic[] = [
  {
    id: "blindbox",
    chip: {
      vi: "Cách mở Blindbox & tỷ lệ trúng",
      en: "How Blindbox & odds work",
    },
    reply: {
      vi: "Mỗi hộp Blindbox B2C đều công khai 100% bảng tỷ lệ hạng (Standard, Collector, Rare, Secret), đã kiểm định khử khuẩn UV 12 bước và tặng kèm 1 Vé Đấu Giá 0₫ tự động vào Ví H²H sau khi hoàn tất đơn.",
      en: "Every B2C Blindbox discloses 100% tier odds (Standard, Collector, Rare, Secret), passes 12-step UV QC, and automatically credits 1 Free 0₫ Auction Pass to your H²H Wallet.",
    },
    link: {
      href: "/blindbox",
      label: { vi: "Khám phá Blindbox ngay", en: "Explore Blindbox" },
    },
  },
  {
    id: "auctions",
    chip: {
      vi: "Hướng dẫn tham gia Đấu giá C2C",
      en: "How to join C2C Auctions",
    },
    reply: {
      vi: "Vào mục Đấu giá, bấm 'Mở phòng' để xem trước toàn bộ 4 lô tuyển chọn. Nếu bạn có Vé Đấu Giá miễn phí (nhận từ Blindbox), bạn được cọc 0₫ vào phòng ngay; tiền cọc thông thường cũng được hoàn 100% nếu bạn không thắng lô.",
      en: "Open Auctions and click 'Open Room' to preview all 4 curated lots. With a Free Auction Pass (earned from Blindbox), entry deposit is 0₫; standard deposits are 100% refunded if you don't win.",
    },
    link: {
      href: "/auctions",
      label: { vi: "Vào phòng Đấu giá C2C", en: "Browse Auction Rooms" },
    },
  },
  {
    id: "escrow",
    chip: {
      vi: "Chính sách Escrow 48h & Hoàn tiền",
      en: "48h Escrow & Refund Policy",
    },
    reply: {
      vi: "Tiền thanh toán của bạn được Hype2Hand tạm giữ an toàn trong 48 giờ kể từ lúc nhận hàng. Bạn thoải mái kiểm tra đúng tình trạng và độ xác thực trước khi tiền giải ngân cho người bán — hoặc gửi yêu cầu hoàn tiền nếu sản phẩm sai mô tả.",
      en: "Hype2Hand securely holds your payment in 48-hour Escrow after delivery so you can inspect authenticity and condition before funds release to the seller — or request a full refund if anything doesn't match.",
    },
    link: {
      href: "/policies",
      label: { vi: "Xem Chính sách Escrow 48h", en: "Read 48h Escrow Policy" },
    },
  },
  {
    id: "shipping-wallet",
    chip: {
      vi: "Phí ship & Cách nạp Ví H²H",
      en: "Shipping fees & H²H Wallet",
    },
    reply: {
      vi: "Đơn hàng trên 500.000₫ được miễn phí vận chuyển toàn quốc (dưới mức này phí chuẩn 30.000₫). Bạn có thể thanh toán bằng COD, VietQR hoặc Ví H²H — vào trang Tài khoản để nạp Ví và theo dõi số dư tức thì.",
      en: "Orders over 500,000₫ ship free nationwide (standard 30,000₫ below). You can pay via COD, VietQR, or H²H Wallet — visit your Account page to top up and track your balance anytime.",
    },
    link: {
      href: "/account",
      label: { vi: "Mở Ví H²H của tôi", en: "Open My H²H Wallet" },
    },
  },
  {
    id: "orders",
    chip: {
      vi: "Kiểm tra đơn hàng của tôi",
      en: "Check my orders",
    },
    reply: {
      vi: "Bạn có thể xem toàn bộ trạng thái đơn hàng, đếm ngược bảo vệ Escrow 48h, lịch sử phiên đấu giá và đăng bán lại đồ cũ C2C ngay trong trang Tài khoản & Ví H²H.",
      en: "You can check order statuses, active 48h Escrow countdowns, auction history, and C2C relisting tools directly inside your Account & H²H Wallet dashboard.",
    },
    link: {
      href: "/account",
      label: { vi: "Xem đơn hàng & Tài khoản", en: "View Orders & Account" },
    },
  },
];

function getRoutePropItem(pathname: string): HypeFoxPropItem {
  if (pathname.startsWith("/blindbox")) return "box";
  if (pathname.startsWith("/auctions")) return "gavel";
  return "loupe";
}

function getRouteTips(pathname: string): BilingualText[] {
  if (pathname.startsWith("/blindbox")) {
    return [
      {
        vi: "Mở hộp Blindbox có 100% tỷ lệ công khai + tặng 1 vé đấu giá 0₫ đó!",
        en: "Every Blindbox discloses 100% odds + includes 1 Free Auction Pass!",
      },
      {
        vi: "Xoay hộp 3D xem chi tiết — đơn trên 500k được miễn phí vận chuyển nha!",
        en: "Spin the 3D box to inspect — orders over 500k ship free!",
      },
    ];
  }
  if (pathname.startsWith("/auctions")) {
    return [
      {
        vi: "Bấm 'Mở phòng' để xem trước 4 lô — có vé miễn phí là cọc 0₫ luôn!",
        en: "Click 'Open Room' to preview all 4 lots — Free Pass unlocks 0₫ entry!",
      },
      {
        vi: "Cọc đấu giá giữ an toàn và hoàn 100% nếu bạn không thắng lô nha!",
        en: "Auction deposits stay safe and refund 100% if you don't win!",
      },
    ];
  }
  if (pathname.startsWith("/marketplace")) {
    return [
      {
        vi: "Mọi món đồ cũ đều qua kiểm định 12 bước & bảo vệ Escrow 48h nha!",
        en: "Every pre-loved item passes 12-step UV QC & 48h Escrow protection!",
      },
      {
        vi: "Cần HypeFox giải thích tình trạng 9/10 hay cách trả hàng không?",
        en: "Want HypeFox to explain condition grading or return protection?",
      },
    ];
  }
  if (pathname.startsWith("/checkout")) {
    return [
      {
        vi: "Đơn trên 500k miễn phí ship — cần HypeFox giải thích COD hay Ví H²H không?",
        en: "Orders over 500k ship free — need help with COD or H²H Wallet?",
      },
      {
        vi: "Thanh toán COD, VietQR hay Ví H²H đều có Escrow 48h bảo vệ bạn!",
        en: "COD, VietQR, and H²H Wallet orders are all covered by 48h Escrow!",
      },
    ];
  }
  if (pathname.startsWith("/account")) {
    return [
      {
        vi: "Xem số dư Ví H²H, Vé đấu giá 0₫ và đơn hàng của bạn ngay tại đây!",
        en: "Check your H²H Wallet balance, Free Auction Passes & orders right here!",
      },
      {
        vi: "Bạn còn có thể đăng bán lại đồ cũ C2C trực tiếp trên tài khoản này đó!",
        en: "You can also relist pre-loved C2C items right from your account!",
      },
    ];
  }
  if (pathname.startsWith("/journal")) {
    return [
      {
        vi: "Đọc mẹo săn đồ vintage, chuẩn kiểm định 12 bước & chuyện sưu tầm cùng HypeFox!",
        en: "Read vintage hunting tips, 12-step QC standards & collector stories!",
      },
    ];
  }
  if (pathname.startsWith("/policies")) {
    return [
      {
        vi: "Cần HypeFox giải thích Escrow 48h, hoàn tiền hay hóa đơn NĐ 117 không?",
        en: "Want HypeFox to explain 48h Escrow, refunds, or tax compliance?",
      },
    ];
  }
  return [
    {
      vi: "Chào bạn! Cần HypeFox gợi ý Blindbox hay cách đấu giá không?",
      en: "Hi there! Need HypeFox to suggest a Blindbox or auction tip?",
    },
    {
      vi: "Mọi món đồ cũ H²H đều qua kiểm định 12 bước & bảo vệ Escrow 48h!",
      en: "Every H²H pre-loved item passes 12-step QC & 48h Escrow protection!",
    },
    {
      vi: "Bấm vào HypeFox bất cứ lúc nào để mở hỗ trợ khách hàng nhé!",
      en: "Click HypeFox anytime to open Customer Support!",
    },
  ];
}

function normalizeForMatch(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}

function resolveLocalReply(input: string): {
  bilingual: BilingualText;
  link: AssistantActionLink;
} {
  const q = normalizeForMatch(input);

  if (
    q.includes("blindbox") ||
    q.includes("hop mu") ||
    q.includes("ty le") ||
    q.includes("odds") ||
    q.includes("box") ||
    q.includes("drop")
  ) {
    return {
      bilingual: SUPPORT_TOPICS[0].reply,
      link: SUPPORT_TOPICS[0].link,
    };
  }

  if (
    q.includes("dau gia") ||
    q.includes("auction") ||
    q.includes("bid") ||
    q.includes("coc") ||
    q.includes("ve ") ||
    q === "ve" ||
    q.includes("pass") ||
    q.includes("phong") ||
    q.includes("lot")
  ) {
    return {
      bilingual: SUPPORT_TOPICS[1].reply,
      link: SUPPORT_TOPICS[1].link,
    };
  }

  if (
    q.includes("escrow") ||
    q.includes("hoan tien") ||
    q.includes("refund") ||
    q.includes("tra hang") ||
    q.includes("bao ve") ||
    q.includes("chinh sach") ||
    q.includes("policy") ||
    q.includes("kiem dinh") ||
    q.includes("uv") ||
    q.includes("dispute")
  ) {
    return {
      bilingual: SUPPORT_TOPICS[2].reply,
      link: SUPPORT_TOPICS[2].link,
    };
  }

  if (
    q.includes("ship") ||
    q.includes("van chuyen") ||
    q.includes("phi") ||
    q.includes("giao hang") ||
    q.includes("cod") ||
    q.includes("vi") ||
    q.includes("wallet") ||
    q.includes("nap") ||
    q.includes("vietqr") ||
    q.includes("thanh toan") ||
    q.includes("payment")
  ) {
    return {
      bilingual: SUPPORT_TOPICS[3].reply,
      link: SUPPORT_TOPICS[3].link,
    };
  }

  if (
    q.includes("don hang") ||
    q.includes("order") ||
    q.includes("track") ||
    q.includes("kiem tra") ||
    q.includes("lich su") ||
    q.includes("tai khoan") ||
    q.includes("account")
  ) {
    return {
      bilingual: SUPPORT_TOPICS[4].reply,
      link: SUPPORT_TOPICS[4].link,
    };
  }

  if (
    q.includes("do cu") ||
    q.includes("marketplace") ||
    q.includes("san") ||
    q.includes("vintage") ||
    q.includes("thrift") ||
    q.includes("secondhand")
  ) {
    return {
      bilingual: {
        vi: "Sàn đồ cũ Hype2Hand tuyển chọn từng món độc bản đã qua kiểm định 12 bước (khử khuẩn UV, đo kích thước, chấm điểm tình trạng) và bảo vệ Escrow 48 giờ khi nhận hàng.",
        en: "Hype2Hand Marketplace curates one-of-one pre-loved finds verified through our 12-step UV QC & condition grading process, backed by 48-hour Escrow protection.",
      },
      link: {
        href: "/marketplace",
        label: { vi: "Xem Sàn đồ cũ", en: "Explore Marketplace" },
      },
    };
  }

  return {
    bilingual: {
      vi: "HypeFox có thể hỗ trợ bạn về Blindbox & tỷ lệ trúng, Đấu giá C2C 0₫, Escrow 48h & hoàn tiền, phí vận chuyển / Ví H²H, hoặc kiểm tra đơn hàng. Bạn hãy chọn một chủ đề bên dưới hoặc nhập từ khóa cụ thể nhé!",
      en: "HypeFox can help with Blindbox & drop odds, 0₫ C2C Auctions, 48h Escrow & refunds, shipping / H²H Wallet, or order tracking. Choose a topic below or enter a specific keyword!",
    },
    link: {
      href: "/policies",
      label: { vi: "Mở Trung tâm Hỗ trợ", en: "Open Help & Policies" },
    },
  };
}

function clamp(val: number, min: number, max: number): number {
  if (max <= min) return min;
  return val < min ? min : val > max ? max : val;
}

export function HypeFoxCompanion() {
  const pathname = usePathname() || "/";
  const { t } = useLocale();
  const isAdminRoute = pathname.startsWith("/admin");

  const [mounted, setMounted] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [facing, setFacing] = useState<HypeFoxFacing>("left");
  const [foxState, setFoxState] = useState<HypeFoxState>("walk");
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [bubbleIndex, setBubbleIndex] = useState(0);
  const [draftInput, setDraftInput] = useState("");
  const [isTalkingPulse, setIsTalkingPulse] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      sender: "fox",
      bilingual: {
        vi: "Chào bạn! Mình là HypeFox — trợ lý hỗ trợ của Hype2Hand. Bạn chọn chủ đề bên dưới hoặc đặt câu hỏi để mình hướng dẫn nhé!",
        en: "Hi there! I'm HypeFox, your Hype2Hand support companion. Choose a topic below or ask a question and I'll guide you right there!",
      },
    },
  ]);

  const walkerRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  const bubbleHoveredRef = useRef(false);
  const panelOpenRef = useRef(false);
  const minimizedRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const isTalkingPulseRef = useRef(false);
  const facingRef = useRef<HypeFoxFacing>("left");
  const foxStateRef = useRef<HypeFoxState>("walk");
  const xRef = useRef<number>(240);
  const viewportWRef = useRef<number>(1280);
  const spriteSizeRef = useRef<number>(68);
  const talkTimerRef = useRef<number>(0);

  const routeProp = useMemo(() => getRoutePropItem(pathname), [pathname]);
  const routeTips = useMemo(() => getRouteTips(pathname), [pathname]);
  const activeTip = routeTips[bubbleIndex % routeTips.length] ?? routeTips[0];

  const spriteSize = isMobile ? 58 : 68;
  spriteSizeRef.current = spriteSize;
  panelOpenRef.current = panelOpen;
  minimizedRef.current = minimized;
  reducedMotionRef.current = reducedMotion;
  isTalkingPulseRef.current = isTalkingPulse;

  const setFoxStateSynced = useCallback((next: HypeFoxState) => {
    if (foxStateRef.current !== next) {
      foxStateRef.current = next;
      setFoxState(next);
    }
  }, []);

  const setFacingSynced = useCallback((next: HypeFoxFacing) => {
    if (facingRef.current !== next) {
      facingRef.current = next;
      setFacing(next);
    }
  }, []);

  const syncDomPositions = useCallback(() => {
    const vw = viewportWRef.current;
    const size = spriteSizeRef.current;
    const margin = vw < 640 ? 12 : 20;
    const maxX = Math.max(margin, vw - size - margin);
    xRef.current = clamp(xRef.current, margin, maxX);

    if (walkerRef.current) {
      walkerRef.current.style.transform = `translate3d(${xRef.current.toFixed(2)}px, 0, 0)`;
    }

    const bubbleEl = bubbleRef.current;
    if (bubbleEl) {
      const bubbleW = bubbleEl.offsetWidth || Math.min(268, vw - 24);
      const foxCenter = xRef.current + size * 0.5;
      const bubbleX = clamp(foxCenter - bubbleW * 0.5, 12, Math.max(12, vw - bubbleW - 12));
      bubbleEl.style.transform = `translate3d(${bubbleX.toFixed(2)}px, 0, 0)`;
      if (caretRef.current) {
        const caretX = clamp(foxCenter - bubbleX - 5, 16, Math.max(16, bubbleW - 26));
        caretRef.current.style.transform = `translate3d(${caretX.toFixed(1)}px, 0, 0) rotate(45deg)`;
      }
    }
  }, []);

  // Client hydration: sessionStorage minimize state, viewport width & reduced-motion media query
  useEffect(() => {
    setMounted(true);

    try {
      if (window.sessionStorage.getItem(MINIMIZED_STORAGE_KEY) === "1") {
        setMinimized(true);
        minimizedRef.current = true;
      }
    } catch {
      // Ignore storage access errors
    }

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateReduced = () => {
      setReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
      if (mq.matches) {
        setFoxStateSynced("idle");
      }
    };
    updateReduced();
    mq.addEventListener?.("change", updateReduced);

    const updateViewport = () => {
      const vw = window.innerWidth;
      viewportWRef.current = vw;
      const mobile = vw < 640;
      setIsMobile(mobile);
      spriteSizeRef.current = mobile ? 58 : 68;
      syncDomPositions();
    };

    const initialW = window.innerWidth;
    viewportWRef.current = initialW;
    const initialMobile = initialW < 640;
    setIsMobile(initialMobile);
    spriteSizeRef.current = initialMobile ? 58 : 68;
    const margin = initialMobile ? 12 : 20;
    const maxX = Math.max(margin, initialW - spriteSizeRef.current - margin);
    xRef.current = clamp(Math.round(initialW * 0.72), margin, maxX);

    window.addEventListener("resize", updateViewport, { passive: true });
    return () => {
      mq.removeEventListener?.("change", updateReduced);
      window.removeEventListener("resize", updateViewport);
      if (talkTimerRef.current) {
        window.clearTimeout(talkTimerRef.current);
      }
    };
  }, [setFoxStateSynced, syncDomPositions]);

  // Smooth GPU-accelerated rAF roaming engine
  useEffect(() => {
    if (!mounted || isAdminRoute || minimized) return;

    syncDomPositions();

    let rafId = 0;
    let lastTs = performance.now();
    let mode: "walk" | "pause" = reducedMotionRef.current ? "pause" : "walk";
    let modeRemainingMs = reducedMotionRef.current ? 999999 : 7600;
    let pendingFlipAfterPause = false;
    let pauseCounter = 0;

    if (!reducedMotionRef.current && !panelOpenRef.current && !hoveredRef.current) {
      setFoxStateSynced("walk");
    }

    const tick = (now: number) => {
      const dtMs = Math.min(50, Math.max(0, now - lastTs));
      lastTs = now;

      if (document.hidden) {
        rafId = 0;
        return;
      }

      const frozen =
        reducedMotionRef.current ||
        panelOpenRef.current ||
        hoveredRef.current ||
        focusedRef.current ||
        minimizedRef.current;

      if (frozen) {
        if (panelOpenRef.current) {
          setFoxStateSynced(isTalkingPulseRef.current ? "talk" : "idle");
        } else if (hoveredRef.current || focusedRef.current) {
          setFoxStateSynced("wave");
        } else if (reducedMotionRef.current) {
          setFoxStateSynced("idle");
        }
        syncDomPositions();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const vw = viewportWRef.current;
      const size = spriteSizeRef.current;
      const margin = vw < 640 ? 12 : 20;
      const minX = margin;
      const maxX = Math.max(margin, vw - size - margin);
      const speedPxPerSec = vw < 640 ? 36 : 50;

      if (mode === "walk") {
        setFoxStateSynced("walk");
        const dir = facingRef.current === "right" ? 1 : -1;
        let nextX = xRef.current + dir * speedPxPerSec * (dtMs / 1000);
        modeRemainingMs -= dtMs;

        if (nextX <= minX) {
          nextX = minX;
          mode = "pause";
          modeRemainingMs = 1500;
          pendingFlipAfterPause = true;
          pauseCounter += 1;
          setFoxStateSynced("wave");
        } else if (nextX >= maxX) {
          nextX = maxX;
          mode = "pause";
          modeRemainingMs = 1500;
          pendingFlipAfterPause = true;
          pauseCounter += 1;
          setFoxStateSynced("wave");
        } else if (modeRemainingMs <= 0) {
          mode = "pause";
          modeRemainingMs = 2200;
          pauseCounter += 1;
          pendingFlipAfterPause = pauseCounter % 3 === 0;
          setFoxStateSynced(pauseCounter % 2 === 0 ? "wave" : "idle");
        }

        xRef.current = nextX;
      } else {
        modeRemainingMs -= dtMs;
        if (modeRemainingMs <= 0) {
          if (pendingFlipAfterPause) {
            setFacingSynced(facingRef.current === "right" ? "left" : "right");
            pendingFlipAfterPause = false;
          }
          mode = "walk";
          modeRemainingMs = 6800 + (pauseCounter % 3) * 1100;
          setFoxStateSynced("walk");
        }
      }

      syncDomPositions();
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !rafId) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (!document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [
    mounted,
    isAdminRoute,
    minimized,
    setFacingSynced,
    setFoxStateSynced,
    syncDomPositions,
  ]);

  // Re-align speech bubble synchronously before paint whenever it appears or updates
  useIsomorphicLayoutEffect(() => {
    if (!bubbleVisible) return;
    syncDomPositions();
  }, [bubbleVisible, bubbleIndex, pathname, syncDomPositions]);

  // Periodic context-aware friendly speech bubble scheduler (every ~14s, auto-hides ~6.5s)
  useEffect(() => {
    if (!mounted || isAdminRoute || minimized || panelOpen) {
      setBubbleVisible(false);
      return;
    }

    setBubbleIndex(0);
    setBubbleVisible(false);

    let showTimer = 0;
    let hideTimer = 0;
    let cancelled = false;

    const scheduleCycle = (delayMs: number, stepIndex: number) => {
      showTimer = window.setTimeout(() => {
        if (cancelled || panelOpenRef.current || minimizedRef.current) return;
        setBubbleIndex(stepIndex);
        setBubbleVisible(true);

        const scheduleHide = (waitMs: number) => {
          hideTimer = window.setTimeout(() => {
            if (cancelled) return;
            if (bubbleHoveredRef.current) {
              scheduleHide(2200);
              return;
            }
            setBubbleVisible(false);
            scheduleCycle(14500, stepIndex + 1);
          }, waitMs);
        };

        scheduleHide(6500);
      }, delayMs);
    };

    // Pop the first gentle contextual greeting shortly after route load
    scheduleCycle(2100, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [mounted, isAdminRoute, minimized, panelOpen, pathname]);

  // Close assistant panel on Escape key
  useEffect(() => {
    if (!panelOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPanelOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [panelOpen]);

  // Scroll message thread smoothly on new messages
  useEffect(() => {
    if (!panelOpen) return;
    threadEndRef.current?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  }, [messages, panelOpen, reducedMotion]);

  const pulseTalking = useCallback(() => {
    setIsTalkingPulse(true);
    if (talkTimerRef.current) {
      window.clearTimeout(talkTimerRef.current);
    }
    talkTimerRef.current = window.setTimeout(() => {
      setIsTalkingPulse(false);
    }, 1100);
  }, []);

  const handleMinimize = useCallback(() => {
    setPanelOpen(false);
    setBubbleVisible(false);
    setMinimized(true);
    minimizedRef.current = true;
    try {
      window.sessionStorage.setItem(MINIMIZED_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleWake = useCallback(() => {
    setMinimized(false);
    minimizedRef.current = false;
    try {
      window.sessionStorage.setItem(MINIMIZED_STORAGE_KEY, "0");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const openAssistantPanel = useCallback(() => {
    setBubbleVisible(false);
    setPanelOpen(true);
    pulseTalking();
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [pulseTalking]);

  const toggleAssistantPanel = useCallback(() => {
    setBubbleVisible(false);
    setPanelOpen((prev) => {
      const next = !prev;
      if (next) pulseTalking();
      return next;
    });
  }, [pulseTalking]);

  const handleSelectTopic = useCallback(
    (topic: SupportTopic) => {
      const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `u-${stamp}`,
          sender: "user",
          bilingual: topic.chip,
        },
        {
          id: `f-${stamp}`,
          sender: "fox",
          bilingual: topic.reply,
          link: topic.link,
        },
      ]);
      pulseTalking();
    },
    [pulseTalking]
  );

  const handleSendInput = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmed = draftInput.trim();
      if (!trimmed) return;

      const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const matched = resolveLocalReply(trimmed);

      setMessages((prev) => [
        ...prev,
        {
          id: `u-${stamp}`,
          sender: "user",
          rawText: trimmed,
        },
        {
          id: `f-${stamp}`,
          sender: "fox",
          bilingual: matched.bilingual,
          link: matched.link,
        },
      ]);
      setDraftInput("");
      pulseTalking();
    },
    [draftInput, pulseTalking]
  );

  if (!mounted || isAdminRoute) {
    return null;
  }

  return (
    <div data-no-translate="true">
      {/* Minimized Unobtrusive Wake Pill */}
      {minimized ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+70px)] z-30 flex justify-end px-3 md:bottom-4 md:px-5">
          <button
            type="button"
            data-cursor="mascot"
            data-hypefox-wake="true"
            onClick={handleWake}
            aria-label={t("Gọi lại linh vật HypeFox", "Wake HypeFox companion")}
            className="h2h-btn pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-surface/92 py-1 pr-3 pl-1.5 text-xs font-semibold text-ink shadow-lg backdrop-blur-md hover:border-rust/50 hover:bg-surface"
          >
            <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-sand">
              <HypeFoxSprite2D state="sleep" facing="right" propItem="none" size={26} />
            </span>
            <span>{t("Gọi HypeFox", "Wake HypeFox")}</span>
          </button>
        </div>
      ) : (
        /* Full-Width Click-Through Bottom Roaming Rail (pointer-events-none!) */
        <div
          className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+68px)] z-30 h-0 overflow-visible md:bottom-3"
        >
          {/* Context-aware Floating Speech Bubble (clamped strictly inside viewport) */}
          {bubbleVisible && !panelOpen && activeTip && (
            <div
              ref={bubbleRef}
              data-hypefox-bubble="true"
              onMouseEnter={() => {
                bubbleHoveredRef.current = true;
              }}
              onMouseLeave={() => {
                bubbleHoveredRef.current = false;
              }}
              style={{
                willChange: "transform",
                bottom: `${spriteSize + 8}px`,
              }}
              className="pointer-events-auto absolute left-0 w-[min(272px,calc(100vw-24px))] rounded-2xl border border-ink/15 bg-surface/95 px-3.5 py-2.5 text-xs leading-relaxed text-ink shadow-xl backdrop-blur-md transition-opacity duration-200"
            >
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  data-cursor="mascot"
                  onClick={openAssistantPanel}
                  className="min-w-0 flex-1 text-left font-medium text-ink hover:text-rust"
                >
                  <span className="mb-0.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-wide text-rust uppercase">
                    <Sparkles className="size-3" aria-hidden="true" />
                    HypeFox
                  </span>
                  <span className="block">{t(activeTip.vi, activeTip.en)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBubbleVisible(false)}
                  aria-label={t("Ẩn bong bóng gợi ý", "Dismiss suggestion bubble")}
                  className="grid size-6 shrink-0 place-items-center rounded-full text-muted hover:bg-sand hover:text-ink"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
              <span
                ref={caretRef}
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 left-0 size-2.5 border-r border-b border-ink/15 bg-surface/95"
              />
            </div>
          )}

          {/* Roaming Articulated 2D HypeFox Character */}
          <div
            ref={walkerRef}
            data-hypefox-walker="true"
            style={{
              willChange: "transform",
              width: spriteSize,
              height: spriteSize,
            }}
            onMouseEnter={() => {
              hoveredRef.current = true;
            }}
            onMouseLeave={() => {
              hoveredRef.current = false;
            }}
            onFocus={() => {
              focusedRef.current = true;
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                focusedRef.current = false;
              }
            }}
            className="group pointer-events-auto absolute bottom-0 left-0"
          >
            <button
              type="button"
              data-cursor="mascot"
              data-hypefox-trigger="true"
              onClick={toggleAssistantPanel}
              aria-expanded={panelOpen}
              aria-controls="hypefox-cskh-panel"
              aria-label={t(
                "Mở trợ lý CSKH HypeFox",
                "Open HypeFox Support Assistant"
              )}
              title={t(
                "HypeFox · Nhấn để mở trợ lý hỗ trợ",
                "HypeFox · Click to open Support Assistant"
              )}
              className="relative grid size-full place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust"
            >
              <HypeFoxSprite2D
                state={panelOpen ? (isTalkingPulse ? "talk" : "idle") : foxState}
                facing={facing}
                propItem={routeProp}
                size={spriteSize}
                className="drop-shadow-[0_4px_10px_rgba(45,49,66,0.2)] transition-transform duration-200 group-hover:scale-105"
              />
              {!panelOpen && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-0.5 right-0 grid size-5 place-items-center rounded-full border border-surface bg-rust text-paper shadow-sm"
                >
                  <MessageCircle className="size-2.5" />
                </span>
              )}
            </button>

            {/* Quick Hide Micro-Button on hover/focus */}
            {!panelOpen && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleMinimize();
                }}
                aria-label={t("Thu gọn linh vật HypeFox", "Hide HypeFox mascot")}
                title={t("Thu gọn linh vật", "Hide mascot")}
                className="absolute -top-1 -left-1 grid size-5 place-items-center rounded-full border border-ink/15 bg-surface/95 text-muted opacity-0 shadow-xs transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-sand hover:text-ink"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Interactive CSKH Assistant UI Panel (z-40, safely below CartDrawer/AuthDialog z-50) */}
      {panelOpen && !minimized && (
        <section
          id="hypefox-cskh-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="hypefox-panel-title"
          data-hypefox-panel="true"
          className="pointer-events-auto fixed right-2 bottom-[calc(env(safe-area-inset-bottom)+72px)] left-2 z-40 flex max-h-[min(520px,calc(100dvh-148px))] flex-col overflow-hidden rounded-2xl border border-ink/15 bg-surface/95 text-ink shadow-2xl backdrop-blur-xl sm:right-4 sm:left-auto sm:w-[376px] md:right-5 md:bottom-[86px] md:w-[392px] md:max-h-[min(560px,calc(100dvh-124px))]"
        >
          {/* Panel Header */}
          <div className="flex items-center justify-between gap-2.5 border-b border-ink/12 bg-sand/75 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-ink/12 bg-paper shadow-xs">
                <HypeFoxSprite2D
                  state={isTalkingPulse ? "talk" : "wave"}
                  facing="right"
                  propItem={routeProp}
                  size={42}
                  includeStyles={false}
                />
              </div>
              <div className="min-w-0">
                <h2
                  id="hypefox-panel-title"
                  className="truncate font-display text-sm font-semibold tracking-tight text-ink sm:text-[15px]"
                >
                  {t("HypeFox · Trợ lý CSKH", "HypeFox · Support Assistant")}
                </h2>
                <p className="mt-0.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-verified-soft px-2 py-0.5 text-[11px] font-medium text-verified-ink">
                  <span className="size-1.5 shrink-0 rounded-full bg-verified" aria-hidden="true" />
                  <span className="truncate">
                    {t("Trực tuyến · Sẵn sàng hỗ trợ", "Online · Ready to help")}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleMinimize}
                aria-label={t("Thu gọn / Ẩn linh vật", "Minimize / Hide mascot")}
                title={t("Thu gọn / Ẩn linh vật", "Minimize / Hide mascot")}
                className="h2h-btn grid size-8 place-items-center rounded-lg border border-ink/12 bg-surface/80 text-muted hover:border-ink/25 hover:text-ink"
              >
                <EyeOff className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label={t("Đóng bảng trợ lý", "Close assistant panel")}
                title={t("Đóng", "Close")}
                className="h2h-btn grid size-8 place-items-center rounded-lg border border-ink/12 bg-surface/80 text-ink hover:border-rust/40 hover:bg-sand"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Message Thread */}
          <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
            {messages.map((msg) => {
              const isUser = msg.sender === "user";
              const body = msg.bilingual ? t(msg.bilingual.vi, msg.bilingual.en) : msg.rawText ?? "";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                      isUser
                        ? "rounded-br-sm bg-rust text-paper"
                        : "rounded-bl-sm border border-ink/12 bg-paper text-ink"
                    }`}
                  >
                    <p className="break-words">{body}</p>

                    {msg.link && (
                      <Link
                        href={msg.link.href}
                        data-cursor={
                          msg.link.href.startsWith("/auctions")
                            ? "gavel"
                            : msg.link.href.startsWith("/blindbox")
                              ? "mascot"
                              : undefined
                        }
                        onClick={() => {
                          if (isMobile) setPanelOpen(false);
                        }}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg border border-rust/30 bg-sand/85 px-2.5 py-1 text-xs font-semibold text-rust transition-colors hover:border-rust hover:bg-sand"
                      >
                        <span>{t(msg.link.label.vi, msg.link.label.en)}</span>
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={threadEndRef} />
          </div>

          {/* 5 Interactive Topic Chips */}
          <div className="border-t border-ink/10 bg-sand/45 px-3.5 py-2.5">
            <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
              {t("Chủ đề phổ biến", "Popular topics")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUPPORT_TOPICS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  data-hypefox-chip={topic.id}
                  onClick={() => handleSelectTopic(topic)}
                  className="h2h-btn rounded-full border border-ink/15 bg-surface px-2.5 py-1 text-left text-xs font-medium text-ink hover:border-rust/50 hover:bg-sand hover:text-rust"
                >
                  {t(topic.chip.vi, topic.chip.en)}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Input + Minimize Footer */}
          <form
            onSubmit={handleSendInput}
            className="border-t border-ink/12 bg-surface px-3 py-2.5"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="hypefox-chat-input" className="sr-only">
                {t("Nhập câu hỏi cho HypeFox", "Type a question for HypeFox")}
              </label>
              <input
                ref={inputRef}
                id="hypefox-chat-input"
                type="text"
                value={draftInput}
                onChange={(event) => setDraftInput(event.target.value)}
                placeholder={t(
                  "Hỏi về Blindbox, đấu giá, phí ship, Ví H²H...",
                  "Ask about Blindbox, auctions, shipping, Wallet..."
                )}
                className="min-h-10 min-w-0 flex-1 rounded-xl border border-ink/20 bg-paper px-3 text-sm text-ink placeholder:text-muted focus:border-rust focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draftInput.trim()}
                aria-label={t("Gửi câu hỏi", "Send question")}
                className="h2h-btn grid size-10 shrink-0 place-items-center rounded-xl bg-rust text-paper hover:bg-rust-hover disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Send className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted">
              <span className="truncate">
                {t("Hỗ trợ khách hàng Hype2Hand · Escrow 48h", "Hype2Hand Support · 48h Escrow")}
              </span>
              <button
                type="button"
                onClick={handleMinimize}
                className="shrink-0 font-medium text-muted underline-offset-2 hover:text-rust hover:underline"
              >
                {t("Ẩn linh vật", "Hide mascot")}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
