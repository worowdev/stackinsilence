# Stack In Silence — High-Fashion Interactive E-Commerce Storefront

A production-grade, 60fps editorial online store landing page for the streetwear brand **Stack In Silence**, modeled on the interactive clothing-rail experience (`web_demo.mp4`).

Built strictly with **Plain HTML5, CSS3, and Vanilla JavaScript (ES Modules)** — zero framework lock-in, zero bulky dependencies, and ready to be ported directly to Shopify (Liquid / Hydrogen) or any headless commerce backend.

---

## ✦ Core Features & Interactions

1. **Interactive Clothing Rail (Studio Stage)**:
   - Centered 4:5 editorial aspect ratio with continuous studio gradient background and horizontal steel rail extending edge-to-edge across wide displays.
   - Three hanging cream garments:
     - **Garment 01 (Left)**: *Stack In Silence Arch Longsleeve* ($110.00)
     - **Garment 02 (Center)**: *All We Need Vintage Boxy Tee* ($85.00)
     - **Garment 03 (Right)**: *Money Rose Resort Shirt* ($125.00)
   - **Hover-to-Turn**: Hover intent (~45ms) triggers a buttery 360° turn sequence rendered at 60fps on HTML5 canvas with cubic-bezier easing (`easeInOutCubic`).
   - **Staggered Intro Animation**: On initial page load, the three garments execute a staggered ~120ms turn sequence to visually introduce their interactive nature.
   - **Dynamic Projected Floor Shadows**: Each garment features soft radial floor shadows that dynamically scale their width in real time matching the garment's projected width at every angle (e.g. narrowing on side profiles, expanding on front/back views).

2. **Signature Blurred Editorial Viewer (Single-Product Layer modeled on `web_demo_2.mp4`)**:
   - Built directly into the page as an interactive layer (same URL, same canvas engine, same tokens).
   - Driven by **ONE Master Progress Value $t \in [0, 1]$** (`OPEN_MS = 600`, `CLOSE_MS = 480`) with `cubic-bezier(0.22, 1, 0.36, 1)`.
   - **Shared-Element FLIP Morph**: The garment canvas morphs seamlessly from its hanging position on the rail to large center stage with cross-dissolve between the rail front still and viewer frame 1.
   - **Backdrop Blur & Wash**: Fixed `backdrop-filter: blur(24px) saturate(125%)` with warm cream wash `rgba(244, 238, 236, 0.85)` animating opacity only (zero blur-radius thrashing).
   - **Hairline Wire**: A thin vertical wire extends from the viewport top edge directly down to the hanger hook apex.
   - **90-Frame 180° Half-Turn Turntable**:
     - Uses the dedicated high-resolution studio half-turn sequences (`0001.webp` ... `0090.webp` at 720×800).
     - Front $\leftrightarrow$ Back tabs execute a buttery eased half-turn over `TURN_MS = 800` (`easeInOutCubic`).
     - Back view of *All We Need Vintage Boxy Tee* displays the iconic "ALL WE NEED IS MONEY" print with wrapped cash roll artwork.
     - Dual-frame sub-frame interpolation blends adjacent frames at 60fps for silky smooth motion.
     - Dynamic soft floor shadow scales its width according to each frame's measured projected width.
   - **Horizontal Drag Scrubbing**: Drag with touch or mouse to rotate with rubber-band resistance at boundaries and magnetic snapping to Front ($p=1$) or Back ($p=90$).
   - **Product Navigation**: Switch garments via left/right arrows or keyboard keys (`←`, `→`, `Esc`).
   - Deep-linking support via URL hash (`#arch-longsleeve`, `#all-we-need-tee`, `#money-rose-shirt`) and browser back/forward history.
   - Fully responsive on desktop and mobile ($390\times 844$).

