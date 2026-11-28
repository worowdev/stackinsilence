// ==========================================================================
// STACK IN SILENCE — Product Details Page Interactive Controller
// ==========================================================================

import { CartManager } from './cart.js';

class ProductPageController {
  constructor() {
    this.productData = window.__PRODUCT_DATA__ || {};
    this.cart = new CartManager();
    this.selectedSize = null;
    this.quantity = 1;
    this.currentImageIndex = 0;
    this.currentView = sessionStorage.getItem('sis_viewer_view') || 'front';
    this.galleryImages = [];
    
    this.init();
  }

  init() {
    this.setupGallery();
    this.setupBuyBox();
    this.setupAccordion();
    this.setupPoemReveal();
    this.setupLightbox();
    this.setupSizeGuide();
    this.setupMobileBar();
    this.setupCompleteTheSet();
  }

  // ==========================================================================
  // Gallery & View Transitions
  // ==========================================================================
  setupGallery() {
    const stageStill = document.getElementById('stage-still');
    const tabs = document.querySelectorAll('.pdp-view-tab');
    const slider = document.getElementById('tab-slider');
    const thumbBtns = document.querySelectorAll('.pdp-thumb-btn');

    // Build image list from DOM thumbnails
    this.galleryImages = Array.from(thumbBtns).map(btn => ({
      url: btn.dataset.fullUrl || btn.querySelector('img').src,
      srcSet: btn.dataset.srcset || '',
      alt: btn.dataset.alt || '',
      view: btn.dataset.view || 'front'
    }));

    const updateSlider = (activeTab) => {
      if (!slider || !activeTab) return;
      slider.style.left = `${activeTab.offsetLeft}px`;
      slider.style.width = `${activeTab.offsetWidth}px`;
    };

    const findIndexForView = (v) => {
      const idx = this.galleryImages.findIndex(img => img.view === v);
      return idx !== -1 ? idx : 0;
    };

    // Activate initial tab based on sessionStorage
    const initialTab = document.querySelector(`.pdp-view-tab[data-view="${this.currentView}"]`) || tabs[0];
    if (initialTab) {
      tabs.forEach(t => t.classList.remove('active'));
      initialTab.classList.add('active');
      setTimeout(() => updateSlider(initialTab), 50);
      
      this.selectImage(findIndexForView(this.currentView));
    }

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        updateSlider(tab);
        const view = tab.dataset.view;
        this.currentView = view;
        sessionStorage.setItem('sis_viewer_view', view);

        this.selectImage(findIndexForView(view));
      });
    });

    thumbBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => this.selectImage(idx));
    });

    // Keyboard navigation for thumbnails
    document.addEventListener('keydown', (e) => {
      if (document.querySelector('.pdp-lightbox.open')) return;
      if (e.key === 'ArrowLeft') {
        const next = (this.currentImageIndex - 1 + this.galleryImages.length) % this.galleryImages.length;
        this.selectImage(next);
      } else if (e.key === 'ArrowRight') {
        const next = (this.currentImageIndex + 1) % this.galleryImages.length;
        this.selectImage(next);
      }
    });

    // Desktop Magnifier
    this.setupMagnifier();
  }

  selectImage(idx) {
    if (!this.galleryImages[idx]) return;
    this.currentImageIndex = idx;
    
    const stageStill = document.getElementById('stage-still');
    const thumbBtns = document.querySelectorAll('.pdp-thumb-btn');

    thumbBtns.forEach((btn, i) => {
      btn.classList.toggle('active', i === idx);
      btn.setAttribute('aria-selected', i === idx ? 'true' : 'false');
    });

    const activeView = this.galleryImages[idx].view;
    if (activeView === 'front' || activeView === 'back') {
      const matchingTab = document.querySelector(`.pdp-view-tab[data-view="${activeView}"]`);
      const tabs = document.querySelectorAll('.pdp-view-tab');
      const slider = document.getElementById('tab-slider');
      if (matchingTab && slider) {
        tabs.forEach(t => t.classList.remove('active'));
        matchingTab.classList.add('active');
        slider.style.left = `${matchingTab.offsetLeft}px`;
        slider.style.width = `${matchingTab.offsetWidth}px`;
        this.currentView = activeView;
        sessionStorage.setItem('sis_viewer_view', activeView);
      }
    }

    if (stageStill) {
      stageStill.style.opacity = '0';
      setTimeout(() => {
        stageStill.src = this.galleryImages[idx].url;
        if (this.galleryImages[idx].srcSet) {
          stageStill.srcset = this.galleryImages[idx].srcSet;
        } else {
          stageStill.removeAttribute('srcset');
        }
        stageStill.alt = this.galleryImages[idx].alt;
        stageStill.style.opacity = '1';
      }, 140);
    }

    // Update magnifier background if active
    const glass = document.getElementById('magnifier-glass');
    if (glass) {
      glass.style.backgroundImage = `url('${this.galleryImages[idx].url}')`;
    }
  }

  setupMagnifier() {
    const viewport = document.getElementById('stage-viewport');
    const glass = document.getElementById('magnifier-glass');
    const stageStill = document.getElementById('stage-still');

    if (!viewport || !glass || !stageStill) return;

    const onMouseMove = (e) => {
      const rect = viewport.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (x < 0 || x > rect.width || y < 0 || y > rect.height) {
        glass.classList.remove('active');
        return;
      }

      glass.classList.add('active');
      glass.style.left = `${x}px`;
      glass.style.top = `${y}px`;

      const pctX = (x / rect.width) * 100;
      const pctY = (y / rect.height) * 100;

      glass.style.backgroundImage = `url('${stageStill.src}')`;
      glass.style.backgroundSize = `${rect.width * 2}px ${rect.height * 2}px`;
      glass.style.backgroundPosition = `${pctX}% ${pctY}%`;
    };

    viewport.addEventListener('mousemove', onMouseMove);
    viewport.addEventListener('mouseleave', () => glass.classList.remove('active'));
  }

  // ==========================================================================
  // Buy Box (Size Selection & Add to Cart)
  // ==========================================================================
  setupBuyBox() {
    const chips = document.querySelectorAll('.pdp-size-chip');
    const addBtn = document.getElementById('btn-add-to-cart');
    const mobileAddBtn = document.getElementById('btn-mobile-add');
    const warning = document.getElementById('size-warning');
    const qtyNum = document.getElementById('qty-num');
    const decBtn = document.getElementById('btn-qty-dec');
    const incBtn = document.getElementById('btn-qty-inc');
    const priceFormatted = this.productData.price?.formatted || '$48.00';

    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        this.selectedSize = chip.dataset.size;
        
        // Clear warning and enable button
        chips.forEach(c => c.classList.remove('shake'));
        if (warning) warning.classList.remove('visible');
        
        if (addBtn) {
          addBtn.classList.remove('disabled-state');
          addBtn.textContent = `Add to cart — ${priceFormatted}`;
        }
        if (mobileAddBtn) {
          mobileAddBtn.textContent = `Add to cart — ${priceFormatted}`;
        }
      });
    });

    // Quantity controls
    decBtn?.addEventListener('click', () => {
      if (this.quantity > 1) {
        this.quantity--;
        if (qtyNum) qtyNum.textContent = this.quantity;
      }
    });

    incBtn?.addEventListener('click', () => {
      this.quantity++;
      if (qtyNum) qtyNum.textContent = this.quantity;
    });

    // Add to Cart handler
    const handleAddToCart = (e) => {
      if (!this.selectedSize) {
        chips.forEach(c => {
          c.classList.remove('shake');
          void c.offsetWidth; // Trigger reflow
          c.classList.add('shake');
        });
        if (warning) {
          warning.textContent = 'Please select a size to continue.';
          warning.classList.add('visible');
        }
        return;
      }

      const activeBtn = e.currentTarget || addBtn;
      const originalText = activeBtn.textContent;
      activeBtn.textContent = 'Adding…';
      activeBtn.disabled = true;

      setTimeout(() => {
        // Add to cart through adapter
        this.cart.addItem({
          handle: this.productData.handle,
          slug: this.productData.slug,
          name: this.productData.title,
          priceNumber: this.productData.price?.value || 48,
          priceFormatted: priceFormatted,
          size: this.selectedSize,
          quantity: this.quantity,
          stillUrl: this.galleryImages[0]?.url || ''
        });

        activeBtn.textContent = 'Added ✓';

        // Animate flying thumb
        const stageStill = document.getElementById('stage-still');
        this.cart.animateAddToCart(stageStill || activeBtn);

        setTimeout(() => {
          activeBtn.textContent = originalText;
          activeBtn.disabled = false;
        }, 1200);
      }, 350);
    };

    addBtn?.addEventListener('click', handleAddToCart);
    mobileAddBtn?.addEventListener('click', handleAddToCart);
  }

  // ==========================================================================
  // Accordion
  // ==========================================================================
  setupAccordion() {
    const items = document.querySelectorAll('.pdp-accordion-item');
    items.forEach(item => {
      const header = item.querySelector('.pdp-accordion-header');
      header?.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        // Toggle current item
        item.classList.toggle('open', !isOpen);
        header.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
      });
    });
  }

  // ==========================================================================
  // Poem Scroll Reveal
  // ==========================================================================
  setupPoemReveal() {
    const lines = document.querySelectorAll('.pdp-poem-line');
    if (lines.length === 0) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          lines.forEach((line, idx) => {
            setTimeout(() => {
              line.classList.add('revealed');
            }, idx * 75);
          });
          observer.disconnect();
        }
      });
    }, { threshold: 0.3 });

    const poemSection = document.querySelector('.pdp-poem-section');
    if (poemSection) observer.observe(poemSection);
  }

  // ==========================================================================
  // Lightbox Modal
  // ==========================================================================
  setupLightbox() {
    const stageViewport = document.getElementById('stage-viewport');
    const lightbox = document.getElementById('pdp-lightbox');
    const closeBtn = document.getElementById('lightbox-close');
    const lightboxImg = document.getElementById('lightbox-img');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');

    if (!lightbox || !stageViewport || !lightboxImg) return;

    const openLightbox = () => {
      lightboxImg.src = this.galleryImages[this.currentImageIndex]?.url || '';
      lightboxImg.alt = this.galleryImages[this.currentImageIndex]?.alt || '';
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    };

    const closeLightbox = () => {
      lightbox.classList.remove('open');
      document.body.style.overflow = '';
    };

    stageViewport.addEventListener('click', (e) => {
      if (e.target.closest('#magnifier-glass')) return;
      openLightbox();
    });

    closeBtn?.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    prevBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const prev = (this.currentImageIndex - 1 + this.galleryImages.length) % this.galleryImages.length;
      this.selectImage(prev);
      lightboxImg.src = this.galleryImages[prev].url;
    });

    nextBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = (this.currentImageIndex + 1) % this.galleryImages.length;
      this.selectImage(next);
      lightboxImg.src = this.galleryImages[next].url;
    });

    document.addEventListener('keydown', (e) => {
      if (lightbox.classList.contains('open')) {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') prevBtn?.click();
        if (e.key === 'ArrowRight') nextBtn?.click();
      }
    });
  }

  // ==========================================================================
  // Size Guide Drawer
  // ==========================================================================
  setupSizeGuide() {
    const trigger = document.getElementById('btn-size-guide');
    const drawer = document.getElementById('size-guide-drawer');
    const closeBtn = document.getElementById('size-guide-close');
    const backdrop = document.getElementById('size-guide-backdrop');

    if (!drawer || !trigger) return;

    const open = () => {
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const close = () => {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    trigger.addEventListener('click', open);
    closeBtn?.addEventListener('click', close);
    backdrop?.addEventListener('click', close);
  }

  // ==========================================================================
  // Mobile Sticky Bar
  // ==========================================================================
  setupMobileBar() {
    const buyBoxBtn = document.getElementById('btn-add-to-cart');
    const stickyBar = document.getElementById('mobile-sticky-bar');

    if (!buyBoxBtn || !stickyBar) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        // Show sticky bar when main button leaves viewport
        if (!entry.isIntersecting && entry.boundingClientRect.top < 0) {
          stickyBar.classList.add('visible');
        } else {
          stickyBar.classList.remove('visible');
        }
      });
    }, { threshold: 0 });

    observer.observe(buyBoxBtn);
  }

  // ==========================================================================
  // Complete The Set Interactive Cards
  // ==========================================================================
  setupCompleteTheSet() {
    const cards = document.querySelectorAll('.pdp-set-card');
    cards.forEach(card => {
      const still = card.querySelector('.pdp-set-still');
      const slug = card.dataset.slug;
      if (!still || !slug) return;

      let interval = null;
      let frame = 1;

      card.addEventListener('pointerenter', () => {
        clearInterval(interval);
        interval = setInterval(() => {
          frame = (frame % 30) + 1; // Play first 30 frames as quick glance
          const fnum = String(frame).padStart(4, '0');
          still.src = `/assets/seq/${slug}/${fnum}.webp`;
        }, 45);
      });

      card.addEventListener('pointerleave', () => {
        clearInterval(interval);
        still.src = `/assets/seq/${slug}/0001.webp`;
        frame = 1;
      });
    });
  }
}

// Initialize on DOMContentLoaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new ProductPageController());
} else {
  new ProductPageController();
}
