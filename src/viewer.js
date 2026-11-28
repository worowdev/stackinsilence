// ==========================================================================
// STACK IN SILENCE — Cinematic Editorial Product Viewer (web_demo_2.mp4)
// Driven by single master progress value t in [0, 1] with FLIP morph & 90f scrub
// ==========================================================================

const TURN_MS = 800; // ms for Front <-> Back 180° half-turn (editorial glide)
const OPEN_MS = 600; // ms for open morph
const CLOSE_MS = 480; // ms for reverse close morph

function cubicBezier(t) {
  // Cubic-bezier approximation for (.22, 1, .36, 1)
  const c1 = 1.75;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export class ProductViewer {
  constructor(products, railEngine, cartManager) {
    this.products = products;
    this.railEngine = railEngine;
    this.cartManager = cartManager;

    this.currentIndex = 0;
    this.state = 'HOME'; // 'HOME' | 'OPENING' | 'VIEWER' | 'CLOSING'
    this.t = 0; // Master progress value in [0, 1]
    this.tweenRaf = null;
    this.lastTimestamp = 0;

    // Playhead float p in [1, 90]
    this.p = 1.0;
    this.targetP = 1.0;
    this.isTurning = false;
    this.turnStartTime = 0;
    this.turnStartP = 1.0;
    this.turnDistance = 0;
    this.turnDuration = TURN_MS;

    // Drag interaction
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragLastX = 0;
    this.dragVelocity = 0;
    this.dragStartP = 1.0;
    this.inertiaRaf = null;

    // Gallery & View Mode State
    this.currentMode = 'front'; // 'front' | 'back' | 'flat'
    this.currentMediaIndex = 0;

    // Cache of decoded image frames per garment
    // { [slug]: { frames: Array(90), loadedCount: 0, lastAccessed: timestamp } }
    this.frameCache = {};
    this.products.forEach(p => {
      this.frameCache[p.slug] = {
        frames: new Array(90).fill(null),
        loadedCount: 0,
        lastAccessed: 0
      };
      // Preload still image as instant fallback
      p.stillImg = new Image();
      p.stillImg.src = p.stillUrl;
    });

    // Morph measurements
    this.sourceRect = null;
    this.targetRect = null;
    this.sourceEl = null;

    // Idle memory release timer
    this.idleTimer = setInterval(() => this.cleanupIdleBitmaps(), 10000);

    // Cache DOM elements
    this.cacheElements();
    this.initEvents();

    // Prefetch viewer frames on hover intent
    this.setupHoverPrefetch();

    // Eagerly preload front (frame 0) and back (frame 89) for all garments
    // (Only 6 lightweight WebP frames total ~180KB, guarantees zero-blank start)
    this.products.forEach(p => {
      this.loadSingleFrame(p.slug, 0);
      this.loadSingleFrame(p.slug, 89);
    });
  }

  cacheElements() {
    this.modal = document.getElementById('product-viewer');
    this.backdrop = document.getElementById('viewer-backdrop');
    this.layer = document.getElementById('viewer-layer');
    this.headerRow = document.getElementById('viewer-header-row');
    this.counterEl = document.getElementById('viewer-counter');
    this.closeBtn = document.getElementById('viewer-close');
    this.centerStage = document.getElementById('viewer-center-stage');
    this.metaStack = document.getElementById('viewer-meta-stack');
    this.prevBtn = document.getElementById('viewer-prev');
    this.nextBtn = document.getElementById('viewer-next');
    this.titleGroup = document.getElementById('viewer-title-group');
    this.titleEl = document.getElementById('viewer-title');
    this.subtitleEl = document.getElementById('viewer-subtitle');
    this.canvasWrap = document.getElementById('viewer-canvas-wrap');
    this.canvas = document.getElementById('viewer-canvas');
    this.ctx = this.canvas?.getContext('2d', { alpha: true });
    this.morphStill = document.getElementById('viewer-morph-still');
    this.shadowEl = document.getElementById('viewer-shadow');
    this.tabsWrap = document.getElementById('viewer-tabs-wrap');
    this.tabFront = document.getElementById('tab-front');
    this.tabBack = document.getElementById('tab-back');
    this.tabFlat = document.getElementById('tab-flat');
    this.tabLine = document.getElementById('viewer-tab-line');
    this.galleryImg = document.getElementById('viewer-gallery-img');
    this.mediaDotsContainer = document.getElementById('viewer-media-dots');
    this.footerRow = document.getElementById('viewer-footer-row');
    this.shopLink = document.getElementById('viewer-shop-link');

    // Commerce Buy Box elements
    this.selectedSize = 'L';
    this.selectedQty = 1;
    this.sizeChips = document.querySelectorAll('.viewer-size-chip');
    this.qtyMinus = document.getElementById('viewer-qty-minus');
    this.qtyPlus = document.getElementById('viewer-qty-plus');
    this.qtyVal = document.getElementById('viewer-qty-val');
    this.btnAtc = document.getElementById('viewer-add-to-cart');
    this.atcText = document.getElementById('viewer-atc-text');
    this.atcPrice = document.getElementById('viewer-atc-price');
    this.btnBuyNow = document.getElementById('viewer-buy-now');
    this.btnSizeChart = document.getElementById('viewer-btn-size-chart');
    this.scModal = document.getElementById('viewer-size-chart-modal');
    this.scClose = document.getElementById('viewer-sc-close');
    this.scBackdrop = document.getElementById('viewer-sc-backdrop');
    this.scTitle = document.getElementById('viewer-sc-title');
    this.scSubtitle = document.getElementById('viewer-sc-subtitle');
    this.scBody = document.getElementById('viewer-sc-body');

    // Main page headers and marquee to fade out
    this.siteHeader = document.querySelector('.site-header');
    this.marqueeStrip = document.querySelector('.marquee-strip');
    this.wordmarkContainer = document.querySelector('.stage-wordmark-container');
    this.stageFooterOverlay = document.querySelector('.stage-footer-overlay');
  }

  initEvents() {
    // Rail garment station click -> calls openViewer(slug) per spec
    this.products.forEach((product, idx) => {
      const station = document.getElementById(`garment-station-${idx}`);
      station?.addEventListener('click', () => {
        if (typeof window.openViewer === 'function') {
          window.openViewer(product.slug);
        } else {
          this.open(idx, station);
        }
      });
    });

    // Close actions
    this.closeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });
    this.backdrop?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });

    // Front / Back / Flat view tabs
    this.tabFront?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setMode('front');
    });
    this.tabBack?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setMode('back');
    });
    this.tabFlat?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setMode('flat');
    });

    // Chevrons: Cycle pictures of the SAME cloth!
    this.prevBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.navigateMedia(-1);
    });
    this.nextBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.navigateMedia(1);
    });

    // "View details ->" link to PDP
    this.shopLink?.addEventListener('click', () => {
      // Pass the active view (front/back) to sessionStorage
      const currentMode = (this.currentMode === 'back') ? 'back' : 'front';
      sessionStorage.setItem('sis_viewer_view', currentMode);
      const product = this.products[this.currentIndex];
      if (product) {
        sessionStorage.setItem('sis_viewer_slug', product.slug);
      }
      // Allow natural navigation so View Transition executes smoothly
    });

    // Drag scrubbing on garment
    this.setupDragScrub();

    // Size chip selection
    this.sizeChips.forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sizeChips.forEach(c => {
          c.classList.remove('active');
          c.setAttribute('aria-checked', 'false');
        });
        chip.classList.add('active');
        chip.setAttribute('aria-checked', 'true');
        this.selectedSize = chip.dataset.size || 'L';
      });
    });

    // Quantity stepper
    this.qtyMinus?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.selectedQty > 1) {
        this.selectedQty--;
        if (this.qtyVal) this.qtyVal.textContent = this.selectedQty;
      }
    });
    this.qtyPlus?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.selectedQty < 10) {
        this.selectedQty++;
        if (this.qtyVal) this.qtyVal.textContent = this.selectedQty;
      }
    });

    // Add to bag
    this.btnAtc?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleAddToCart();
    });

    // Buy now
    this.btnBuyNow?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleAddToCart(true);
    });

    // Size chart popup open / close
    this.btnSizeChart?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openSizeChart();
    });
    this.scClose?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeSizeChart();
    });
    this.scBackdrop?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeSizeChart();
    });

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (this.state === 'HOME') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (this.scModal?.classList.contains('open')) {
          this.closeSizeChart();
          return;
        }
        this.close();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.navigateMedia(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.navigateMedia(1);
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (e.target === this.canvas || e.target === this.canvasWrap) {
          e.preventDefault();
          this.toggleFrontBack();
        }
      }
    });

    // Browser back/forward navigation (deep links)
    window.addEventListener('popstate', (e) => {
      const hash = window.location.hash.replace('#', '');
      if (!hash && (this.state === 'VIEWER' || this.state === 'OPENING')) {
        this.close(false); // don't push history
      } else if (hash) {
        const prodIdx = this.products.findIndex(p => p.slug === hash);
        if (prodIdx !== -1 && this.state === 'HOME') {
          this.open(prodIdx, null, false);
        }
      }
    });

    // Window resize handling
    window.addEventListener('resize', () => {
      // Keep canvas and layout responsive
    });
  }

  setupHoverPrefetch() {
    this.products.forEach((product, idx) => {
      const station = document.getElementById(`garment-station-${idx}`);
      station?.addEventListener('pointerenter', () => {
        // Prefetch viewer sequence & editorial gallery on hover intent
        this.prefetchSequence(product.slug);
        this.prefetchGallery(product.slug);
      }, { passive: true });
    });
  }

  prefetchGallery(slug) {
    const product = this.products.find(p => p.slug === slug);
    if (!product || !product.gallery) return;
    ['front', 'back', 'flat'].forEach(mode => {
      const items = product.gallery[mode] || [];
      items.forEach(item => {
        if (item.type === 'image' && item.url) {
          const img = new Image();
          img.src = item.url;
        }
      });
    });
  }

  // ==========================================================================
  // Frame Loading & Decoding Pipeline
  // ==========================================================================
  async prefetchSequence(slug) {
    const cache = this.frameCache[slug];
    if (!cache) return;
    cache.lastAccessed = Date.now();

    const product = this.products.find(p => p.slug === slug);
    const sideIdx = (product?.viewer?.side ? product.viewer.side - 1 : 45);

    // Pass 1: Critical Keyframes (Front: 0, Back: 89, Side: sideIdx)
    const critical = [0, 89, sideIdx];
    await Promise.all(critical.map(idx => this.loadSingleFrame(slug, idx)));

    // Pass 2: Every 3rd frame (dense quick scrub)
    const pass2 = [];
    for (let i = 0; i < 90; i += 3) {
      if (!critical.includes(i)) pass2.push(i);
    }
    await Promise.all(pass2.map(idx => this.loadSingleFrame(slug, idx)));

    // Pass 3: Remaining frames in chunks
    const pass3 = [];
    for (let i = 0; i < 90; i++) {
      if (!cache.frames[i]) pass3.push(i);
    }

    const loadChunk = (start) => {
      const chunk = pass3.slice(start, start + 10);
      if (chunk.length === 0) return;
      Promise.all(chunk.map(idx => this.loadSingleFrame(slug, idx))).then(() => {
        if (start + 10 < pass3.length) {
          if ('requestIdleCallback' in window) {
            requestIdleCallback(() => loadChunk(start + 10));
          } else {
            setTimeout(() => loadChunk(start + 10), 20);
          }
        }
      });
    };

    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => loadChunk(0));
    } else {
      setTimeout(() => loadChunk(0), 40);
    }
  }

  loadSingleFrame(slug, index) {
    const cache = this.frameCache[slug];
    if (!cache) return Promise.resolve(null);
    if (cache.frames[index]) return Promise.resolve(cache.frames[index]);

    const frameNum = String(index + 1).padStart(4, '0');
    const url = `/assets/viewer/${slug}/${frameNum}.webp`;

    return new Promise((resolve) => {
      const img = new Image();
      img.src = url;

      const onLoaded = (frameObj) => {
        cache.frames[index] = frameObj;
        cache.loadedCount++;
        // If this frame belongs to the currently active garment and viewer is open, re-render
        if (this.products[this.currentIndex]?.slug === slug && this.state !== 'HOME') {
          this.renderCanvas(this.p);
        }
        resolve(frameObj);
      };

      img.onload = () => {
        if ('createImageBitmap' in window) {
          createImageBitmap(img).then(bmp => onLoaded(bmp)).catch(() => onLoaded(img));
        } else {
          onLoaded(img);
        }
      };
      img.onerror = () => resolve(null);
    });
  }

  getNearestLoadedFrame(slug, index) {
    const cache = this.frameCache[slug];
    if (!cache) return null;
    const norm = clamp(Math.round(index) - 1, 0, 89);
    if (cache.frames[norm]) return cache.frames[norm];

    // Search outwards for closest loaded frame across the entire 0-89 range
    for (let offset = 1; offset < 90; offset++) {
      const left = norm - offset;
      if (left >= 0 && cache.frames[left]) return cache.frames[left];
      const right = norm + offset;
      if (right < 90 && cache.frames[right]) return cache.frames[right];
    }
    return cache.frames[0]; // fallback
  }

  cleanupIdleBitmaps() {
    const now = Date.now();
    const activeSlug = this.products[this.currentIndex]?.slug;

    this.products.forEach(p => {
      if (p.slug === activeSlug) return;
      const cache = this.frameCache[p.slug];
      if (cache && cache.loadedCount > 0 && (now - cache.lastAccessed > 20000)) {
        // Release decoded bitmaps to stay well under the 120MB memory budget
        cache.frames.fill(null);
        cache.loadedCount = 0;
      }
    });
  }

  // ==========================================================================
  // Dual-Frame Canvas Renderer (p in [1, 90])
  // ==========================================================================
  renderCanvas(p) {
    if (!this.ctx || !this.canvas) return;
    const product = this.products[this.currentIndex];
    if (!product) return;

    const cache = this.frameCache[product.slug];
    if (cache) cache.lastAccessed = Date.now();

    const clampedP = clamp(p, 1.0, 90.0);
    const f1Idx = Math.floor(clampedP);
    const f2Idx = Math.min(90, Math.ceil(clampedP));
    const fraction = clampedP - f1Idx;

    const frame1 = this.getNearestLoadedFrame(product.slug, f1Idx);
    const frame2 = (f2Idx !== f1Idx) ? this.getNearestLoadedFrame(product.slug, f2Idx) : null;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    if (frame1) {
      if (frame2 && fraction > 0.02 && fraction < 0.98) {
        // Cross-blend two adjacent frames for 60fps liquid sub-frame interpolation
        this.ctx.globalAlpha = 1.0 - fraction;
        this.ctx.drawImage(frame1, 0, 0, this.canvas.width, this.canvas.height);
        this.ctx.globalAlpha = fraction;
        this.ctx.drawImage(frame2, 0, 0, this.canvas.width, this.canvas.height);
        this.ctx.globalAlpha = 1.0;
      } else {
        const activeFrame = (fraction >= 0.5 && frame2) ? frame2 : frame1;
        this.ctx.globalAlpha = 1.0;
        this.ctx.drawImage(activeFrame, 0, 0, this.canvas.width, this.canvas.height);
      }
    } else if (product.stillImg && product.stillImg.complete) {
      // Seamless fallback to crisp front still while sequence is decoding
      this.ctx.globalAlpha = 1.0;
      this.ctx.drawImage(product.stillImg, 0, 0, this.canvas.width, this.canvas.height);
    }

    // Dynamic Floor Shadow Scaling based on per-frame projected width
    this.updateFloorShadow(clampedP);

    // Live Tab Underline & aria-selected tracking
    this.updateTabIndicator(clampedP);
  }

  updateFloorShadow(p) {
    if (!this.shadowEl) return;
    const product = this.products[this.currentIndex];
    const viewerData = product?.viewer;
    if (!viewerData || !viewerData.widths) return;

    const normIdx = clamp(Math.round(p) - 1, 0, 89);
    const projW = viewerData.widths[normIdx] || viewerData.frontWidth;
    const scale = (projW / viewerData.frontWidth) * 0.96;
    this.shadowEl.style.setProperty('--shadow-scale', scale.toFixed(3));
  }

  updateTabIndicator(p) {
    if (!this.tabLine || !this.tabFront || !this.tabBack) return;
    const parentRect = this.tabFront.parentElement?.getBoundingClientRect();
    if (!parentRect || parentRect.width === 0) return;

    if (this.currentMode === 'flat') {
      const activeBtn = this.tabFlat || this.tabFront;
      const btnRect = activeBtn.getBoundingClientRect();
      const x = btnRect.left - parentRect.left;
      const w = btnRect.width;

      this.tabLine.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      this.tabLine.style.width = `${w.toFixed(1)}px`;

      this.tabFront.classList.remove('active');
      this.tabBack.classList.remove('active');
      this.tabFlat?.classList.add('active');

      this.tabFront.setAttribute('aria-selected', 'false');
      this.tabBack.setAttribute('aria-selected', 'false');
      this.tabFlat?.setAttribute('aria-selected', 'true');
      return;
    }

    if (this.isCurrentMedia3D()) {
      const norm = clamp((p - 1.0) / 89.0, 0, 1);
      const frontRect = this.tabFront.getBoundingClientRect();
      const backRect = this.tabBack.getBoundingClientRect();

      const startX = frontRect.left - parentRect.left;
      const startW = frontRect.width;
      const endX = backRect.left - parentRect.left;
      const endW = backRect.width;

      const currentX = startX + (endX - startX) * norm;
      const currentW = startW + (endW - startW) * norm;

      this.tabLine.style.transform = `translate3d(${currentX.toFixed(1)}px, 0, 0)`;
      this.tabLine.style.width = `${currentW.toFixed(1)}px`;

      const isBack = norm >= 0.5;
      this.tabFront.classList.toggle('active', !isBack);
      this.tabBack.classList.toggle('active', isBack);
      this.tabFlat?.classList.remove('active');

      this.tabFront.setAttribute('aria-selected', !isBack ? 'true' : 'false');
      this.tabBack.setAttribute('aria-selected', isBack ? 'true' : 'false');
      this.tabFlat?.setAttribute('aria-selected', 'false');
    } else {
      const activeBtn = (this.currentMode === 'back') ? this.tabBack : this.tabFront;
      const btnRect = activeBtn.getBoundingClientRect();
      const x = btnRect.left - parentRect.left;
      const w = btnRect.width;

      this.tabLine.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      this.tabLine.style.width = `${w.toFixed(1)}px`;

      this.tabFront.classList.toggle('active', activeBtn === this.tabFront);
      this.tabBack.classList.toggle('active', activeBtn === this.tabBack);
      this.tabFlat?.classList.remove('active');

      this.tabFront.setAttribute('aria-selected', activeBtn === this.tabFront ? 'true' : 'false');
      this.tabBack.setAttribute('aria-selected', activeBtn === this.tabBack ? 'true' : 'false');
      this.tabFlat?.setAttribute('aria-selected', 'false');
    }
  }

  // ==========================================================================
  // Master Progress Tween (t in [0, 1])
  // ==========================================================================
  applyMasterProgress(t) {
    this.t = t;
    const easedT = cubicBezier(t);

    // 1. Fixed blur backdrop wash (opacity only, never animate blur radius)
    // Over 0 to 450ms (t in [0, 0.75])
    const backdropOpacity = clamp(t / 0.75, 0, 1);
    if (this.backdrop) {
      this.backdrop.style.opacity = backdropOpacity.toFixed(3);
    }

    // 2. Main page header and marquee fade out (0 to 120ms, t in [0, 0.20])
    const mainPageOpacity = clamp(1 - (t / 0.20), 0, 1);
    const mainPageShiftY = -8 * (1 - mainPageOpacity);
    if (this.siteHeader) {
      this.siteHeader.style.opacity = mainPageOpacity.toFixed(3);
      this.siteHeader.style.transform = `translate3d(0, ${mainPageShiftY.toFixed(1)}px, 0)`;
      this.siteHeader.style.pointerEvents = (mainPageOpacity < 0.1) ? 'none' : '';
    }
    if (this.marqueeStrip) {
      this.marqueeStrip.style.opacity = mainPageOpacity.toFixed(3);
      this.marqueeStrip.style.transform = `translate3d(0, ${-mainPageShiftY.toFixed(1)}px, 0)`;
    }
    if (this.wordmarkContainer) {
      this.wordmarkContainer.style.opacity = mainPageOpacity.toFixed(3);
    }
    if (this.stageFooterOverlay) {
      this.stageFooterOverlay.style.opacity = mainPageOpacity.toFixed(3);
    }

    // 3. Shared-Element FLIP Morph on Canvas Wrap (0 to 560ms, t in [0, 0.93])
    if (this.canvasWrap && this.sourceRect && this.targetRect) {
      const morphProgress = clamp(easedT, 0, 1);
      const startX = this.sourceRect.left - this.targetRect.left;
      const startY = this.sourceRect.top - this.targetRect.top;
      const startScale = this.sourceRect.width / this.targetRect.width;

      const currentX = startX * (1 - morphProgress);
      const currentY = startY * (1 - morphProgress);
      const currentScale = startScale + (1 - startScale) * morphProgress;

      this.canvasWrap.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(${currentScale.toFixed(4)})`;

      // Cross-dissolve between rail front still and viewer f1 (80ms to 260ms, t in [0.13, 0.43])
      if (this.morphStill) {
        const hasViewerFrame = !!this.getNearestLoadedFrame(this.products[this.currentIndex]?.slug, 1);
        if (!hasViewerFrame) {
          this.morphStill.style.opacity = '1';
        } else if (t < 0.13) {
          this.morphStill.style.opacity = '1';
        } else if (t > 0.43) {
          this.morphStill.style.opacity = '0';
        } else {
          const dissolveProgress = (t - 0.13) / (0.43 - 0.13);
          this.morphStill.style.opacity = (1 - dissolveProgress).toFixed(3);
        }
      }
    }

    // 4. Staggered Viewer UI (320ms to 600ms, t in [0.53, 1.0])
    const stagger = (startTime, duration = 0.25) => {
      return clamp((t - startTime) / duration, 0, 1);
    };

    // Header row (counter & close btn)
    if (this.headerRow) {
      const hT = stagger(0.58, 0.25);
      this.headerRow.style.opacity = hT.toFixed(3);
      this.headerRow.style.transform = `translate3d(0, ${(10 * (1 - hT)).toFixed(1)}px, 0)`;
    }

    // Metadata stack below garment (counter, title, subtitle, tabs)
    if (this.metaStack) {
      const metaT = stagger(0.63, 0.28);
      this.metaStack.style.opacity = metaT.toFixed(3);
      this.metaStack.style.transform = `translate3d(0, ${(12 * (1 - metaT)).toFixed(1)}px, 0)`;
    }

    // Navigation chevrons
    if (this.prevBtn && this.nextBtn) {
      const navT = stagger(0.72, 0.25);
      this.prevBtn.style.opacity = navT.toFixed(3);
      this.nextBtn.style.opacity = navT.toFixed(3);
    }

    // Footer row (brand & view in shop CTA)
    if (this.footerRow) {
      const fT = stagger(0.75, 0.25);
      this.footerRow.style.opacity = fT.toFixed(3);
      this.footerRow.style.transform = `translate3d(0, ${(10 * (1 - fT)).toFixed(1)}px, 0)`;
    }

    // Floor shadow
    if (this.shadowEl) {
      const shT = stagger(0.40, 0.35);
      this.shadowEl.style.opacity = (shT * 0.85).toFixed(3);
    }
  }

  // ==========================================================================
  // Open / Close Lifecycle
  // ==========================================================================
  open(index, sourceEl, updateHistory = true) {
    if (this.state === 'VIEWER' && this.currentIndex === index) return;
    this.currentIndex = index;
    const product = this.products[index];
    if (!product) return;

    this.state = 'OPENING';
    cancelAnimationFrame(this.tweenRaf);
    cancelAnimationFrame(this.inertiaRaf);

    // Restore view from sessionStorage if set, default to front
    const savedView = sessionStorage.getItem('sis_viewer_view');
    const initialMode = (savedView === 'back') ? 'back' : 'front';
    this.currentMode = initialMode;
    this.currentMediaIndex = 0;
    this.p = (initialMode === 'back') ? 90.0 : 1.0;
    this.targetP = this.p;
    this.isTurning = false;

    // Prefetch remaining frames & gallery for this product
    this.prefetchSequence(product.slug);
    this.prefetchGallery(product.slug);

    // Read source geometry once
    this.sourceEl = sourceEl || document.getElementById(`garment-station-${index}`);
    const railCanvas = this.sourceEl ? this.sourceEl.querySelector('.garment-canvas') : null;
    this.sourceRect = railCanvas ? railCanvas.getBoundingClientRect() : null;

    // Prepare modal visibility
    this.modal.classList.add('open');
    this.modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    // Populate texts
    this.updateProductDetails();

    // Setup cross-dissolve still on morph proxy
    if (this.morphStill) {
      this.morphStill.style.backgroundImage = `url(${product.stillUrl})`;
      this.morphStill.style.opacity = '1';
    }

    // Measure target geometry
    this.targetRect = this.canvasWrap.getBoundingClientRect();

    // Render frame 1 immediately
    this.renderCanvas(1.0);

    // Deep link hash
    if (updateHistory) {
      history.pushState({ slug: product.slug }, '', `#${product.slug}`);
    }

    // Check prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.applyMasterProgress(1.0);
      this.state = 'VIEWER';
      this.closeBtn?.focus();
      return;
    }

    // Master tween from current t -> 1.0
    const startT = this.t;
    const startTime = performance.now();
    const duration = OPEN_MS * (1.0 - startT);

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = clamp(elapsed / duration, 0, 1);
      const currentT = startT + (1.0 - startT) * progress;

      this.applyMasterProgress(currentT);

      if (progress < 1.0 && this.state === 'OPENING') {
        this.tweenRaf = requestAnimationFrame(step);
      } else {
        this.state = 'VIEWER';
        this.applyMasterProgress(1.0);
        this.closeBtn?.focus();
      }
    };
    this.tweenRaf = requestAnimationFrame(step);
  }

  close(updateHistory = true) {
    if (this.state === 'HOME') return;
    this.state = 'CLOSING';
    cancelAnimationFrame(this.tweenRaf);
    cancelAnimationFrame(this.inertiaRaf);

    // If on Back (p > 1), ease to front during closing
    if (this.p > 1.0) {
      this.turnToKeyframe('front', 250);
    }

    if (this.galleryImg) {
      this.galleryImg.classList.remove('visible');
      this.galleryImg.style.opacity = '0';
      this.galleryImg.style.visibility = 'hidden';
    }
    if (this.canvas) {
      this.canvas.classList.remove('dimmed');
      this.canvas.style.opacity = '1';
    }

    if (updateHistory && window.location.hash) {
      history.pushState('', '', window.location.pathname + window.location.search);
    }

    // Check prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.applyMasterProgress(0);
      this.state = 'HOME';
      this.modal.classList.remove('open');
      this.modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      this.sourceEl?.focus();
      return;
    }

    // Re-measure target & source in case of viewport change
    if (this.sourceEl) {
      const railCanvas = this.sourceEl.querySelector('.garment-canvas');
      if (railCanvas) this.sourceRect = railCanvas.getBoundingClientRect();
    }
    if (this.canvasWrap) {
      this.targetRect = this.canvasWrap.getBoundingClientRect();
    }

    const startT = this.t;
    const startTime = performance.now();
    const duration = CLOSE_MS * startT;

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = clamp(elapsed / duration, 0, 1);
      const currentT = startT * (1.0 - progress);

      this.applyMasterProgress(currentT);

      if (progress < 1.0 && this.state === 'CLOSING') {
        this.tweenRaf = requestAnimationFrame(step);
      } else {
        this.state = 'HOME';
        this.applyMasterProgress(0);
        this.modal.classList.remove('open');
        this.modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        this.sourceEl?.focus();
      }
    };
    this.tweenRaf = requestAnimationFrame(step);
  }

  // ==========================================================================
  // Front <-> Back Half-Turn Animation
  // ==========================================================================
  turnToKeyframe(targetKey, duration = TURN_MS) {
    const targetP = (targetKey === 'front') ? 1.0 : 90.0;
    if (Math.abs(this.p - targetP) < 0.1) return;

    this.isTurning = true;
    this.turnStartP = this.p;
    this.targetP = targetP;
    this.turnDistance = targetP - this.p;
    this.turnDuration = duration;
    this.turnStartTime = performance.now();

    const step = (now) => {
      if (!this.isTurning) return;
      const elapsed = now - this.turnStartTime;
      const progress = clamp(elapsed / this.turnDuration, 0, 1);
      const eased = easeInOutCubic(progress);

      this.p = this.turnStartP + this.turnDistance * eased;
      this.renderCanvas(this.p);

      if (progress < 1.0) {
        requestAnimationFrame(step);
      } else {
        this.isTurning = false;
        this.p = this.targetP;
        this.renderCanvas(this.p);
      }
    };
    requestAnimationFrame(step);
  }

  toggleFrontBack() {
    if (this.p < 45.0) {
      this.turnToKeyframe('back');
    } else {
      this.turnToKeyframe('front');
    }
  }

  // ==========================================================================
  // Drag / Horizontal Scrub & Swipe
  // ==========================================================================
  setupDragScrub() {
    if (!this.canvasWrap) return;

    let touchStartX = 0;

    const onPointerDown = (e) => {
      if (this.state !== 'VIEWER') return;
      const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
      touchStartX = clientX;
      this.isDragging = true;
      this.dragStartX = clientX;
      this.dragLastX = clientX;

      if (!this.isCurrentMedia3D()) {
        return;
      }

      this.isTurning = false;
      this.dragStartP = this.p;
      this.dragVelocity = 0;
      this.canvasWrap.classList.add('dragging');
      cancelAnimationFrame(this.inertiaRaf);
    };

    const onPointerMove = (e) => {
      if (!this.isDragging) return;
      const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;

      if (!this.isCurrentMedia3D()) {
        return;
      }

      const deltaX = clientX - this.dragLastX;
      this.dragLastX = clientX;

      // Pointer travel of 60% garment width = 89 frames
      const garmentW = this.canvasWrap.offsetWidth || 400;
      const travelSpan = garmentW * 0.60;
      const sensitivity = 89.0 / Math.max(100, travelSpan);

      // Scrub p (drag right turns towards back; drag left turns towards front)
      const rawDeltaP = (clientX - this.dragStartX) * sensitivity;
      let rawP = this.dragStartP + rawDeltaP;

      // Rubber-band resistance at boundaries [1, 90]
      if (rawP < 1.0) {
        rawP = 1.0 - (1.0 - rawP) * 0.22;
      } else if (rawP > 90.0) {
        rawP = 90.0 + (rawP - 90.0) * 0.22;
      }

      this.p = rawP;
      this.dragVelocity = deltaX * sensitivity;
      this.renderCanvas(this.p);
    };

    const onPointerUp = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.canvasWrap.classList.remove('dragging');

      if (!this.isCurrentMedia3D()) {
        const clientX = (e.changedTouches && e.changedTouches[0]?.clientX) || e.clientX || touchStartX;
        const deltaX = clientX - touchStartX;
        if (Math.abs(deltaX) > 40) {
          // Horizontal swipe on photo: cycle pictures of the same cloth!
          this.navigateMedia(deltaX < 0 ? 1 : -1);
        }
        return;
      }

      this.applyDragInertia();
    };

    this.canvasWrap.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);

    this.canvasWrap.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);
  }

  applyDragInertia() {
    const step = () => {
      if (this.isDragging || this.isTurning) return;

      this.p += this.dragVelocity;
      this.dragVelocity *= 0.90; // friction

      // Clamp with rubber-band recovery
      if (this.p < 1.0) {
        this.p += (1.0 - this.p) * 0.25;
      } else if (this.p > 90.0) {
        this.p += (90.0 - this.p) * 0.25;
      }

      this.renderCanvas(this.p);

      if (Math.abs(this.dragVelocity) > 0.05) {
        this.inertiaRaf = requestAnimationFrame(step);
      } else {
        // Magnetic snap to nearest keyframe (1.0 or 90.0)
        const isBack = this.p >= 45.0;
        const snapTarget = isBack ? 'back' : 'front';
        this.currentMode = snapTarget;
        this.turnToKeyframe(snapTarget, 380);
      }
    };
    this.inertiaRaf = requestAnimationFrame(step);
  }

  // ==========================================================================
  // Gallery & Media Navigation (Cycles pictures of the SAME cloth)
  // ==========================================================================
  getCurrentMediaList() {
    const product = this.products[this.currentIndex];
    if (!product) return [];
    const gallery = product.gallery || {};
    const mode = this.currentMode || 'front';
    const list = gallery[mode];
    if (list && list.length > 0) return list;

    if (mode === 'flat') {
      return [{ type: 'image', url: `/assets/gallery/${product.slug}/flat-front.webp`, label: 'Flat Lay Front' }];
    }
    return [{ type: '3d', label: '3D Turntable' }];
  }

  isCurrentMedia3D() {
    const list = this.getCurrentMediaList();
    const item = list[this.currentMediaIndex];
    return item && item.type === '3d';
  }

  setMode(mode) {
    if (this.currentMode === mode && this.currentMediaIndex === 0) return;
    this.currentMode = mode;
    this.currentMediaIndex = 0;

    if (mode === 'front') {
      this.turnToKeyframe('front', 400);
    } else if (mode === 'back') {
      this.turnToKeyframe('back', 400);
    }

    this.renderCurrentMedia();
    this.updateTabIndicator(this.p);
  }

  navigateMedia(direction) {
    if (this.state !== 'VIEWER') return;
    const list = this.getCurrentMediaList();
    const count = list.length;
    if (count <= 1) return;

    const newIndex = (this.currentMediaIndex + direction + count) % count;
    this.setMediaIndex(newIndex, direction);
  }

  setMediaIndex(index, direction = 1) {
    const list = this.getCurrentMediaList();
    if (index < 0 || index >= list.length) return;
    this.currentMediaIndex = index;
    this.renderCurrentMedia(direction);
  }

  renderCurrentMedia(direction = 0) {
    const list = this.getCurrentMediaList();
    const currentItem = list[this.currentMediaIndex] || list[0];
    const is3D = currentItem?.type === '3d';

    // Update Counter (e.g. 01 / 03)
    if (this.counterEl) {
      const idxStr = String(this.currentMediaIndex + 1).padStart(2, '0');
      const totalStr = String(list.length).padStart(2, '0');
      this.counterEl.textContent = `${idxStr} / ${totalStr}`;
    }

    // Render Media Dots
    this.renderMediaDots(list);

    if (is3D) {
      if (this.galleryImg) {
        this.galleryImg.classList.remove('visible');
        this.galleryImg.style.opacity = '0';
        this.galleryImg.style.visibility = 'hidden';
      }
      if (this.canvas) {
        this.canvas.classList.remove('dimmed');
        this.canvas.style.opacity = '1';
      }
      if (this.shadowEl) {
        this.shadowEl.style.opacity = '0.85';
      }

      if (this.currentMode === 'front' && this.p > 45) {
        this.turnToKeyframe('front', 350);
      } else if (this.currentMode === 'back' && this.p < 45) {
        this.turnToKeyframe('back', 350);
      } else {
        this.renderCanvas(this.p);
      }
    } else {
      if (this.canvas) {
        this.canvas.classList.add('dimmed');
        this.canvas.style.opacity = '0';
      }
      if (this.galleryImg) {
        const isFlat = this.currentMode === 'flat';
        if (isFlat) {
          this.galleryImg.classList.add('is-flat');
        } else {
          this.galleryImg.classList.remove('is-flat');
        }

        if (direction !== 0) {
          this.galleryImg.style.transition = 'transform 180ms ease, opacity 180ms ease';
          this.galleryImg.style.transform = `translate3d(${-direction * 25}px, 0, 0) scale(0.95)`;
          this.galleryImg.style.opacity = '0';

          setTimeout(() => {
            this.galleryImg.src = currentItem.url;
            this.galleryImg.style.transition = 'none';
            this.galleryImg.style.transform = `translate3d(${direction * 25}px, 0, 0) scale(0.95)`;

            requestAnimationFrame(() => {
              this.galleryImg.style.transition = 'transform 260ms cubic-bezier(.22, 1, .36, 1), opacity 260ms ease';
              this.galleryImg.classList.add('visible');
              this.galleryImg.style.visibility = 'visible';
              this.galleryImg.style.opacity = isFlat ? '0.98' : '1';
              this.galleryImg.style.transform = isFlat ? 'scale(0.98)' : 'scale(1)';
            });
          }, 180);
        } else {
          this.galleryImg.src = currentItem.url;
          this.galleryImg.classList.add('visible');
          this.galleryImg.style.visibility = 'visible';
          this.galleryImg.style.opacity = isFlat ? '0.98' : '1';
          this.galleryImg.style.transform = isFlat ? 'scale(0.98)' : 'scale(1)';
        }
      }

      if (this.shadowEl) {
        this.shadowEl.style.opacity = (this.currentMode === 'flat') ? '0' : '0.4';
      }
    }

    this.updateTabIndicator(this.p);
  }

  renderMediaDots(list) {
    if (!this.mediaDotsContainer) return;
    if (!list || list.length <= 1) {
      this.mediaDotsContainer.innerHTML = '';
      return;
    }

    this.mediaDotsContainer.innerHTML = list.map((item, idx) => `
      <button 
        type="button"
        class="viewer-media-dot ${idx === this.currentMediaIndex ? 'active' : ''}" 
        data-dot-index="${idx}"
        aria-label="View photo ${idx + 1}"
      ></button>
    `).join('');

    const dots = this.mediaDotsContainer.querySelectorAll('.viewer-media-dot');
    dots.forEach(dot => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetIdx = parseInt(dot.getAttribute('data-dot-index'), 10);
        if (!isNaN(targetIdx) && targetIdx !== this.currentMediaIndex) {
          const dir = targetIdx > this.currentMediaIndex ? 1 : -1;
          this.setMediaIndex(targetIdx, dir);
        }
      });
    });
  }

  // Programmatic product navigation
  navigateProduct(direction) {
    if (this.state !== 'VIEWER') return;
    const count = this.products.length;
    const newIndex = (this.currentIndex + direction + count) % count;

    // Slide transition animation
    const outgoingWrap = this.canvasWrap;
    if (outgoingWrap) {
      outgoingWrap.style.transition = 'transform 220ms cubic-bezier(.22, 1, .36, 1), opacity 220ms ease';
      outgoingWrap.style.transform = `translate3d(${-direction * 40}px, 0, 0)`;
      outgoingWrap.style.opacity = '0';
    }

    setTimeout(() => {
      this.currentIndex = newIndex;
      this.currentMode = 'front';
      this.currentMediaIndex = 0;
      this.p = 1.0;
      this.targetP = 1.0;
      this.isTurning = false;

      const product = this.products[newIndex];
      this.prefetchSequence(product.slug);
      this.prefetchGallery(product.slug);
      this.updateProductDetails();
      this.updateTabIndicator(1.0);
      this.renderCanvas(1.0);

      // Incoming slide
      if (outgoingWrap) {
        outgoingWrap.style.transition = 'none';
        outgoingWrap.style.transform = `translate3d(${direction * 40}px, 0, 0)`;
        outgoingWrap.style.opacity = '0';

        requestAnimationFrame(() => {
          outgoingWrap.style.transition = 'transform 260ms cubic-bezier(.22, 1, .36, 1), opacity 260ms ease';
          outgoingWrap.style.transform = 'translate3d(0, 0, 0)';
          outgoingWrap.style.opacity = '1';
        });
      }

      history.replaceState({ slug: product.slug }, '', `#${product.slug}`);
    }, 220);
  }

  updateProductDetails() {
    const product = this.products[this.currentIndex];
    if (!product) return;

    if (this.titleEl) {
      this.titleEl.textContent = product.name.toUpperCase();
    }
    if (this.subtitleEl) {
      this.subtitleEl.textContent = product.subtitle;
    }
    if (this.shopLink) {
      const handle = product.handle || product.slug;
      this.shopLink.href = `/products/${handle}/`;
      this.shopLink.setAttribute('aria-label', `View details for ${product.name}`);
    }

    // Update Commerce elements
    if (this.atcPrice) {
      this.atcPrice.textContent = product.priceFormatted || product.price || '$85.00';
    }
    this.selectedQty = 1;
    if (this.qtyVal) this.qtyVal.textContent = '1';
    this.selectedSize = 'L';
    this.sizeChips?.forEach(chip => {
      const isL = (chip.dataset.size === 'L');
      chip.classList.toggle('active', isL);
      chip.setAttribute('aria-checked', isL ? 'true' : 'false');
    });

    this.injectSpeculationRules(product.handle || product.slug);
    this.renderCurrentMedia();
  }

  handleAddToCart(instantCheckout = false) {
    const product = this.products[this.currentIndex];
    if (!product || !this.cartManager) return;

    const size = this.selectedSize || 'L';
    const quantity = this.selectedQty || 1;
    const priceFormatted = product.priceFormatted || product.price || '$85.00';
    const priceNumber = product.priceNumber || (typeof product.price === 'string' ? parseFloat(product.price.replace(/[^0-9.]/g, '')) : 85.0);
    const stillUrl = product.stillUrl || (product.gallery && product.gallery.front && product.gallery.front[0] && product.gallery.front[0].url) || '';

    this.cartManager.addItem({
      handle: product.handle || product.slug,
      slug: product.slug,
      name: product.name,
      priceNumber: priceNumber,
      priceFormatted: priceFormatted,
      size: size,
      quantity: quantity,
      stillUrl: stillUrl
    });

    if (this.btnAtc) {
      this.btnAtc.classList.add('added');
      if (this.atcText) this.atcText.textContent = 'Added ✓';
      setTimeout(() => {
        this.btnAtc.classList.remove('added');
        if (this.atcText) this.atcText.textContent = 'Add to Bag';
      }, 1500);
    }

    if (this.cartManager.openDrawer) {
      this.cartManager.openDrawer();
    }
  }

  openSizeChart() {
    const product = this.products[this.currentIndex];
    if (!product || !this.scModal) return;

    if (this.scTitle) {
      const unit = product.sizeChart?.unit || 'inches';
      this.scTitle.textContent = `Size Guide (${unit.toUpperCase()})`;
    }
    if (this.scSubtitle) {
      this.scSubtitle.textContent = product.name;
    }

    if (this.scBody) {
      const sc = product.sizeChart || {
        unit: 'inches',
        columns: ['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'],
        rows: [
          ['S', '44.0', '28.5', '21.5', '8.5'],
          ['M', '46.5', '29.5', '22.5', '9.0'],
          ['L', '49.0', '30.5', '23.5', '9.5'],
          ['XL', '51.5', '31.5', '24.5', '10.0'],
          ['2XL', '54.0', '32.5', '25.5', '10.5']
        ]
      };

      const thead = `<thead><tr>${sc.columns.map(c => `<th>${c}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${sc.rows.map(r => `<tr>${r.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>`;

      this.scBody.innerHTML = `
        <table class="viewer-table">
          ${thead}
          ${tbody}
        </table>
        <p style="margin-top: 16px; font-size: 11px; opacity: 0.7; line-height: 1.5; text-align: left;">
          All measurements are taken flat in ${sc.unit || 'inches'}. All garments feature our signature luxury oversized cut. Take your normal size for an editorial relaxed drape, or size down for a classic fit.
        </p>
      `;
    }

    this.scModal.classList.add('open');
    this.scModal.setAttribute('aria-hidden', 'false');
  }

  closeSizeChart() {
    if (!this.scModal) return;
    this.scModal.classList.remove('open');
    this.scModal.setAttribute('aria-hidden', 'true');
  }

  injectSpeculationRules(handle) {
    if (!handle) return;
    const url = `/products/${handle}/`;
    try {
      let script = document.getElementById('sis-speculation-rules');
      if (!script) {
        script = document.createElement('script');
        script.id = 'sis-speculation-rules';
        script.type = 'speculationrules';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify({
        prerender: [{ source: 'list', urls: [url] }]
      });

      let prefetch = document.getElementById('sis-prefetch-pdp');
      if (!prefetch) {
        prefetch = document.createElement('link');
        prefetch.id = 'sis-prefetch-pdp';
        prefetch.rel = 'prefetch';
        document.head.appendChild(prefetch);
      }
      prefetch.href = url;
    } catch (_) {}
  }
}
