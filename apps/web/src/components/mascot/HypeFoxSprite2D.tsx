"use client";

import { useId } from "react";

export type HypeFoxState = "walk" | "idle" | "wave" | "talk" | "sleep";
export type HypeFoxFacing = "left" | "right";
export type HypeFoxPropItem = "box" | "gavel" | "loupe" | "none";

export interface HypeFoxSprite2DProps {
  state?: HypeFoxState;
  facing?: HypeFoxFacing;
  propItem?: HypeFoxPropItem;
  size?: number;
  className?: string;
  includeStyles?: boolean;
}

const SPRITE_KEYFRAMES_CSS = `
@keyframes h2h-fox-walk-bob {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-1.2deg); }
  25% { transform: translate3d(0, -4.5px, 0) rotate(1.4deg); }
  50% { transform: translate3d(0, 0px, 0) rotate(1.2deg); }
  75% { transform: translate3d(0, -4.5px, 0) rotate(-1.4deg); }
}
@keyframes h2h-fox-idle-breathe {
  0%, 100% { transform: translate3d(0, 0px, 0) scaleY(1); }
  50% { transform: translate3d(0, -2px, 0) scaleY(1.018); }
}
@keyframes h2h-fox-talk-bob {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(0deg); }
  35% { transform: translate3d(0, -3px, 0) rotate(-1.8deg); }
  70% { transform: translate3d(0, -1px, 0) rotate(1.6deg); }
}
@keyframes h2h-fox-sleep-breathe {
  0%, 100% { transform: translate3d(0, 2px, 0) scaleY(0.985); }
  50% { transform: translate3d(0, 0.5px, 0) scaleY(1.015); }
}
@keyframes h2h-fox-tail-wag {
  0%, 100% { transform: rotate(-9deg); }
  50% { transform: rotate(12deg); }
}
@keyframes h2h-fox-tail-wag-fast {
  0%, 100% { transform: rotate(-14deg); }
  50% { transform: rotate(16deg); }
}
@keyframes h2h-fox-ear-twitch {
  0%, 84%, 100% { transform: rotate(0deg); }
  88% { transform: rotate(7deg); }
  92% { transform: rotate(-3deg); }
  96% { transform: rotate(4deg); }
}
@keyframes h2h-fox-blink {
  0%, 44%, 48%, 92%, 96%, 100% { transform: scaleY(1); }
  46%, 94% { transform: scaleY(0.08); }
}
@keyframes h2h-fox-leg-front {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-18deg); }
  25% { transform: translate3d(0, -2.5px, 0) rotate(0deg); }
  50% { transform: translate3d(0, 0px, 0) rotate(18deg); }
  75% { transform: translate3d(0, 0.5px, 0) rotate(0deg); }
}
@keyframes h2h-fox-leg-back {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(18deg); }
  25% { transform: translate3d(0, 0.5px, 0) rotate(0deg); }
  50% { transform: translate3d(0, 0px, 0) rotate(-18deg); }
  75% { transform: translate3d(0, -2.5px, 0) rotate(0deg); }
}
@keyframes h2h-fox-arm-walk {
  0%, 100% { transform: rotate(11deg); }
  50% { transform: rotate(-11deg); }
}
@keyframes h2h-fox-arm-wave {
  0%, 100% { transform: rotate(-28deg); }
  50% { transform: rotate(18deg); }
}
@keyframes h2h-fox-prop-bob {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-4deg); }
  50% { transform: translate3d(0, -2px, 0) rotate(5deg); }
}
@keyframes h2h-fox-talk-mouth {
  0%, 100% { transform: scaleY(0.45); opacity: 0.7; }
  50% { transform: scaleY(1.1); opacity: 1; }
}
@keyframes h2h-fox-shadow-walk {
  0%, 100% { transform: scaleX(1); opacity: 0.24; }
  25%, 75% { transform: scaleX(0.84); opacity: 0.16; }
  50% { transform: scaleX(1); opacity: 0.24; }
}
@keyframes h2h-fox-zzz {
  0% { transform: translate3d(0, 4px, 0) scale(0.75); opacity: 0; }
  30% { opacity: 0.95; }
  100% { transform: translate3d(6px, -11px, 0) scale(1.08); opacity: 0; }
}

.h2h-fox-root {
  display: inline-block;
  line-height: 0;
  user-select: none;
  -webkit-user-select: none;
}
.h2h-fox-flip {
  transform-origin: 60px 60px;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
.h2h-fox-flip[data-facing="left"] {
  transform: scaleX(-1);
}
.h2h-fox-body {
  transform-origin: 60px 92px;
  will-change: transform;
}
.h2h-fox-root[data-state="walk"] .h2h-fox-body {
  animation: h2h-fox-walk-bob 520ms ease-in-out infinite;
}
.h2h-fox-root[data-state="idle"] .h2h-fox-body {
  animation: h2h-fox-idle-breathe 2.6s ease-in-out infinite;
}
.h2h-fox-root[data-state="wave"] .h2h-fox-body {
  animation: h2h-fox-idle-breathe 1.6s ease-in-out infinite;
}
.h2h-fox-root[data-state="talk"] .h2h-fox-body {
  animation: h2h-fox-talk-bob 820ms ease-in-out infinite;
}
.h2h-fox-root[data-state="sleep"] .h2h-fox-body {
  animation: h2h-fox-sleep-breathe 3.1s ease-in-out infinite;
}

.h2h-fox-tail {
  transform-origin: 36px 86px;
  animation: h2h-fox-tail-wag 1.9s ease-in-out infinite;
}
.h2h-fox-root[data-state="walk"] .h2h-fox-tail,
.h2h-fox-root[data-state="wave"] .h2h-fox-tail {
  animation: h2h-fox-tail-wag-fast 780ms ease-in-out infinite;
}
.h2h-fox-root[data-state="sleep"] .h2h-fox-tail {
  animation: h2h-fox-tail-wag 4.2s ease-in-out infinite;
}

.h2h-fox-ear-front {
  transform-origin: 76px 34px;
  animation: h2h-fox-ear-twitch 5.4s ease-in-out infinite;
}
.h2h-fox-eyes {
  transform-origin: 65px 54px;
  animation: h2h-fox-blink 4.3s ease-in-out infinite;
}

.h2h-fox-leg-front {
  transform-origin: 66px 95px;
}
.h2h-fox-leg-back {
  transform-origin: 50px 95px;
}
.h2h-fox-root[data-state="walk"] .h2h-fox-leg-front {
  animation: h2h-fox-leg-front 520ms ease-in-out infinite;
}
.h2h-fox-root[data-state="walk"] .h2h-fox-leg-back {
  animation: h2h-fox-leg-back 520ms ease-in-out infinite;
}

.h2h-fox-arm-front {
  transform-origin: 74px 77px;
}
.h2h-fox-root[data-state="walk"] .h2h-fox-arm-front {
  animation: h2h-fox-arm-walk 520ms ease-in-out infinite;
}
.h2h-fox-root[data-state="wave"] .h2h-fox-arm-front {
  animation: h2h-fox-arm-wave 480ms ease-in-out infinite;
}
.h2h-fox-root[data-state="talk"] .h2h-fox-arm-front {
  animation: h2h-fox-prop-bob 900ms ease-in-out infinite;
}

.h2h-fox-prop {
  transform-origin: 84px 82px;
  animation: h2h-fox-prop-bob 1.8s ease-in-out infinite;
}
.h2h-fox-root[data-state="sleep"] .h2h-fox-prop {
  animation: none;
}

.h2h-fox-talk-mouth {
  transform-origin: 66px 65px;
  animation: h2h-fox-talk-mouth 360ms ease-in-out infinite;
}

.h2h-fox-shadow {
  transform-origin: 58px 113px;
}
.h2h-fox-root[data-state="walk"] .h2h-fox-shadow {
  animation: h2h-fox-shadow-walk 520ms ease-in-out infinite;
}

.h2h-fox-z1 {
  animation: h2h-fox-zzz 2.4s ease-out infinite;
}
.h2h-fox-z2 {
  animation: h2h-fox-zzz 2.4s ease-out 1.15s infinite;
}

@media (prefers-reduced-motion: reduce) {
  .h2h-fox-flip {
    transition: none;
  }
  .h2h-fox-body,
  .h2h-fox-tail,
  .h2h-fox-ear-front,
  .h2h-fox-eyes,
  .h2h-fox-leg-front,
  .h2h-fox-leg-back,
  .h2h-fox-arm-front,
  .h2h-fox-prop,
  .h2h-fox-talk-mouth,
  .h2h-fox-shadow,
  .h2h-fox-z1,
  .h2h-fox-z2 {
    animation: none !important;
  }
}
`;

