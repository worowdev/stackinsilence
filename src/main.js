// ==========================================================================
// STACK IN SILENCE — Main Application Bootstrap
// ==========================================================================

import { RailEngine } from './engine.js';
import { ProductViewer } from './viewer.js';
import { CartManager } from './cart.js';

async function initStorefront() {
  try {
    const hasIntro = document.documentElement.classList.contains('intro-on');
    let railEngine = null;
    let pendingWarmup = false;
    let pendingAutoTurn = false;

    if (hasIntro) {
      import('./intro.js').then(({ IntroController }) => {
        const intro = new IntroController({
          onWarmupSequences: () => {
            if (railEngine) railEngine.warmupSequences();
            else pendingWarmup = true;
          },
          onHandoffComplete: () => {
            if (railEngine) railEngine.triggerIntroAnimation();
            else pendingAutoTurn = true;
          },
        });
        window.introController = intro;
        intro.init();
      });
    }

    // 1. Load product data
    const response = await fetch('/products.json');
    const data = await response.json();
    const products = data.products;

    // 2. Initialize commerce & cart
    const cartManager = new CartManager(products);

    // 3. Initialize rail sequence engine (defer heavy seq & initial turn while intro plays)
    railEngine = new RailEngine(products, {
      autoIntro: !hasIntro || pendingAutoTurn,
      deferWarmup: hasIntro && !pendingWarmup,
    });
    window.railEngine = railEngine;
    if (pendingWarmup) railEngine.warmupSequences();

    // 4. Initialize product viewer modal
    const viewer = new ProductViewer(products, railEngine, cartManager);
    window.viewer = viewer;

    // Expose global openViewer(slug) per specification
    window.openViewer = (slug) => {
      const idx = products.findIndex(p => p.slug === slug);
      if (idx !== -1) {
        const station = document.getElementById(`garment-station-${idx}`);
        viewer.open(idx, station);
      }
    };

    // 5. Setup drawer dialogs
    initMenuDrawer(viewer);

    // 7. Check deep link hash on initial startup
    const initialHash = window.location.hash.replace('#', '');
    if (initialHash) {
      setTimeout(() => {
        window.openViewer(initialHash);
      }, 100);
    }

    console.log('Stack In Silence Storefront initialized successfully.');
  } catch (err) {
    console.error('Failed to initialize storefront:', err);
  }
}

function initMenuDrawer(viewer) {
  const menuBtn = document.getElementById('btn-menu');
  const menuDrawer = document.getElementById('menu-drawer');
  const menuClose = document.getElementById('menu-close');
  const menuBackdrop = document.getElementById('menu-backdrop');

  const openMenu = () => {
    menuDrawer.classList.add('open');
    menuDrawer.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };

  const closeMenu = () => {
    menuDrawer.classList.remove('open');
    menuDrawer.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  menuBtn?.addEventListener('click', openMenu);
  menuClose?.addEventListener('click', closeMenu);
  menuBackdrop?.addEventListener('click', closeMenu);

  document.getElementById('menu-link-collection')?.addEventListener('click', () => {
    closeMenu();
    viewer.open(0, document.getElementById('garment-station-0'));
  });

  document.getElementById('menu-link-stills')?.addEventListener('click', () => {
    closeMenu();
    viewer.open(0, document.getElementById('garment-station-0'));
  });

  document.getElementById('menu-link-sizing')?.addEventListener('click', () => {
    closeMenu();
    const sgModal = document.getElementById('size-guide-modal');
    sgModal?.classList.add('open');
    sgModal?.setAttribute('aria-hidden', 'false');
  });

  document.getElementById('menu-link-replay-intro')?.addEventListener('click', () => {
    try {
      sessionStorage.removeItem('sis_intro_skip');
    } catch (_) {}
    window.location.assign('/?intro=1');
  });
}

// Start when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStorefront);
} else {
  initStorefront();
}
