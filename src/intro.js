// ==========================================================================
// STACK IN SILENCE — Brand Intro Playback & Seamless Stage Handoff
// Driven by single master progress state with Aligned & Dissolve handoffs
// ==========================================================================

const MANIFEST_URL = '/assets/intro/intro.manifest.json';
const SEEN_KEY = 'sis_intro_seen_at';
const SKIP_SESSION_KEY = 'sis_intro_skip';
const MUTE_KEY = 'sis_intro_muted';

const READY_TIMEOUT_MS = 4000;
const IDLE_AUTOSTART_MS = 3000;
const SKIP_REVEAL_MS = 800;
const AUDIO_FADEOUT_MS = 300;
const DISSOLVE_MS = 450;
const ALIGNED_MS = 1300;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// Exact cubic-bezier(0.22, 1, 0.36, 1) evaluator (matches --ease-luxury)
function easeLuxury(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const cx1 = 0.22, cy1 = 1.0, cx2 = 0.36, cy2 = 1.0;
  const sampleX = (t) => ((3 * (1 - t) * (1 - t) * t * cx1) + (3 * (1 - t) * t * t * cx2) + (t * t * t));
  const sampleY = (t) => ((3 * (1 - t) * (1 - t) * t * cy1) + (3 * (1 - t) * t * t * cy2) + (t * t * t));
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 8; i++) {
    t = (lo + hi) * 0.5;
    if (sampleX(t) < x) lo = t;
    else hi = t;
  }
  return sampleY(t);
}

export class IntroController {
  constructor(options = {}) {
    this.onHandoffComplete = options.onHandoffComplete || (() => {});
    this.onWarmupSequences = options.onWarmupSequences || (() => {});

    this.state = 'IDLE_POSTER'; // IDLE_POSTER | PLAYING | HANDOFF | DONE
    this.progress = 0; // master playback progress [0..1]
    this.handoffProgress = 0; // handoff progress [0..1]
    this.manifest = null;
    this.isReady = false;
    this.wasPlayingBeforeHide = false;
    this.resizeRaf = null;
    this.playbackRaf = null;
    this.handoffRaf = null;
    this.readyTimer = null;
    this.idleTimer = null;
    this.skipTimer = null;

    this.root = document.documentElement;
    this.appEl = document.getElementById('app');
    this.overlay = document.getElementById('intro-overlay');
    this.posterEl = document.getElementById('intro-poster');
    this.video = document.getElementById('intro-video');
    this.enterWrap = document.getElementById('intro-enter-wrap');
    this.enterBtn = document.getElementById('intro-enter-btn');
    this.skipBtn = document.getElementById('intro-skip-btn');
    this.muteBtn = document.getElementById('intro-mute-btn');
    this.lightVeil = document.getElementById('intro-light-veil');

    this.liveEls = null;
    this.liveRects = null;
    this.alignedMetrics = null;
  }

  init() {
    if (!this.overlay || !this.video || !this.root.classList.contains('intro-on')) {
      this.state = 'DONE';
      return;
    }

    // Keep live store mounted & measurable underneath, non-interactive during intro
    if (this.appEl) {
      this.appEl.inert = true;
      this.appEl.setAttribute('aria-hidden', 'true');
    }

    this.cacheLiveElements();
    this.warmupCriticalAssets();
    this.loadManifest();
    this.bindEvents();

    // Readiness watchdog: if video cannot play through within 4s, fade cleanly to store
    this.readyTimer = setTimeout(() => {
      if (this.state === 'IDLE_POSTER' && !this.isReady) {
        this.markSeen();
        this.startDissolve();
      }
    }, READY_TIMEOUT_MS);

    if (this.video.readyState >= 4) {
      this.onCanPlayThrough();
    }
  }

  cacheLiveElements() {
    const chrome = [
      document.querySelector('.site-header'),
      document.querySelector('.stage-tagline'),
      document.querySelector('.stage-footer-overlay'),
      document.querySelector('.quick-catalog-pill'),
      document.querySelector('.marquee-strip'),
    ].filter(Boolean);

    this.liveEls = {
      cleanPlate: document.getElementById('clean-plate-img'),
      wordmark: document.querySelector('.stage-wordmark-img'),
      rail: document.querySelector('.rail-extension-line'),
      garments: [0, 1, 2].map((i) => document.querySelector(`#garment-station-${i} .garment-canvas-wrap`)),
      shadows: [0, 1, 2].map((i) => document.getElementById(`shadow-${i}`)),
      chrome,
    };
  }