export function HypeFoxSprite2D({
  state = "idle",
  facing = "right",
  propItem = "loupe",
  size = 68,
  className = "",
  includeStyles = true,
}: HypeFoxSprite2DProps) {
  const uid = useId().replace(/:/g, "");
  const furGradId = `h2h-fur-${uid}`;
  const tailGradId = `h2h-tail-${uid}`;
  const beanieGradId = `h2h-beanie-${uid}`;
  const vestGradId = `h2h-vest-${uid}`;
  const lensGradId = `h2h-lens-${uid}`;
  const goldGradId = `h2h-gold-${uid}`;

  const showProp = propItem !== "none" && state !== "sleep";
  const isWavingWithoutProp = state === "wave" && propItem === "none";

  return (
    <span
      className={`h2h-fox-root ${className}`}
      data-state={state}
      style={{ width: size, height: size }}
    >
      {includeStyles && <style>{SPRITE_KEYFRAMES_CSS}</style>}
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
        style={{ overflow: "visible" }}
      >
        <defs>
          <linearGradient id={furGradId} x1="25%" y1="10%" x2="78%" y2="95%">
            <stop offset="0%" stopColor="#F29152" />
            <stop offset="52%" stopColor="#E6753B" />
            <stop offset="100%" stopColor="#D45B26" />
          </linearGradient>
          <linearGradient id={tailGradId} x1="15%" y1="12%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#EC7F42" />
            <stop offset="68%" stopColor="#D85F2A" />
            <stop offset="100%" stopColor="#B8491C" />
          </linearGradient>
          <linearGradient id={beanieGradId} x1="20%" y1="5%" x2="82%" y2="95%">
            <stop offset="0%" stopColor="#D6582D" />
            <stop offset="58%" stopColor="#BF4520" />
            <stop offset="100%" stopColor="#993213" />
          </linearGradient>
          <linearGradient id={vestGradId} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#9B9E70" />
            <stop offset="58%" stopColor="#8D8F63" />
            <stop offset="100%" stopColor="#72744D" />
          </linearGradient>
          <linearGradient id={lensGradId} x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="50%" stopColor="#E4F4FA" />
            <stop offset="100%" stopColor="#C8E3EE" />
          </linearGradient>
          <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F6D574" />
            <stop offset="55%" stopColor="#DDA83B" />
            <stop offset="100%" stopColor="#B57E1D" />
          </linearGradient>
        </defs>

        {/* Ground contact shadow */}
        <ellipse
          cx="58"
          cy="113"
          rx="25"
          ry="4.8"
          fill="#2D1A12"
          opacity="0.22"
          className="h2h-fox-shadow"
        />

        {/* Flip container so sprite faces direction of motion */}
        <g className="h2h-fox-flip" data-facing={facing}>
          <g className="h2h-fox-body">
            {/* Fluffy cream-tipped wagging tail behind body */}
            <g className="h2h-fox-tail">
              <path
                d="M39 87 C22 93, 9 81, 10 64 C11 52, 20 45, 29 45 C25 53, 25 63, 33 70 C38 75, 42 79, 43 85 Z"
                fill={`url(#${tailGradId})`}
                stroke="#4A2516"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Cream jagged fluffy tip */}
              <path
                d="M11.6 62 C13 51.5, 21 46, 28.2 46.2 C25.2 52.2, 24.4 58.2, 26.8 63.2 L22.2 60.5 L19.4 64.8 L16.2 60.8 Z"
                fill="#FFF3E2"
              />
              <path
                d="M12.2 61.5 L16.2 60.8 L19.4 64.8 L22.2 60.5 L26.5 63"
                stroke="#D45B26"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.55"
              />
            </g>

            {/* Back leg */}
            <g className="h2h-fox-leg-back">
              <path
                d="M46 92 C45 99, 45 104, 47 107.5 C49 110.5, 56 110.5, 57.5 107.5 C59 104.5, 57.5 98, 56.5 92 Z"
                fill="#D85F2A"
                stroke="#4A2516"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Cocoa-brown dipped paw */}
              <path
                d="M45.8 102.5 C46.4 107.8, 49.5 110.2, 53 110.2 C56.2 110.2, 58 107.6, 58 103.5 C55 101.6, 49 101.4, 45.8 102.5 Z"
                fill="#6B3720"
                stroke="#4A2516"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>

            {/* Front leg */}
            <g className="h2h-fox-leg-front">
              <path
                d="M61 92 C60.5 99, 60.5 104.5, 62.5 108 C64.5 111, 71.5 111, 73 108 C74.5 105, 73 98.5, 72 92 Z"
                fill={`url(#${furGradId})`}
                stroke="#4A2516"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Cocoa-brown dipped paw */}
              <path
                d="M61.2 103 C61.8 108.4, 64.8 110.8, 68.4 110.8 C71.6 110.8, 73.5 108.2, 73.5 104 C70.5 102.2, 64.5 102, 61.2 103 Z"
                fill="#6B3720"
                stroke="#4A2516"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>

            {/* Back arm (subtle support sleeve) */}
            <path
              d="M44 74 C38 77, 36 83, 39 87 C41.5 90, 46 89, 48 85"
              fill="#FAF6EE"
              stroke="#4A2516"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <ellipse
              cx="42.5"
              cy="87"
              rx="4.4"
              ry="3.6"
              fill="#6B3720"
              stroke="#4A2516"
              strokeWidth="2.2"
            />

            {/* Torso: white tee + olive-khaki utility pocket vest */}
            <g>
              {/* White tee base */}
              <path
                d="M45 72 C42 80, 42 90, 46 95.5 C53 98, 67 98, 74 95.5 C77 90, 77 80, 74 72 Z"
                fill="#FAF6EE"
                stroke="#4A2516"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Tee collar rim */}
              <path
                d="M52 72.5 C56 77, 65 77, 69 72.5"
                stroke="#D8CEBE"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Cream belly peek below tee */}
              <path
                d="M51 94.5 C56 97.5, 64 97.5, 69 94.5"
                fill="#FFF3E2"
              />

              {/* Olive-khaki utility vest (left & right front panels) */}
              <path
                d="M45 72.2 L55.5 72.5 L55.5 95.2 C51 95.2, 46.5 94.2, 43.8 92.2 C42.6 86.2, 43 78.2, 45 72.2 Z"
                fill={`url(#${vestGradId})`}
                stroke="#4A2516"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path
                d="M74 72.2 L64.8 72.5 L64.8 95.2 C69.2 95.2, 73 94.2, 75.2 92.2 C76.6 86.2, 76.2 78.2, 74 72.2 Z"
                fill={`url(#${vestGradId})`}
                stroke="#4A2516"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {/* Vest chest pocket flaps + buttons */}
              <rect
                x="45.6"
                y="81.2"
                width="7.8"
                height="6.4"
                rx="1.6"
                fill="#A3A678"
                stroke="#4A2516"
                strokeWidth="1.5"
              />
              <path
                d="M45.6 83.2 L49.5 85 L53.4 83.2"
                stroke="#4A2516"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <circle cx="49.5" cy="85.8" r="0.95" fill="#4A2516" />

              <rect
                x="67.2"
                y="81.2"
                width="7.8"
                height="6.4"
                rx="1.6"
                fill="#A3A678"
                stroke="#4A2516"
                strokeWidth="1.5"
              />
              <path
                d="M67.2 83.2 L71.1 85 L75 83.2"
                stroke="#4A2516"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <circle cx="71.1" cy="85.8" r="0.95" fill="#4A2516" />
            </g>

            {/* ================= HEAD GROUP ================= */}
            <g>
              {/* Back ear (left, partially framed by tilted beanie) */}
              <path
                d="M43 38 C32 28, 28 14, 35 11 C43 10, 53 20, 56 32 Z"
                fill={`url(#${furGradId})`}
                stroke="#4A2516"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path
                d="M42.5 34.5 C36 27, 34 18, 37.2 15.8 C42.4 15.6, 48.2 22.5, 50.2 31 L46.2 30.2 L45.2 34 Z"
                fill="#FFF3E2"
              />

              {/* Front ear (right, perked with subtle twitch) */}
              <g className="h2h-fox-ear-front">
                <path
                  d="M72 32 C76 19, 86 10, 93 12 C98 16, 94 31, 84 40 Z"
                  fill={`url(#${furGradId})`}
                  stroke="#4A2516"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M75.5 31.8 C78.5 22.5, 85 16.5, 89.2 17.5 C91.8 20.5, 89.4 29.2, 82.8 35.8 L81.2 32 L78 33.4 Z"
                  fill="#FFF3E2"
                />
              </g>

              {/* Main chibi fox head with spiky side cheek tufts */}
              <path
                d="M61 24 C77 24, 88 34, 89 48 C91.5 51, 93.8 53.5, 91.5 56 C89.5 58, 87 58.2, 88.5 60.8 C85 65.5, 76.5 72.5, 62 72.8 C47.5 72.8, 37.8 66.2, 34.4 61 C36.2 58.4, 33.5 58, 31.4 55.6 C29.4 53.2, 32.2 50.6, 34.5 47.6 C36 34, 46 24, 61 24 Z"
                fill={`url(#${furGradId})`}
                stroke="#4A2516"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />

              {/* Cream lower muzzle & fluffy cheeks */}
              <path
                d="M35.2 59.8 C41.5 54.5, 49.5 56.5, 56 59.5 C61 61.5, 67.5 61.5, 72.5 59.2 C78.5 56, 85 55, 88.5 60 C84.8 66.2, 76.2 72.4, 62 72.6 C48.2 72.6, 39.2 66.8, 35.2 59.8 Z"
                fill="#FFF3E2"
              />
              {/* Soft warm chin shading */}
              <path
                d="M45 68.5 C54 72.4, 70 72.4, 79 68 C73.5 71.8, 67.5 72.6, 62 72.6 C55.5 72.6, 49.8 71.2, 45 68.5 Z"
                fill="#F3DAC0"
              />
              {/* Head bottom contour re-stroke for crisp linework */}
              <path
                d="M34.4 61 C38 66.8, 47.5 72.8, 62 72.8 C76.5 72.6, 85 65.5, 88.5 60.8"
                stroke="#4A2516"
                strokeWidth="2.6"
                strokeLinecap="round"
                fill="none"
              />

              {/* Folded Rust-Knit Beanie (tilted casually like card-normal.jpg) */}
              <g transform="translate(56, 26) rotate(-17)">
                {/* Knit dome crown */}
                <path
                  d="M-21 2 C-19 -14, -7 -21, 5 -19 C15 -17, 21 -8, 22 3 Z"
                  fill={`url(#${beanieGradId})`}
                  stroke="#4A2516"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                {/* Crown knit lines */}
                <path
                  d="M-12 -1 C-10 -10, -4 -15, 2 -17.5 M-2 0 C-1 -9, 3 -15, 8 -17 M9 1 C10 -7, 13 -12, 16 -13.5"
                  stroke="#7D250E"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.72"
                />
                {/* Folded ribbed cuff */}
                <rect
                  x="-23.5"
                  y="-1.5"
                  width="47"
                  height="11.5"
                  rx="5.4"
                  fill="#BF4520"
                  stroke="#4A2516"
                  strokeWidth="2.5"
                />
                {/* Ribbed cuff stitch lines */}
                <path
                  d="M-17 0 V9 M-10.5 -0.6 V9.2 M-4 -0.8 V9.4 M2.5 -0.8 V9.4 M9 -0.6 V9.2 M15.5 0 V9"
                  stroke="#7B230C"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.82"
                />
                {/* Subtle yarn highlight along cuff top */}
                <path
                  d="M-18 1.2 H18"
                  stroke="#E3774B"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  opacity="0.55"
                />
              </g>

              {/* Cute spiky orange hair tuft peeking under beanie */}
              <path
                d="M57 29.5 C59.5 34.5, 62 35.5, 65.5 33.8 C64.2 38, 66.2 40.5, 70 39.2 C66.2 43, 60.5 41.5, 58.2 37.5 C55.2 38.5, 52.8 36.2, 53.4 32.8 Z"
                fill="#EE8649"
                stroke="#4A2516"
                strokeWidth="2"
                strokeLinejoin="round"
              />

              {/* Cute cream oval eyebrows */}
              <ellipse
                cx="53.5"
                cy="42.6"
                rx="3.4"
                ry="1.9"
                transform="rotate(-12 53.5 42.6)"
                fill="#FFF3E2"
              />
              <ellipse
                cx="75.2"
                cy="42.6"
                rx="3.4"
                ry="1.9"
                transform="rotate(12 75.2 42.6)"
                fill="#FFF3E2"
              />

              {/* Expressive Eyes */}
              {state === "sleep" ? (
                <g>
                  <path
                    d="M46.5 53.5 C49 57, 54.5 57, 57.5 53.5"
                    stroke="#3E1D11"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M70.5 53.5 C73 57, 78.5 57, 81.5 53.5"
                    stroke="#3E1D11"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  {/* Soft rosy sleeping blush */}
                  <ellipse cx="45.5" cy="59.2" rx="4" ry="2.2" fill="#F08A72" opacity="0.48" />
                  <ellipse cx="82.5" cy="59.2" rx="4" ry="2.2" fill="#F08A72" opacity="0.48" />
                </g>
              ) : (
                <g className="h2h-fox-eyes">
                  {/* Left eye */}
                  <ellipse cx="52" cy="53.5" rx="6.4" ry="7.4" fill="#FFFFFF" stroke="#3E1D11" strokeWidth="2.1" />
                  <ellipse cx="52.8" cy="53.8" rx="5.2" ry="6.2" fill="#1E253B" />
                  <ellipse cx="53" cy="53.4" rx="3.1" ry="3.8" fill="#0F1321" />
                  <path d="M49.5 56.8 C51.4 58.6, 54.6 58.6, 56 56.6" stroke="#596A96" strokeWidth="1.9" strokeLinecap="round" />
                  <circle cx="50.4" cy="50.7" r="2.1" fill="#FFFFFF" />
                  <circle cx="55.1" cy="55.6" r="1.0" fill="#FFFFFF" />
                  <path d="M44.6 51.5 C46.8 45.2, 55.6 44.8, 58.5 50.4" stroke="#3E1D11" strokeWidth="2.6" strokeLinecap="round" />

                  {/* Right eye */}
                  <ellipse cx="76" cy="53.5" rx="6.4" ry="7.4" fill="#FFFFFF" stroke="#3E1D11" strokeWidth="2.1" />
                  <ellipse cx="75.2" cy="53.8" rx="5.2" ry="6.2" fill="#1E253B" />
                  <ellipse cx="75" cy="53.4" rx="3.1" ry="3.8" fill="#0F1321" />
                  <path d="M72 56.8 C73.6 58.6, 76.8 58.6, 78.4 56.6" stroke="#596A96" strokeWidth="1.9" strokeLinecap="round" />
                  <circle cx="73" cy="50.7" r="2.1" fill="#FFFFFF" />
                  <circle cx="77.7" cy="55.6" r="1.0" fill="#FFFFFF" />
                  <path d="M69.5 50.4 C72.4 44.8, 81.2 45.2, 83.4 51.5" stroke="#3E1D11" strokeWidth="2.6" strokeLinecap="round" />

                  {/* Subtle warm blush cheeks */}
                  <ellipse cx="44" cy="59.6" rx="3.6" ry="2" fill="#F08A72" opacity="0.35" />
                  <ellipse cx="84" cy="59.6" rx="3.6" ry="2" fill="#F08A72" opacity="0.35" />
                </g>
              )}

              {/* Cute glossy dark nose */}
              <ellipse cx="64.5" cy="60.4" rx="3.4" ry="2.2" fill="#1B2133" />
              <ellipse cx="63.6" cy="59.6" rx="1.2" ry="0.65" fill="#FFFFFF" opacity="0.82" />

              {/* Expressive smile / talking mouth */}
              {state === "talk" ? (
                <g>
                  <path
                    d="M59.2 64.2 C61.2 65.8, 63.2 65.6, 64.5 64.2 C65.8 65.6, 67.8 65.8, 69.8 64.2"
                    stroke="#4A2516"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <ellipse
                    cx="64.5"
                    cy="66.6"
                    rx="3.2"
                    ry="2.6"
                    fill="#D4574D"
                    stroke="#4A2516"
                    strokeWidth="1.5"
                    className="h2h-fox-talk-mouth"
                  />
                </g>
              ) : (
                <path
                  d="M59 64.2 C61.2 66.5, 63.3 66.2, 64.5 64.3 C65.7 66.2, 67.8 66.5, 70 64.2"
                  stroke="#4A2516"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>

            {/* ================= FRONT ARM + CONTEXTUAL PROP ================= */}
            <g className="h2h-fox-arm-front">
              {/* White tee sleeve */}
              <path
                d="M72 73 C77.5 74.5, 82 78.2, 81.5 83.2 C78 85, 74.5 84.2, 72.5 81"
                fill="#FAF6EE"
                stroke="#4A2516"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {isWavingWithoutProp ? (
                /* Happy waving paw raised up */
                <g>
                  <path
                    d="M78 78.5 C83.5 74, 88.5 67.5, 91.5 62.5 C94 58.5, 98.5 60.8, 96.5 65.5 C94.2 71, 88.2 79, 81 83"
                    fill={`url(#${furGradId})`}
                    stroke="#4A2516"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <ellipse
                    cx="94.2"
                    cy="62.2"
                    rx="4.2"
                    ry="3.6"
                    transform="rotate(-24 94.2 62.2)"
                    fill="#6B3720"
                    stroke="#4A2516"
                    strokeWidth="2.1"
                  />
                </g>
              ) : (
                /* Forward paw holding prop (or swinging naturally) */
                <g>
                  <path
                    d="M76 80 C80 83, 83.5 84.5, 86 83 C88.5 81.5, 88.5 78.5, 85.8 77.2"
                    fill={`url(#${furGradId})`}
                    stroke="#4A2516"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="85.2"
                    cy="82.2"
                    rx="4.4"
                    ry="3.7"
                    fill="#6B3720"
                    stroke="#4A2516"
                    strokeWidth="2.1"
                  />
                </g>
              )}

              {/* Contextual Prop held by HypeFox */}
              {showProp && propItem === "loupe" && (
                <g className="h2h-fox-prop">
                  {/* Magnifying glass handle */}
                  <path
                    d="M86 82 L91.8 74.5"
                    stroke="#4A2516"
                    strokeWidth="5.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M86 82 L91.8 74.5"
                    stroke="#B57536"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  {/* Golden brass rim + crystal lens */}
                  <circle
                    cx="98.5"
                    cy="64.5"
                    r="11.2"
                    fill={`url(#${goldGradId})`}
                    stroke="#4A2516"
                    strokeWidth="2.3"
                  />
                  <circle
                    cx="98.5"
                    cy="64.5"
                    r="8.2"
                    fill={`url(#${lensGradId})`}
                    stroke="#8E6017"
                    strokeWidth="1.2"
                  />
                  {/* Diagonal glass sparkle highlight */}
                  <path
                    d="M93.8 61.5 L99.5 57.5 M94.2 66.2 L102 60.8"
                    stroke="#FFFFFF"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    opacity="0.92"
                  />
                </g>
              )}

              {showProp && propItem === "box" && (
                <g className="h2h-fox-prop">
                  {/* Tiny Kraft Blindbox with packing tape (matching card-normal.jpg) */}
                  <g transform="translate(80, 66)">
                    {/* Top face */}
                    <polygon
                      points="13,0 26,5.5 13,11 0,5.5"
                      fill="#E5C199"
                      stroke="#4A2516"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Left front face */}
                    <polygon
                      points="0,5.5 13,11 13,25 0,19.5"
                      fill="#D2A374"
                      stroke="#4A2516"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Right side face */}
                    <polygon
                      points="13,11 26,5.5 26,19.5 13,25"
                      fill="#BC8C5D"
                      stroke="#4A2516"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Kraft sealing tape across top + jagged tab */}
                    <polygon
                      points="9.5,1.5 16.5,4.4 16.5,9.5 9.5,6.6"
                      fill="#B07E4E"
                      opacity="0.72"
                    />
                    <polygon
                      points="5.2,7.8 9.2,9.5 9.2,16.5 7.2,15 5.2,16.2"
                      fill="#F0D2AE"
                      stroke="#4A2516"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                    {/* Cute rust mystery sparkle stamp (symmetric when flipped) */}
                    <path
                      d="M19.5 11.4 L20.9 14.3 L23.6 15.3 L20.9 16.5 L19.5 19.4 L18.1 16.5 L15.4 15.3 L18.1 14.3 Z"
                      fill="#BF4520"
                    />
                  </g>
                </g>
              )}

              {showProp && propItem === "gavel" && (
                <g className="h2h-fox-prop">
                  {/* Mini Auction Gavel held proudly */}
                  <g transform="translate(84, 79) rotate(-32)">
                    {/* Wooden handle */}
                    <rect
                      x="1"
                      y="-18"
                      width="4.4"
                      height="21"
                      rx="2.2"
                      fill="#7D3E20"
                      stroke="#4A2516"
                      strokeWidth="1.9"
                    />
                    {/* Mallet barrel */}
                    <rect
                      x="-8"
                      y="-24.5"
                      width="22.5"
                      height="9.5"
                      rx="3"
                      fill="#9C4D26"
                      stroke="#4A2516"
                      strokeWidth="2.1"
                    />
                    {/* Gleaming gold brass bands */}
                    <rect
                      x="-5.2"
                      y="-24.5"
                      width="3.2"
                      height="9.5"
                      fill={`url(#${goldGradId})`}
                      stroke="#4A2516"
                      strokeWidth="1.2"
                    />
                    <rect
                      x="8.5"
                      y="-24.5"
                      width="3.2"
                      height="9.5"
                      fill={`url(#${goldGradId})`}
                      stroke="#4A2516"
                      strokeWidth="1.2"
                    />
                  </g>
                </g>
              )}
            </g>
          </g>
        </g>

        {/* Floating sleep Zzz (unflipped so letters stay readable) */}
        {state === "sleep" && (
          <g fill="#BF4520" fontFamily="sans-serif" fontWeight="800">
            <text x="86" y="34" fontSize="11" className="h2h-fox-z1">
              z
            </text>
            <text x="95" y="25" fontSize="14" className="h2h-fox-z2">
              Z
            </text>
          </g>
        )}
      </svg>
    </span>
  );
}
