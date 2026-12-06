# Hype2Hand Unified Design System — Taste-Skill 2.5.1 × UI/UX Pro Max

This specification governs the standalone personal redesign (`hype2hand-personal`) and reconciles the anti-slop editorial constraints of **Leonxlnx/taste-skill (`tasteskill 2.5.1`)** with the e-commerce conversion, accessibility, and multi-route architecture of **nextlevelbuilder/ui-ux-pro-max-skill**.

## 1. Visual Identity & Anti-Slop Tokens

| Token | Value | Role | Rule Source |
|---|---|---|---|
| `--color-paper` | `#FAF9F6` | Primary warm page surface (neutral) | Brand + Taste-Skill neutral ground |
| `--color-sand` | `#F2F0EB` | Subtle secondary surface & card backdrop | Brand + Taste-Skill flat ground |
| `--color-surface` | `#FFFFFF` | Elevated cards, inputs, modals | UI/UX Pro Max light surface clarity |
| `--color-ink` | `#2D3142` | Primary ink (12.24:1 AAA on `#FAF9F6`) | Brand + WCAG AAA |
| `--color-muted` | `#4E515F` | Meta labels, secondary captions (7.3:1) | WCAG AA+ |
| `--color-rust` | `#BF4520` | Single primary action accent (4.88:1 AA w/ `#FAF9F6`) | Taste-Skill 1-accent discipline (`<= 3%` area) |
| `--color-rust-hover` | `#9E3616` | Primary CTA hover & pressed deepening | UI/UX Pro Max state clarity |
| `--color-live` | `#FF784F` | Live auction indicator on dark slate console | Brand semantic |
| `--color-verified` | `#1B7F5C` | Verified badge & Escrow trust state (4.9:1) | Brand + WCAG AA |
| `--color-danger` | `#B91C1C` | Form errors & destructive actions | UI/UX Pro Max contrast-feedback |

## 2. Typography System (Zero Banned Fonts, Full Vietnamese Support)

- **Display / Headings:** `Bricolage Grotesque` (500, 600, 700) — replaces Taste-Skill-banned `Plus Jakarta Sans`, carries authentic vintage-editorial personality with complete Vietnamese diacritics.
- **Body / Controls:** `Be Vietnam Pro` (400, 500, 600) — base size **`16px` (`1rem`)**, line-height **`1.6`**, measure **`60–72ch`**. Never `14px` body paragraphs; never `< 13px` readable UI copy.
- **Numeric / Timers / Prices:** `JetBrains Mono` (400, 500, 600) with `font-variant-numeric: tabular-nums` so prices and auction countdowns never jitter.

## 3. Structural Rules & Accessibility Contract

1. **Single `<h1>` per route**, sequential `h1 → h2 → h3` hierarchy, zero skipped levels.
2. **Clean First Screen (`hero-fold`):** No announcement bar above header; single-row sticky navigation (`64px`), clean editorial split Hero with 2–3 line `h1`, 16px concrete value proposition, max 2 buttons (1 primary + 1 secondary), and live featured lot card. Zero floating dev toolbars or assignment labels (`PART 3.3`, `LOT_PREVIEW`, `LOT_BIDDING`) on production UI.
3. **True Next.js App Router Routes:** `/`, `/blindbox`, `/auctions`, `/marketplace`, `/checkout`, `/account`, `/journal`, `/policies`, `/admin` — real URLs, predictable browser Back button, breadcrumbs on detail/flow pages.
4. **Real Persistent Cart & Shipping Parity:** Unified Cart context + slide-over `CartDrawer` matching backend shipping rules (`30,000 VND`, free over `500,000 VND`), atomic live region (`role="status" aria-atomic="true"`).
5. **Accessible Forms (WCAG 2.2 AA + UI/UX Pro Max):** Focusable error summary on failed submit, inline field errors linked via `aria-describedby` + `aria-invalid`, `onBlur` validation + clear-on-fix, `autocomplete` attributes, visible labels, Escape-to-close modals, password visibility toggle.
6. **Quiet Micro-Interactions (`prefers-reduced-motion` compliant):** `180ms–220ms` ease-out transitions, `-2px` card hover lift, `1.03×` image zoom within `overflow-hidden`, `active:scale-[0.98]` press feedback, hero entrance animation disabled when reduced motion is active.