3. **Persistent Bag & Fast Commerce Path**:
   - Slideover cart drawer persisted in `localStorage`.
   - Real-time item count badge on header.
   - Free worldwide shipping threshold bar ($150.00 target).
   - Line items with size display and inline quantity increments/decrements.
   - Quick Shop catalog drawer for customers who prefer a conventional fast path directly to checkout.
   - Production-ready demo checkout handoff modal.

4. **Continuous Hardware-Accelerated Marquee**:
   - Deep espresso `#432c1f` strip at the bottom with cream `#d9cbbe` typography.
   - Statement loop: `ALL WE NEED IS MONEY ✦ STACK IN SILENCE ✦ WEAR THE REMINDER ✦ THE FIRST DROP ✦`.
   - Pure CSS `transform: translateX` animation running at 60fps, pausing on hover.

---

## ✦ Asset Processing Pipeline (`tools/build_assets.py`)

Run via `py tools/build_assets.py`:
1. **Mathematical Clean Plate Generation**:
   - The studio poster (`add_this_on_top_as_579f8e2c_2K.jpg`) background was mathematically modeled using margin column profiles ($x \in [5, 30]$ and $x \in [W-30, W-5]$) with 1D vertical Gaussian filtering ($\sigma = 25$) and horizontal ramp interpolation.
   - Inpaints garments and hanger clips while preserving 100% of the arched top wordmark, horizontal steel rail, soft floor shadows, studio lighting, matching film grain, and bottom tagline.
2. **Trimap & GrabCut Garment Cutout Engine**:
   - Automatic rail detection per garment (`rail_y = 125 + np.argmin(means)`).
   - Linear background gradient estimation per row.
   - Trimap generation with definite background above rail (except hook neck at $x \in [173, 187]$) and below $y = 530$.
   - Parallelized across all 8 CPU cores using `ProcessPoolExecutor` (processing 450 frames in ~20 seconds).
   - 2× Lanczos4 super-resolution upscale to $720 \times 800$ with light unsharp mask.
   - WebP quality 80 encoding (average ~15 KB per frame).
   - Generates `public/assets/manifest.json` with frame bounding boxes, keyframe indices, hook positions, and per-frame projected widths.

---

## ✦ Project Structure

```
StackinSilence/
├── assets/
│   └── raw/                       # Original high-res poster and 30fps smooth zips
├── public/
│   ├── assets/
│   │   ├── clean_plate.webp       # Inpainted studio background with rail & wordmark
│   │   ├── wordmark.webp          # Standalone transparent wordmark
│   │   ├── stills/                # Crisp front stills for each garment
│   │   ├── flats/                 # High-res front & back studio flat photos
│   │   ├── seq/                   # 720x800 WebP 150-frame turntable sequences
│   │   │   ├── arch-longsleeve/   # 0001.webp - 0150.webp
│   │   │   ├── all-we-need-tee/   # 0001.webp - 0150.webp
│   │   │   └── money-rose-shirt/  # 0001.webp - 0150.webp
│   │   └── manifest.json          # Machine-readable product manifest
│   └── products.json              # Canonical store catalog
├── src/
│   ├── engine.js                  # 60fps requestAnimationFrame sequence engine
│   ├── viewer.js                  # FLIP modal, 360 drag scrub, inertia & tabs
│   ├── cart.js                    # Persistent cart manager & slideover drawer
│   ├── style.css                  # Design tokens, responsive stage & typography
│   └── main.js                    # Application entry point
├── tools/
│   └── build_assets.py            # Automated multi-core segmentation pipeline
├── index.html                     # Semantic, accessible HTML5 layout
└── package.json                   # Vite dev/build configuration
```

---

## ✦ Phase 3 — Static Product Detail Pages (PDP) & Architecture

Phase 3 introduces static, high-fashion product detail pages for each garment in the collection at `/products/<handle>/` generated from a single build pipeline (`scripts/build_product_pages.py`).

### 1. Product Handles & Canonical URLs
- **All We Need — Vintage Oversized Tee**: `/products/all-we-need-vintage-oversized-tee/`
- **Stack In Silence Arch Longsleeve**: `/products/stack-in-silence-arch-longsleeve/`
- **Money Rose Resort Shirt**: `/products/money-rose-resort-shirt/`

