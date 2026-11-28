// ==========================================================================
// STACK IN SILENCE — Persistent Commerce & Cart System
// ==========================================================================

export const CART_STORAGE_KEY = 'sis_cart_v1';
export const CHECKOUT_URL = window.CHECKOUT_URL || 'https://checkout.stackinsilence.com/checkout';

export class CartAdapter {
  constructor() {
    this.storageKey = CART_STORAGE_KEY;
    this.checkoutUrl = CHECKOUT_URL;
  }

  getCart() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.warn('Storage unavailable:', e);
      return [];
    }
  }

  saveCart(items) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(items));
    } catch (e) {
      console.warn('Failed to save cart:', e);
    }
  }

  addItem(item) {
    // item: { handle, slug, name, priceNumber, priceFormatted, size, qty, stillUrl }
    const items = this.getCart();
    const handleOrSlug = item.handle || item.slug;
    const existingIndex = items.findIndex(
      i => (i.handle === handleOrSlug || i.slug === handleOrSlug) && i.size === item.size
    );

    const quantityToAdd = Number(item.qty || item.quantity || 1);

    if (existingIndex > -1) {
      items[existingIndex].quantity += quantityToAdd;
    } else {
      items.push({
        handle: item.handle || item.slug,
        slug: item.slug || item.handle,
        name: item.name,
        priceNumber: Number(item.priceNumber),
        priceFormatted: item.priceFormatted || `$${Number(item.priceNumber).toFixed(2)}`,
        size: item.size,
        quantity: quantityToAdd,
        stillUrl: item.stillUrl
      });
    }

    this.saveCart(items);
    return items;
  }

  updateQty(index, delta) {
    const items = this.getCart();
    if (items[index]) {
      items[index].quantity += delta;
      if (items[index].quantity <= 0) {
        items.splice(index, 1);
      }
      this.saveCart(items);
    }
    return items;
  }

  remove(index) {
    const items = this.getCart();
    if (items[index]) {
      items.splice(index, 1);
      this.saveCart(items);
    }
    return items;
  }

  clear() {
    this.saveCart([]);
    return [];
  }

  checkout() {
    // Configurable checkout URL placeholder ready for backend integration
    if (typeof window !== 'undefined' && window.onCheckoutCustom) {
      window.onCheckoutCustom(this.getCart());
    } else {
      console.log('Initiating checkout with items:', this.getCart());
      alert('Checkout Demo: In production, this securely forwards to your live Shopify or payment gateway.');
    }
  }
}