  warmupCriticalAssets() {
    const urls = [
      '/assets/clean_plate.webp',
      '/assets/wordmark_clean.png',
      '/assets/stills/arch-longsleeve.webp',
      '/assets/stills/all-we-need-tee.webp',
      '/assets/stills/money-rose-shirt.webp',
    ];
    urls.forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }

  async loadManifest() {
    try {
      const res = await fetch(MANIFEST_URL);
      if (res.ok) {
        this.manifest = await res.json();
      }
    } catch (_) {}
  }

  markSeen() {
    try {
      localStorage.setItem(SEEN_KEY, String(Date.now()));
      sessionStorage.setItem(SKIP_SESSION_KEY, '1');
    } catch (_) {}
  }

  getRememberedMute() {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  saveMuteChoice(muted) {
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (_) {}
  }

  updateMuteUI(muted) {
    if (!this.muteBtn) return;
    this.muteBtn.classList.toggle('is-muted', muted);
    this.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    this.muteBtn.setAttribute('aria-label', muted ? 'Unmute soundtrack' : 'Mute soundtrack');
  }

  bindEvents() {
    this.onCanPlayThroughBound = () => this.onCanPlayThrough();
    this.video.addEventListener('canplaythrough', this.onCanPlayThroughBound, { once: true });

    this.onVideoErrorBound = () => {
      if (this.state === 'IDLE_POSTER' || this.state === 'PLAYING') {
        this.markSeen();
        this.startDissolve();
      }
    };
    this.video.addEventListener('error', this.onVideoErrorBound);

    this.onVideoEndedBound = () => this.onPlaybackEnded();
    this.video.addEventListener('ended', this.onVideoEndedBound);

    this.onEnterClickBound = (e) => {
      e.stopPropagation();
      this.startPlayback({ activated: true });
    };
    this.enterBtn?.addEventListener('click', this.onEnterClickBound);

    this.onSkipClickBound = (e) => {
      e.stopPropagation();
      this.skip();
    };
    this.skipBtn?.addEventListener('click', this.onSkipClickBound);

    this.onMuteClickBound = (e) => {
      e.stopPropagation();
      const nextMuted = !this.video.muted;
      this.video.muted = nextMuted;
      if (!nextMuted) this.video.volume = 1;
      this.updateMuteUI(nextMuted);
      this.saveMuteChoice(nextMuted);
    };
    this.muteBtn?.addEventListener('click', this.onMuteClickBound);

    this.onKeyDownBound = (e) => {
      if (this.state === 'IDLE_POSTER') {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
          if (e.target === this.muteBtn) return;
          e.preventDefault();
          this.startPlayback({ activated: true });
        } else if (e.key === 'Escape') {
          e.preventDefault();
          this.skip();
        }
      } else if (this.state === 'PLAYING' && e.key === 'Escape') {
        e.preventDefault();
        this.skip();
      }
    };
    window.addEventListener('keydown', this.onKeyDownBound);

    this.onWheelBound = (e) => {
      if (this.state === 'IDLE_POSTER' && e.deltaY > 8) {
        this.startPlayback({ activated: false });
      }
    };
    window.addEventListener('wheel', this.onWheelBound, { passive: true });

    let touchStartY = null;
    this.onTouchStartBound = (e) => {
      if (e.touches && e.touches.length) touchStartY = e.touches[0].clientY;
    };
    this.onTouchEndBound = (e) => {
      if (touchStartY === null || this.state !== 'IDLE_POSTER') return;
      const endY = (e.changedTouches && e.changedTouches[0]?.clientY) ?? touchStartY;
      if (touchStartY - endY > 24) {
        this.startPlayback({ activated: false });
      }
      touchStartY = null;
    };
    this.overlay.addEventListener('touchstart', this.onTouchStartBound, { passive: true });
    this.overlay.addEventListener('touchend', this.onTouchEndBound, { passive: true });

    this.onVisibilityBound = () => {
      if (this.state === 'IDLE_POSTER') {
        if (document.hidden) {
          clearTimeout(this.idleTimer);
        } else if (this.isReady) {
          clearTimeout(this.idleTimer);
          this.idleTimer = setTimeout(() => {
            if (this.state === 'IDLE_POSTER' && !document.hidden) {
              this.startPlayback({ activated: false });
            }
          }, IDLE_AUTOSTART_MS);
        }
        return;
      }
      if (this.state !== 'PLAYING') return;
      if (document.hidden) {
        this.wasPlayingBeforeHide = !this.video.paused;
        this.video.pause();
      } else if (this.wasPlayingBeforeHide) {
        this.video.play().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', this.onVisibilityBound);

    this.onResizeBound = () => {
      if (this.resizeRaf) return;
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = null;
        if (this.state === 'HANDOFF' && this.root.classList.contains('intro-handoff-aligned')) {
          this.computeAlignedGeometry(true);
          this.applyAlignedFrame(performance.now() - (this.handoffStartTime || performance.now()));
        }
      });
    };
    window.addEventListener('resize', this.onResizeBound, { passive: true });
  }