### 2. Viewer → PDP Transition & State Persistence
- **Cross-Document View Transitions**: Uses native `@view-transition { navigation: auto; }` with `view-transition-name: garment-stage` on `#viewer-canvas-wrap` and `.pdp-stage-viewport`. The garment morphs seamlessly from modal to PDP stage at $600\text{ms}$ with `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Speculation Rules API**: Injects `<script type="speculationrules">` when the viewer opens to prerender target PDPs before click for near 0ms navigation.
- **View Persistence**: Active turntable view mode (`front` or `back`) is synchronized between the viewer and PDP via `sessionStorage` (`sis_viewer_view`). Browser Back returns to `/#<slug>` with the viewer reopened on the exact angle. The breadcrumb `"← The rail"` returns home with the viewer closed.

---

## ✦ Open Items, Placeholders & Content Management

All product copy and configurations are defined in `content/products/<handle>.json` as the single source of truth. Open items are flagged with `"placeholder": true` in the JSON:

### Placeholders Summary Table
| Item | Field in JSON | Placeholder Value | Status |
| :--- | :--- | :--- | :--- |
| **Tee Price** | `price.amount` | `$48.00 USD` | Flagged `placeholder: true` |
| **Longsleeve Price**| `price.amount` | `$52.00 USD` | Flagged `placeholder: true` |
| **Shirt Price** | `price.amount` | `$64.00 USD` | Flagged `placeholder: true` |
| **Available Sizes** | `sizes` | `['S', 'M', 'L', 'XL', '2XL']` | Flagged `placeholder: true` |
| **Size Chart** | `sizeChart` | Standard chest/length measurements | Flagged `placeholder: true` |
| **Shipping & Returns**| `shippingAndReturns`| Standard 3-5 day delivery & 14-day return | Flagged `placeholder: true` |
| **Print Durability** | `specs.print` | Soft-hand screenprint & direct-to-garment | Flagged `placeholder: true` |

### How to Edit Product Data
To update pricing, sizes, description, or specs, edit the corresponding JSON file in `content/products/`:
```bash
# Rebuild product pages after editing content JSONs:
py scripts/build_product_pages.py
```

### Generated Close-Up Crops vs. Dedicated Photos
Dedicated high-resolution close-up crops were generated at $\ge 900\text{px}$ from high-res cutouts:
- **Tee**:
  - `details/chest-wordmark.webp` (Caption: "Chest Wordmark")
  - `details/back-lettering.webp` (Caption: "Back Lettering")
  - `details/cash-roll.webp` (Caption: "Cash Roll")
- **Longsleeve**:
  - `details/chest-wordmark.webp` (Caption: "Chest Wordmark")
  - `details/sleeve-script.webp` (Caption: "Sleeve Script")
  - `details/sunfade.webp` (Caption: "Sunfade Wash")
- **Shirt**:
  - `details/placket-script.webp` (Caption: "Placket Script")
  - `details/rose.webp` (Caption: "The Rose")
  - `details/pocket-wordmark.webp` (Caption: "Pocket Wordmark")
  - `details/collar.webp` (Caption: "Obsidian Collar")

*To replace any generated crop with a real photo*, simply drop a $900\text{px}+$ WebP or PNG into `/public/assets/products/<handle>/details/<name>.webp` and rerun `py scripts/build_product_pages.py`.

---

## ✦ Swapping Cart Adapter for Shopify / Headless Commerce

The cart architecture in `src/cart.js` uses an isolated `CartAdapter` interface:
```javascript
export class CartAdapter {
  addItem({ handle, size, qty }) { ... }
  getCart() { ... }
  updateQty(itemId, qty) { ... }
  remove(itemId) { ... }
  clear() { ... }
  checkout() { ... }
}
```
Currently, `CartAdapter` persists items in `localStorage` and synchronizes in real time across browser tabs via the `storage` event.