export class CartManager {
  constructor(products = []) {
    this.products = products;
    this.adapter = new CartAdapter();
    this.listeners = [];
    this.previousFocusedElement = null;
    
    // Cross-tab and cross-page synchronization
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === CART_STORAGE_KEY) {
          this.notify();
        }
      });
    }

    this.initUI();
  }

  get items() {
    return this.adapter.getCart();
  }

  subscribe(callback) {
    this.listeners.push(callback);
    callback(this.items);
  }

  notify() {
    const currentItems = this.items;
    for (const cb of this.listeners) {
      cb(currentItems);
    }
  }

  addItem(itemOrSlug, size = 'L', quantity = 1) {
    if (typeof itemOrSlug === 'object') {
      this.adapter.addItem(itemOrSlug);
    } else {
      const product = this.products.find(p => p.slug === itemOrSlug || p.handle === itemOrSlug);
      if (product) {
        this.adapter.addItem({
          handle: product.handle || product.slug,
          slug: product.slug,
          name: product.name || product.title,
          priceNumber: product.priceNumber || (product.price ? parseFloat(String(product.price).replace(/[^0-9.]/g, '')) : 48),
          priceFormatted: product.price ? (typeof product.price === 'string' ? product.price : product.price.formatted) : '$48.00',
          size: size,
          quantity: quantity,
          stillUrl: product.stillUrl || (product.images ? product.images.front : '')
        });
      }
    }
    this.notify();
  }

  updateQuantity(index, delta) {
    this.adapter.updateQty(index, delta);
    this.notify();
  }

  removeItem(index) {
    this.adapter.remove(index);
    this.notify();
  }

  clear() {
    this.adapter.clear();
    this.notify();
  }

  getItemCount() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  getSubtotal() {
    return this.items.reduce((sum, item) => sum + (item.priceNumber * item.quantity), 0);
  }

  openDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('cart-backdrop');
    const cartBtn = document.getElementById('btn-cart') || document.querySelector('.nav-cart-btn');

    if (!drawer) return;

    this.previousFocusedElement = document.activeElement;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    if (cartBtn) cartBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';

    // Focus close button or first interactive element
    const closeBtn = document.getElementById('cart-close');
    closeBtn?.focus();

    // Trap focus inside drawer
    this.bindFocusTrap(drawer);
  }

  closeDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const cartBtn = document.getElementById('btn-cart') || document.querySelector('.nav-cart-btn');

    if (!drawer) return;

    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    if (cartBtn) cartBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';

    if (this.previousFocusedElement && typeof this.previousFocusedElement.focus === 'function') {
      this.previousFocusedElement.focus();
    }
  }

  bindFocusTrap(drawer) {
    const focusableElements = drawer.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const keyHandler = (e) => {
      if (!drawer.classList.contains('open')) {
        drawer.removeEventListener('keydown', keyHandler);
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeDrawer();
        drawer.removeEventListener('keydown', keyHandler);
        return;
      }

      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    drawer.addEventListener('keydown', keyHandler);
  }

  animateAddToCart(sourceEl) {
    const cartIcon = document.getElementById('btn-cart') || document.querySelector('.nav-cart-btn');
    if (!sourceEl || !cartIcon) {
      this.openDrawer();
      return;
    }

    const sourceRect = sourceEl.getBoundingClientRect();
    const targetRect = cartIcon.getBoundingClientRect();

    // Create flying thumbnail
    const flyer = document.createElement('div');
    flyer.className = 'cart-flyer';
    flyer.style.cssText = `
      position: fixed;
      top: ${sourceRect.top}px;
      left: ${sourceRect.left}px;
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: var(--espresso);
      border: 1px solid rgba(217, 203, 190, 0.4);
      z-index: 9999;
      pointer-events: none;
      transition: transform 600ms cubic-bezier(0.22, 1, 0.36, 1), opacity 600ms ease;
    `;

    document.body.appendChild(flyer);

    const deltaX = targetRect.left + (targetRect.width / 2) - (sourceRect.left + 24);
    const deltaY = targetRect.top + (targetRect.height / 2) - (sourceRect.top + 24);

    requestAnimationFrame(() => {
      flyer.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(0.3)`;
      flyer.style.opacity = '0.2';
    });

    setTimeout(() => {
      flyer.remove();
      // Bumps count badge
      const badges = document.querySelectorAll('.cart-badge, #cart-badge');
      badges.forEach(b => {
        b.classList.add('bump');
        setTimeout(() => b.classList.remove('bump'), 300);
      });
      this.openDrawer();
    }, 600);
  }

  initUI() {
    const cartBtns = document.querySelectorAll('#btn-cart, .nav-cart-btn');
    const cartDrawer = document.getElementById('cart-drawer');
    const cartClose = document.getElementById('cart-close');
    const cartBackdrop = document.getElementById('cart-backdrop');
    const checkoutBtn = document.getElementById('btn-checkout');

    cartBtns.forEach(btn => {
      btn.addEventListener('click', () => this.openDrawer());
    });

    cartClose?.addEventListener('click', () => this.closeDrawer());
    cartBackdrop?.addEventListener('click', () => this.closeDrawer());

    checkoutBtn?.addEventListener('click', () => {
      this.adapter.checkout();
    });

    this.subscribe(() => this.renderCartUI());
  }

  renderCartUI() {
    const badges = document.querySelectorAll('.cart-badge, #cart-badge');
    const countTitle = document.getElementById('cart-count-title');
    const itemsContainer = document.getElementById('cart-items-container');
    const subtotalEl = document.getElementById('cart-subtotal');
    const footer = document.getElementById('cart-footer');

    const count = this.getItemCount();
    const subtotal = this.getSubtotal();

    badges.forEach(badge => {
      badge.textContent = count;
      badge.setAttribute('aria-label', `${count} items in bag`);
    });

    if (countTitle) countTitle.textContent = `${count} item${count === 1 ? '' : 's'}`;
    if (subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)} USD`;

    if (!itemsContainer) return;

    if (this.items.length === 0) {
      itemsContainer.innerHTML = `
        <div class="cart-empty-state">
          <h3 class="cart-empty-title">Your Bag is Empty</h3>
          <p class="cart-empty-subtitle">Explore the collection to add garments.</p>
        </div>
      `;
      if (footer) footer.style.display = 'none';
      return;
    }

    if (footer) footer.style.display = 'block';

    itemsContainer.innerHTML = this.items.map((item, idx) => `
      <div class="cart-item-row" data-index="${idx}">
        <img class="cart-item-thumb" src="${item.stillUrl}" alt="${item.name}" loading="lazy" />
        <div class="cart-item-info">
          <div>
            <div class="cart-item-title">${item.name}</div>
            <div class="cart-item-variant">Size: ${item.size}</div>
          </div>
          <div class="cart-item-bottom">
            <div class="qty-control" role="group" aria-label="Quantity for ${item.name}">
              <button class="qty-btn" data-action="dec" data-index="${idx}" aria-label="Decrease quantity for ${item.name}">−</button>
              <span class="qty-val" aria-live="polite">${item.quantity}</span>
              <button class="qty-btn" data-action="inc" data-index="${idx}" aria-label="Increase quantity for ${item.name}">+</button>
            </div>
            <div class="cart-item-price">$${(item.priceNumber * item.quantity).toFixed(2)}</div>
            <button class="cart-remove-btn" data-index="${idx}" aria-label="Remove ${item.name} from bag">Remove</button>
          </div>
        </div>
      </div>
    `).join('');

    // Attach quantity event handlers
    itemsContainer.querySelectorAll('.qty-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        const action = btn.dataset.action;
        this.updateQuantity(idx, action === 'inc' ? 1 : -1);
      });
    });

    // Attach remove handlers
    itemsContainer.querySelectorAll('.cart-remove-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        this.removeItem(idx);
      });
    });
  }
}
