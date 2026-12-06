# Hype2Hand 3D UI/UX Engineering Standard

Synthesized from five verified frontend & 3D web design skill frameworks:
- **Leonxlnx/taste-skill (`tasteskill 2.5.1`)**: Anti-slop visual discipline, warm editorial palette, single-accent restraint.
- **nextlevelbuilder/ui-ux-pro-max-skill**: Conversion-first commerce UX, WCAG 2.2 AA accessibility, clean multi-route IA.
- **Flaeren/immersive-3d-web**: Concept-to-Form derivation, Retrofit discipline, site-wide micro-interaction consistency, DPR & reduced-motion guards.
- **CloudAI-X/threejs-skills**: PBR materials (`MeshStandardMaterial` / `MeshPhysicalMaterial`), `SRGBColorSpace` texture discipline, `RoomEnvironment` IBL, strict GPU disposal, draw-call efficiency.
- **deveshpunjabi/3d-website-architect**: Purposeful hero 3D focal points, lazy-loaded WebGL boundaries, sensory motion hierarchy.

---

## 1. Concept-to-Form Contract (Zero Generic 3D Shapes)

We explicitly reject generic floating icosahedrons, torus knots, or purple neon blobs. Every 3D surface in Hype2Hand maps directly to a real physical object in our domain:

1. **Interactive 3D Kraft Blindbox Studio (`Blindbox3DStage`)**
   - **Subject:** Sealed Hype2Hand kraft-cardboard Blindbox with rust-orange QR security seal tape, metallic corner clips, hinged unboxing flaps, and rising holographic Collector Card + Free Session Pass inside.
   - **Motion character:** Studio product-photography turntable with damped inertia on drag, spring-interpolated lid opening, and per-frame `delta`-scaled motion (frame-rate independent on 60Hz–144Hz displays).
   - **Where used:** Hero split showcase (`/`) and Interactive Blindbox Inspector (`/blindbox`, synchronized live with the selected Blindbox colorway, title, price, and rarity).
2. **Holographic 3D Collector Card (`CollectorCard3D`)**
   - **Subject:** Physical HypeVerified foil collector card (`Normal → Secret` 64-card series) & Escrow certificate.
   - **Motion character:** Restrained specular glare + 3D perspective tilt driven directly via DOM ref in `requestAnimationFrame` (zero React re-renders on `pointermove`), plus smooth `180deg` Y-axis 3D flip to inspect the verification certificate on the reverse face.
   - **Where used:** Blindbox unboxing reveal panel (`/blindbox`) and Circular Trust showcase (`/`).
3. **Tactile Depth Surface (`TiltSurface`)**
   - **Subject:** Auction lot display plinth (`/auctions`) and curated collector cards (`/` / `/marketplace` spotlight).
   - **Motion character:** Editorial restrained tilt (`<= 6°`), instant cursor tracking (`0ms` lag on move), smooth `360ms cubic-bezier(0.16, 1, 0.3, 1)` ease-out on pointer leave.
4. **Intentionally Flat, High-Speed Flows (Retrofit Rule)**
   - `/checkout`, `/account`, `/admin`, `/policies` remain crisp, semantic 2D HTML with **zero WebGL bundle cost** (`next/dynamic({ ssr: false })` isolates `three` strictly to pages that render the 3D stage).

---

## 2. Three.js PBR & Performance Budget

- **Zero external multi-MB `.glb` / `.hdr` blocking downloads:** Procedural high-DPI canvas textures (`SRGBColorSpace` for albedo, linear scalar bump/roughness maps) + Three.js built-in `RoomEnvironment` via `PMREMGenerator` for realistic studio softbox reflections.
- **Pixel ratio clamped:** `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
- **Contact grounding:** Baked radial soft contact shadow plane beneath the box (1 quad, zero dynamic shadow-map extra render passes).
- **Lifecycle safety:**
  - `IntersectionObserver` pauses the WebGL `requestAnimationFrame` loop when scrolled out of view.
  - `visibilitychange` pauses rendering when the browser tab is hidden.
  - `ResizeObserver` + defensive post-mount resize check prevents the `300x150` transparent canvas bug.
  - Full recursive `.dispose()` on geometries, materials, textures, PMREM environment, and renderer on unmount.

---

## 3. Accessibility & Progressive Enhancement Contract

- **`prefers-reduced-motion: reduce`:** Disables continuous turntable drift, sheen loops, and cursor-driven tilt; keeps manual inspection buttons and instant angle presets usable.
- **Touch devices (`pointer: coarse`):** Automatically disables cursor tilt while preserving drag-to-orbit on the 3D Blindbox canvas.
- **Keyboard operation:** Arrow keys (`ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`) rotate the 3D box; `Space`/`Enter` toggles open/seal; `R` resets camera angle; interactive 3D hotspots are real focusable `<button>` elements.
- **Graceful WebGL fallback:** If WebGL context creation fails or the user prefers static photography, the stage switches cleanly to high-resolution product photography (`SmartPhoto`) with zero layout shift.