To connect **Shopify Storefront API** or **Hydrogen**:
1. Replace `CartAdapter.addItem` to call `POST /cart/add.js` or the Shopify Storefront GraphQL `cartLinesAdd` mutation.
2. Replace `CartAdapter.checkout` to redirect to `checkoutUrl` provided by the Shopify Cart object.
3. The cart drawer UI, badge count, quantity controls, and flying thumbnail arc animation will continue to function identically with zero UI modifications.

---

## ✦ Strict Brand Standards Audit
- **Forbidden Supplier Strings**: Zero hits across all production code, HTML, CSS, and JSON for `UT0275`, `UT0069`, `RT0076`, and `Tapstitch`.
- **Longsleeve Weight Decision**: Specified strictly as **MIDWEIGHT (230 gsm)** organic cotton with subtitle `"Vintage Script Longsleeve"`.
- **60fps Motion & Zero CLS**: Tab turns, accordions (`grid-template-rows: 0fr -> 1fr`), and lightbox transitions run on composite-only transforms.

---

## ✦ Running Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev
# Visit http://localhost:5173/

# Rebuild static product detail pages
py scripts/build_product_pages.py

# Production build
npm run build

# Run automated visual verification
node scripts/test_pdp_e2e.cjs
```

---

## ✦ Cinematic Brand Intro (`tools/build_intro.py` & `src/intro.js`)

The home page plays a 30fps time-based brand intro on first visit (`public/assets/intro/`) that hands off seamlessly into the live interactive rail.

### Generated Outputs (`public/assets/intro/`)
- `intro.mp4`: H.264 High (`yuv420p`, CRF 17, `slower`, `+faststart`, 1280×720, 30fps, AAC 128kbps).
- `intro.webm`: VP9 2-pass (`yuv420p`, CRF 26, Opus 112kbps).
- `intro-poster.webp`: Frame 1 WebP poster preloaded with `fetchpriority="high"`.
- `intro.manifest.json`: Video duration (`7.9333s`), `object-fit: cover` / `object-position: 50% 40%` metadata, and normalized `(0–1)` final-frame + live-sprite bounding boxes.

### Re-Encoding & Swapping the Audio
Source masters live in `assets/raw/` (gitignored):
- `assets/raw/brand_intro_frames_30fps_smooth_1.zip` (238 PNG frames, 1280×720 @ 30fps)
- `assets/raw/intro-original.mp4` (48kHz stereo soundtrack master)

```bash
# Full re-encode (requires imageio-ffmpeg or system ffmpeg)
py tools/build_intro.py

# Adjust quality / CRF
py tools/build_intro.py --crf-mp4 16 --crf-webm 24

# Swap soundtrack without re-encoding video (verifies duration within 0.1s,
# applies two-pass loudnorm to ~-17 LUFS / <= -1.5 dBTP + 150ms/300ms fades)
py tools/build_intro.py --audio-src assets/raw/new-audio.mp4 --audio-only
```

### Intro Settings & Overrides
- **URL Params**: `?intro=1` forces playback; `?intro=0` disables it.
- **Automatic Skips**: Skipped on `#<slug>` deep links, product detail pages, `prefers-reduced-motion: reduce`, and return visits within 24 hours (`localStorage.sis_intro_seen_at`).
- **Sound & Triggers**: `Enter` click/tap or `Enter`/`Space`/`ArrowDown` starts unmuted (unless `localStorage.sis_intro_muted === '1'`); downward wheel/swipe or 3s idle auto-start begins muted with a top-right speaker toggle.
- **Replay**: Available anytime via `Menu → 04 Replay Intro`.
- **Handoff Modes**: Desktop/landscape runs **Aligned Mode** (`0–350ms` crossfade + lights-up veil, `250–1100ms` expo-out transform glide from video rects to stage rects, `700–1300ms` UI stagger, followed by the 3-garment 360° intro turn); portrait mobile and `Skip` / `Esc` run **Dissolve Mode** (`450ms`).