  onCanPlayThrough() {
    if (this.isReady || this.state !== 'IDLE_POSTER') return;
    this.isReady = true;
    clearTimeout(this.readyTimer);

    this.enterWrap?.classList.add('ready');
    this.enterBtn?.focus({ preventScroll: true });

    // Background-warm heavy sequence frames now that intro media has buffered
    this.onWarmupSequences();

    // 3s idle muted autostart
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (this.state === 'IDLE_POSTER' && !document.hidden) {
        this.startPlayback({ activated: false });
      }
    }, IDLE_AUTOSTART_MS);
  }

  async startPlayback({ activated }) {
    if (this.state !== 'IDLE_POSTER') return;
    this.state = 'PLAYING';

    clearTimeout(this.readyTimer);
    clearTimeout(this.idleTimer);
    this.markSeen();
    this.onWarmupSequences();

    const wantMuted = this.getRememberedMute() || !activated;
    this.video.muted = wantMuted;
    this.video.volume = 1;
    this.updateMuteUI(wantMuted);

    this.enterWrap?.classList.add('hidden');
    this.muteBtn?.classList.add('visible');

    try {
      await this.video.play();
    } catch (_) {
      // Autoplay blocked unmuted playback: cleanly start muted and update toggle
      this.video.muted = true;
      this.updateMuteUI(true);
      try {
        await this.video.play();
      } catch (__) {
        this.startDissolve();
        return;
      }
    }

    this.video.classList.add('active');
    if (this.posterEl) this.posterEl.style.opacity = '0';

    this.skipTimer = setTimeout(() => {
      if (this.state === 'PLAYING') {
        this.skipBtn?.classList.add('visible');
      }
    }, SKIP_REVEAL_MS);

    this.trackProgress();
  }

  trackProgress() {
    const dur = (this.manifest && this.manifest.duration) || this.video.duration || 7.9333;
    const onStep = () => {
      if (this.state !== 'PLAYING') return;
      this.progress = clamp((this.video.currentTime || 0) / dur, 0, 1);
      if ('requestVideoFrameCallback' in this.video) {
        this.video.requestVideoFrameCallback(onStep);
      } else {
        this.playbackRaf = requestAnimationFrame(onStep);
      }
    };
    if ('requestVideoFrameCallback' in this.video) {
      this.video.requestVideoFrameCallback(onStep);
    } else {
      this.playbackRaf = requestAnimationFrame(onStep);
    }
  }

  onPlaybackEnded() {
    if (this.state !== 'PLAYING') return;
    this.progress = 1;
    cancelAnimationFrame(this.playbackRaf);
    clearTimeout(this.skipTimer);

    // Silence & hide playback controls cleanly before handoff
    this.video.muted = true;
    this.muteBtn?.classList.remove('visible');
    this.skipBtn?.classList.remove('visible');

    const isLandscapeDesktop = window.innerWidth > window.innerHeight && window.innerWidth >= 768;
    if (isLandscapeDesktop && this.manifest) {
      this.startAlignedHandoff();
    } else {
      this.startDissolve();
    }
  }

  skip() {
    if (this.state !== 'IDLE_POSTER' && this.state !== 'PLAYING') return;
    clearTimeout(this.readyTimer);
    clearTimeout(this.idleTimer);
    clearTimeout(this.skipTimer);
    cancelAnimationFrame(this.playbackRaf);
    this.markSeen();

    this.enterWrap?.classList.add('hidden');
    this.muteBtn?.classList.remove('visible');
    this.skipBtn?.classList.remove('visible');

    if (this.state === 'PLAYING' && !this.video.muted && !this.video.paused) {
      const startVol = this.video.volume;
      const startTime = performance.now();
      const fadeAudio = (now) => {
        const u = clamp((now - startTime) / AUDIO_FADEOUT_MS, 0, 1);
        this.video.volume = startVol * (1 - u);
        if (u < 1) {
          requestAnimationFrame(fadeAudio);
        } else {
          this.video.muted = true;
          this.video.pause();
        }
      };
      requestAnimationFrame(fadeAudio);
    } else {
      this.video.muted = true;
      this.video.pause();
    }

    this.startDissolve();
  }

  // Compute exact viewport rect mapping for object-fit: cover + object-position: 50% 40%
  videoRectFromNorm([nx, ny, nw, nh], Vw, Vh, oxBase = 0, oyBase = 0) {
    const Iw = this.manifest.width || 1280;
    const Ih = this.manifest.height || 720;
    const [px, py] = this.manifest.objectPosition || [0.5, 0.4];
    const coverScale = Math.max(Vw / Iw, Vh / Ih);
    const Rw = Iw * coverScale;
    const Rh = Ih * coverScale;
    const Ox = oxBase + (Vw - Rw) * px;
    const Oy = oyBase + (Vh - Rh) * py;
    return {
      x: Ox + nx * Rw,
      y: Oy + ny * Rh,
      w: nw * Rw,
      h: nh * Rh,
    };
  }

  computeAlignedGeometry(resetFirst = false) {
    if (!this.manifest || !this.liveEls) return;
    const { wordmark, rail, garments } = this.liveEls;
    const oRect = this.overlay ? this.overlay.getBoundingClientRect() : null;
    const Vw = oRect && oRect.width ? oRect.width : window.innerWidth;
    const Vh = oRect && oRect.height ? oRect.height : window.innerHeight;
    const oxBase = oRect ? oRect.left : 0;
    const oyBase = oRect ? oRect.top : 0;

    if (resetFirst) {
      if (wordmark) wordmark.style.transform = 'none';
      if (rail) rail.style.transform = 'none';
      garments.forEach((g) => {
        if (g) g.style.transform = 'none';
      });
    }

    const ff = this.manifest.finalFrame;
    const wmLive = wordmark ? wordmark.getBoundingClientRect() : null;
    const railLive = rail ? rail.getBoundingClientRect() : null;
    const gLives = garments.map((g) => (g ? g.getBoundingClientRect() : null));

    let wmOffset = { tx: 0, ty: 0, scale: 1 };
    if (wmLive && wmLive.width > 0) {
      const vr = this.videoRectFromNorm(ff.wordmark.bbox, Vw, Vh, oxBase, oyBase);
      const scale = Math.sqrt((vr.w / wmLive.width) * (vr.h / wmLive.height));
      const vcx = vr.x + vr.w * 0.5;
      const vcy = vr.y + vr.h * 0.5;
      const lcx = wmLive.left + wmLive.width * 0.5;
      const lcy = wmLive.top + wmLive.height * 0.5;
      wmOffset = { tx: vcx - lcx, ty: vcy - lcy, scale };
    }

    let railOffset = { ty: 0 };
    if (railLive) {
      const Iw = this.manifest.width || 1280;
      const Ih = this.manifest.height || 720;
      const [, py] = this.manifest.objectPosition || [0.5, 0.4];
      const coverScale = Math.max(Vw / Iw, Vh / Ih);
      const Rh = Ih * coverScale;
      const Oy = oyBase + (Vh - Rh) * py;
      const vRailCy = Oy + ff.rail.centerY * Rh;
      const lRailCy = railLive.top + railLive.height * 0.5;
      railOffset = { ty: vRailCy - lRailCy };
    }

    const garmentOffsets = garments.map((_, idx) => {
      const lr = gLives[idx];
      const fg = ff.garments[idx];
      if (!lr || !fg || lr.width <= 0) return { tx: 0, ty: 0, scale: 1 };

      const vr = this.videoRectFromNorm(fg.bbox, Vw, Vh, oxBase, oyBase);
      const [sx, sy, sw, sh] = fg.liveSpriteContentBox || [0, 0, 1, 1];
      const cw = sw * lr.width;
      const ch = sh * lr.height;
      const scale = Math.sqrt((vr.w / cw) * (vr.h / ch));

      const cx0 = lr.left + lr.width * 0.5;
      const cy0 = lr.top + lr.height * 0.5;
      const ccx = lr.left + (sx + sw * 0.5) * lr.width;
      const ccy = lr.top + (sy + sh * 0.5) * lr.height;

      const vcx = vr.x + vr.w * 0.5;
      const vcy = vr.y + vr.h * 0.5;
      return {
        tx: vcx - cx0 - (ccx - cx0) * scale,
        ty: vcy - cy0 - (ccy - cy0) * scale,
        scale,
      };
    });

    this.alignedMetrics = { wmOffset, railOffset, garmentOffsets };
  }

  startAlignedHandoff() {
    this.state = 'HANDOFF';
    this.root.classList.add('intro-handoff-aligned');
    this.computeAlignedGeometry(false);

    const { cleanPlate, wordmark, rail, garments, shadows, chrome } = this.liveEls;
    const setHandoffPrep = (el) => {
      if (!el) return;
      el.style.transition = 'none';
      el.style.transformOrigin = '50% 50%';
      el.style.willChange = 'transform, opacity';
    };
    setHandoffPrep(wordmark);
    setHandoffPrep(rail);
    garments.forEach(setHandoffPrep);
    if (cleanPlate) cleanPlate.style.willChange = 'opacity';
    if (this.overlay) this.overlay.style.willChange = 'opacity';
    chrome.forEach((el) => {
      el.style.transition = 'none';
      el.style.willChange = 'transform, opacity';
    });

    const startTime = performance.now();
    this.handoffStartTime = startTime;
    const step = (now) => {
      const ms = now - startTime;
      this.applyAlignedFrame(ms);
      if (ms < ALIGNED_MS) {
        this.handoffRaf = requestAnimationFrame(step);
      } else {
        this.finish();
      }
    };
    this.applyAlignedFrame(0);
    this.handoffRaf = requestAnimationFrame(step);
  }

  applyAlignedFrame(ms) {
    this.handoffProgress = clamp(ms / ALIGNED_MS, 0, 1);
    const { cleanPlate, wordmark, rail, garments, shadows, chrome } = this.liveEls;
    const { wmOffset, railOffset, garmentOffsets } = this.alignedMetrics;

    // 0-350ms: Live layers fade 0->1 over video while video fades 1->0
    const revealT = clamp(ms / 350, 0, 1);
    this.overlay.style.opacity = (1 - revealT).toFixed(3);
    if (cleanPlate) cleanPlate.style.opacity = revealT.toFixed(3);

    // Brief +6% brightness ease (lights coming up cleanly via compositor opacity)
    if (this.lightVeil) {
      const lightU = ms < 280 ? ms / 280 : 1 - clamp((ms - 280) / 520, 0, 1);
      this.lightVeil.style.opacity = clamp(lightU, 0, 1).toFixed(3);
    }

    // 250-1100ms: Wordmark + rail first, garments staggered 70ms left->right
    const glideProgress = (startMs, endMs) => easeLuxury(clamp((ms - startMs) / (endMs - startMs), 0, 1));

    const wmG = glideProgress(250, 960);
    if (wordmark) {
      const inv = 1 - wmG;
      const tx = wmOffset.tx * inv;
      const ty = wmOffset.ty * inv;
      const s = 1 + (wmOffset.scale - 1) * inv;
      wordmark.style.opacity = revealT.toFixed(3);
      wordmark.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
    }

    if (rail) {
      const inv = 1 - wmG;
      rail.style.opacity = revealT.toFixed(3);
      rail.style.transform = `translate3d(0, ${(railOffset.ty * inv).toFixed(2)}px, 0)`;
    }

    garments.forEach((g, i) => {
      if (!g) return;
      const startMs = 250 + i * 70;
      const endMs = 960 + i * 70; // i=2 finishes at 1100ms
      const gG = glideProgress(startMs, endMs);
      const inv = 1 - gG;
      const o = garmentOffsets[i];
      g.style.opacity = revealT.toFixed(3);
      g.style.transform = `translate3d(${(o.tx * inv).toFixed(2)}px, ${(o.ty * inv).toFixed(2)}px, 0) scale(${(1 + (o.scale - 1) * inv).toFixed(4)})`;

      if (shadows[i]) {
        const shT = clamp((ms - (startMs + 80)) / (endMs - (startMs + 80)), 0, 1);
        shadows[i].style.opacity = shT.toFixed(3);
      }
    });

    // 700-1300ms: UI chrome staggers in 60ms apart
    chrome.forEach((el, idx) => {
      const cStart = 700 + idx * 60;
      const cT = easeLuxury(clamp((ms - cStart) / 420, 0, 1));
      const ySign = el.classList.contains('site-header') ? -1 : 1;
      el.style.opacity = cT.toFixed(3);
      el.style.transform = `translate3d(0, ${(ySign * 10 * (1 - cT)).toFixed(2)}px, 0)`;
    });
  }

  startDissolve() {
    this.state = 'HANDOFF';
    this.root.classList.add('intro-handoff-dissolve');

    const { chrome } = this.liveEls || { chrome: [] };
    if (this.overlay) this.overlay.style.willChange = 'opacity';
    chrome.forEach((el) => {
      el.style.transition = 'none';
      el.style.willChange = 'transform, opacity';
    });

    const startTime = performance.now();
    this.handoffStartTime = startTime;
    const step = (now) => {
      const ms = now - startTime;
      const u = clamp(ms / DISSOLVE_MS, 0, 1);
      this.handoffProgress = u;
      this.overlay.style.opacity = (1 - easeLuxury(u)).toFixed(3);

      chrome.forEach((el, idx) => {
        const cStart = 120 + idx * 60;
        const cT = easeLuxury(clamp((ms - cStart) / 330, 0, 1));
        const ySign = el.classList.contains('site-header') ? -1 : 1;
        el.style.opacity = cT.toFixed(3);
        el.style.transform = `translate3d(0, ${(ySign * 10 * (1 - cT)).toFixed(2)}px, 0)`;
      });

      if (u < 1) {
        this.handoffRaf = requestAnimationFrame(step);
      } else {
        this.finish();
      }
    };
    this.handoffRaf = requestAnimationFrame(step);
  }

  finish() {
    if (this.state === 'DONE') return;
    this.state = 'DONE';
    cancelAnimationFrame(this.playbackRaf);
    cancelAnimationFrame(this.handoffRaf);

    // Clear temporary handoff inline styles & will-change
    if (this.liveEls) {
      const { cleanPlate, wordmark, rail, garments, shadows, chrome } = this.liveEls;
      [cleanPlate, wordmark, rail, ...garments, ...shadows, ...chrome, this.lightVeil].forEach((el) => {
        if (!el) return;
        el.style.transform = '';
        el.style.opacity = '';
        el.style.transition = '';
        el.style.transformOrigin = '';
        el.style.willChange = '';
      });
    }

    // Remove listeners
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('wheel', this.onWheelBound);
    window.removeEventListener('resize', this.onResizeBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);

    // Dispose video decoder & remove overlay cleanly
    if (this.video) {
      this.video.pause();
      this.video.removeAttribute('src');
      Array.from(this.video.querySelectorAll('source')).forEach((s) => s.remove());
      this.video.load();
      this.video.remove();
    }
    this.overlay?.remove();

    this.root.classList.remove('intro-on', 'intro-handoff-aligned', 'intro-handoff-dissolve');

    if (this.appEl) {
      this.appEl.inert = false;
      this.appEl.removeAttribute('aria-hidden');
      this.appEl.setAttribute('tabindex', '-1');
      this.appEl.focus({ preventScroll: true });
    }

    // Play existing staggered 360 garment turn as closing flourish
    this.onHandoffComplete();
  }
}
