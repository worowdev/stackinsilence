import json, os, glob

CONTENT_DIR = 'content/products'
PUBLIC_DIR = 'public/products'
DIST_DIR = 'dist/products'

def load_products():
    products = {}
    for p in glob.glob(f'{CONTENT_DIR}/*.json'):
        with open(p, 'r', encoding='utf-8') as f:
            data = json.load(f)
            products[data['handle']] = data
    return products

def render_spec_table(data_dict):
    rows = []
    for k, v in data_dict.items():
        rows.append(f"<tr><td>{k}</td><td>{v}</td></tr>")
    return f"<table class='pdp-spec-table'><tbody>{''.join(rows)}</tbody></table>"

def generate_product_html(prod, all_products):
    handle = prod['handle']
    slug = prod['slug']
    title = prod['title']
    subtitle = prod['subtitle']
    color = prod['color']
    price = prod['price']
    one_liner = prod['oneLiner']
    short_line = prod['shortLine']
    poem_lines = prod['poem']
    desc = prod['description']
    bullets = prod['whyYoullWantIt']
    specs = prod['specs']
    story = prod['designBreakdown']
    care = prod['care']
    notes = prod['customerNotes']
    shipping = prod['shippingAndReturns']
    seo = prod['seo']
    gallery = prod['galleryImages']
    size_chart = prod['sizeChart']

    # Filter other products for "Complete the set"
    other_products = [p for p in all_products.values() if p['handle'] != handle]

    f_info = gallery.get('front', {})
    b_info = gallery.get('back', {})

    # Build thumbnails HTML
    thumbs_html = []
    views = gallery.get('views', [])
    if views:
        for idx, v in enumerate(views):
            active_cls = " active" if idx == 0 else ""
            selected_attr = "true" if idx == 0 else "false"
            thumbs_html.append(f"""
              <button class="pdp-thumb-btn{active_cls}" data-full-url="{v['url']}" data-srcset="{v.get('srcSet', '')}" data-view="{v.get('type', 'front')}" data-alt="{v['label']}" aria-label="View {v['label']}" aria-selected="{selected_attr}">
                <img class="pdp-thumb-img" src="{v['url']}" alt="{v['label']}" loading="lazy" />
              </button>
            """)
    else:
        # Fallback
        thumbs_html.append(f"""
          <button class="pdp-thumb-btn active" data-full-url="{f_info['url']}" data-srcset="{f_info.get('srcSet', '')}" data-view="front" data-alt="{prod['images']['frontAlt']}" aria-label="View Front Still" aria-selected="true">
            <img class="pdp-thumb-img" src="{f_info['url']}" alt="{prod['images']['frontAlt']}" loading="lazy" />
          </button>
        """)
        thumbs_html.append(f"""
          <button class="pdp-thumb-btn" data-full-url="{b_info['url']}" data-srcset="{b_info.get('srcSet', '')}" data-view="back" data-alt="{prod['images']['backAlt']}" aria-label="View Back Still" aria-selected="false">
            <img class="pdp-thumb-img" src="{b_info['url']}" alt="{prod['images']['backAlt']}" loading="lazy" />
          </button>
        """)

    # Detail close-up crops
    for c in gallery.get('details', []):
        thumbs_html.append(f"""
          <button class="pdp-thumb-btn" data-full-url="{c['url']}" data-srcset="{c.get('srcSet', '')}" data-view="{c.get('hotspot', 'front')}" data-alt="{c['caption']}" aria-label="View {c['caption']}" aria-selected="false">
            <img class="pdp-thumb-img" src="{c['url']}" alt="{c['caption']}" loading="lazy" />
          </button>
        """)

    # Build Design Story Rows
    story_html = []
    for idx, s in enumerate(story):
        rev = " reversed" if idx % 2 == 1 else ""
        s_hotspot = s.get('hotspot', '').lower().replace(' ', '-')
        # Find crop image if matching by id or hotspot
        crop_obj = next((c for c in gallery.get('details', []) if c['id'].lower() == s_hotspot or c['id'].replace('-', ' ') == s.get('hotspot', '').lower()), None)
        if not crop_obj and idx < len(gallery.get('details', [])):
            crop_obj = gallery.get('details', [])[idx]

        f_info = gallery.get('front', {})
        img_url = crop_obj['url'] if crop_obj else f_info.get('url', '')
        srcset = crop_obj.get('srcSet', '') if crop_obj else f_info.get('srcSet', '')
        story_html.append(f"""
          <div class="pdp-story-row{rev}">
            <div class="pdp-story-media">
              <img class="pdp-story-img" src="{img_url}" srcset="{srcset}" sizes="(max-width: 960px) 90vw, 45vw" alt="{s['caption']}" loading="lazy" />
            </div>
            <div class="pdp-story-copy">
              <span class="pdp-story-area">{s['area']}</span>
              <h3 class="pdp-story-title">{s['title']}</h3>
              <p class="pdp-story-caption">{s['caption']}</p>
              <p class="pdp-story-text">{s['text']}</p>
            </div>
          </div>
        """)

    # Build Complete The Set HTML
    set_cards_html = []
    for op in other_products:
        set_cards_html.append(f"""
          <a href="/products/{op['handle']}/" class="pdp-set-card" data-slug="{op['slug']}" aria-label="View {op['title']}">
            <div class="pdp-set-canvas-wrap">
              <img class="pdp-set-still" src="/assets/seq/{op['slug']}/0001.webp" alt="{op['title']}" loading="lazy" />
            </div>
            <div class="pdp-set-card-name">{op['title']}</div>
            <div class="pdp-set-card-price">{op['price']['formatted']} USD</div>
          </a>
        """)

    # Size Chart Columns and Rows
    sc_headers = "".join([f"<th>{c}</th>" for c in size_chart['columns']])
    sc_rows = "".join(["<tr>" + "".join([f"<td>{cell}</td>" for cell in r]) + "</tr>" for r in size_chart['rows']])

    # JSON-LD Schema
    json_ld = {
        "@context": "https://schema.org/",
        "@type": "Product",
        "name": title,
        "image": [
            f"https://stackinsilence.com{f_info['url']}",
            f"https://stackinsilence.com{b_info['url']}"
        ],
        "description": desc,
        "brand": {
            "@type": "Brand",
            "name": "Stack In Silence"
        },
        "offers": {
            "@type": "Offer",
            "url": f"https://stackinsilence.com/products/{handle}/",
            "priceCurrency": "USD",
            "price": str(price['value']),
            "priceValidUntil": "2027-12-31",
            "availability": "https://schema.org/InStock",
            "itemCondition": "https://schema.org/NewCondition"
        }
    }

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>{seo['pageTitle']}</title>
  <meta name="description" content="{seo['metaDescription']}" />
  <meta name="keywords" content="{seo['keywords']}" />
  <link rel="canonical" href="https://stackinsilence.com/products/{handle}/" />
  
  <!-- Open Graph / Meta -->
  <meta property="og:type" content="product" />
  <meta property="og:title" content="{seo['pageTitle']}" />
  <meta property="og:description" content="{seo['metaDescription']}" />
  <meta property="og:image" content="{f_info['url']}" />
  <meta property="og:url" content="https://stackinsilence.com/products/{handle}/" />
  
  <link rel="icon" type="image/webp" href="/assets/wordmark.webp" />
  
  <!-- Preload Critical LCP Hero Image -->
  <link rel="preload" as="image" href="{f_info['url']}" fetchpriority="high" />
  
  <!-- Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Italiana&family=Montserrat:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
  
  <!-- Reused Design System Stylesheet & Phase 3 PDP Stylesheet -->
  <link rel="stylesheet" href="/src/style.css" />
  <link rel="stylesheet" href="/src/product.css" />
  
  <!-- JSON-LD Structured Data -->
  <script type="application/ld+json">
  {json.dumps(json_ld, indent=2)}
  </script>
</head>
<body class="pdp-root">
  <!-- Minimalist Brand Header -->
  <header class="pdp-header">
    <div class="pdp-header-left">
      <a href="/" class="nav-btn nav-btn-text" aria-label="Return to the clothing rail">
        <span class="nav-btn-text">← Rail</span>
      </a>
    </div>
    
    <div class="pdp-header-center">
      <a href="/" class="pdp-wordmark-link" aria-label="Stack In Silence Home">
        <img src="/assets/wordmark_clean.png" alt="Stack In Silence" class="pdp-wordmark-img" />
      </a>
    </div>
    
    <div class="pdp-header-right">
      <a href="/" class="nav-btn nav-btn-text">
        <span class="nav-btn-text">Shop ↗</span>
      </a>
      <button id="btn-cart" class="nav-btn nav-btn-cart" aria-label="Open shopping bag" aria-expanded="false" aria-controls="cart-drawer">
        <span class="cart-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <path d="M16 10a4 4 0 0 1-8 0"></path>
          </svg>
        </span>
        <span class="nav-btn-text">Bag</span>
        <span id="cart-badge" class="cart-badge" aria-label="0 items">0</span>
      </button>
    </div>
  </header>

  <!-- Hero Section -->
  <main class="pdp-hero">
    <!-- Left Column: Gallery -->
    <div class="pdp-gallery">
      <!-- Thumbnail Rail -->
      <nav class="pdp-thumbnail-rail" aria-label="Product image thumbnails">
        {''.join(thumbs_html)}
      </nav>
      
      <!-- Stage -->
      <div class="pdp-stage-container">
        <!-- View Tabs -->
        <div class="pdp-view-tabs" role="tablist">
          <button class="pdp-view-tab active" data-view="front" role="tab" aria-selected="true">Front</button>
          <button class="pdp-view-tab" data-view="back" role="tab" aria-selected="false">Back</button>
          <div id="tab-slider" class="pdp-tab-slider"></div>
        </div>
        
        <!-- Viewport Stage -->
        <div id="stage-viewport" class="pdp-stage-viewport" role="region" aria-label="Interactive product view">
          <img 
            id="stage-still" 
            class="pdp-stage-still" 
            src="{f_info['url']}" 
            srcset="{f_info['srcSet']}" 
            sizes="(max-width: 960px) 100vw, 55vw" 
            alt="{prod['images']['frontAlt']}" 
            fetchpriority="high"
          />
          <div id="magnifier-glass" class="pdp-magnifier-glass" aria-hidden="true"></div>
        </div>
      </div>
    </div>

    <!-- Right Column: Sticky Buy Box -->
    <aside class="pdp-buybox" aria-label="Purchase controls">
      <div class="pdp-breadcrumb">
        <a href="/">← The rail</a>
        <span>/</span>
        <span>{prod['collection']}</span>
      </div>
      
      <h1 class="pdp-title">{title}</h1>
      <div class="pdp-subtitle">{subtitle}</div>
      <div class="pdp-price">{price['formatted']} USD</div>
      <div class="pdp-color-row">Color: <strong>{color}</strong></div>
      <div class="pdp-oneliner">{one_liner}</div>
      
      <!-- Size Selector -->
      <div class="pdp-size-section">
        <div class="pdp-size-header">
          <span>Select Size</span>
          <button id="btn-size-guide" class="pdp-size-guide-btn" aria-label="Open size guide">Size Guide ↗</button>
        </div>
        <div class="pdp-size-chips" role="radiogroup" aria-label="Available sizes">
          {''.join([f'<button class="pdp-size-chip" data-size="{s["id"]}" role="radio" aria-checked="false">{s["label"]}</button>' for s in prod['sizes']])}
        </div>
        <div id="size-warning" class="pdp-size-warning" role="alert"></div>
      </div>
      
      <!-- Quantity & Add to Cart -->
      <div class="pdp-action-row">
        <div class="pdp-qty-stepper" role="group" aria-label="Quantity">
          <button id="btn-qty-dec" class="pdp-qty-btn" aria-label="Decrease quantity">−</button>
          <span id="qty-num" class="pdp-qty-num" aria-live="polite">1</span>
          <button id="btn-qty-inc" class="pdp-qty-btn" aria-label="Increase quantity">+</button>
        </div>
        
        <button id="btn-add-to-cart" class="pdp-add-btn disabled-state">
          Select a size
        </button>
      </div>
      
      <div class="pdp-shipping-note">
        Shipping calculated at checkout. Complimentary on orders over $150.
      </div>
      
      <p class="pdp-shortline">{short_line}</p>
    </aside>
  </main>

  <!-- Poem Block -->
  <section class="pdp-poem-section" aria-label="Design poem">
    <div class="pdp-poem-container">
      <blockquote class="pdp-poem-quote">
        {''.join([f'<span class="pdp-poem-line">{line}</span>' for line in poem_lines])}
      </blockquote>
    </div>
  </section>

  <!-- Design Story -->
  <section class="pdp-story-section" aria-label="Design breakdown">
    <div class="pdp-story-heading">Design Breakdown & Details</div>
    {''.join(story_html)}
  </section>

  <!-- Description & Bullets -->
  <section class="pdp-narrative-section" aria-label="Product description">
    <p class="pdp-narrative-desc">{desc}</p>
    <div class="pdp-bullets-title">Why you'll want it</div>
    <ul class="pdp-bullets-list">
      {''.join([f'<li class="pdp-bullet-item">{b}</li>' for b in bullets])}
    </ul>
  </section>

  <!-- Accordion Section -->
  <section class="pdp-accordion-section" aria-label="Specifications and care">
    <div class="pdp-accordion-item">
      <button class="pdp-accordion-header" aria-expanded="false">
        <span>Fit & Fabric</span>
        <span class="pdp-accordion-icon" aria-hidden="true">+</span>
      </button>
      <div class="pdp-accordion-collapse">
        <div class="pdp-accordion-content">
          <p style="font-weight: 600; margin-bottom: 4px;">Fit & Construction</p>
          {render_spec_table(specs['fitAndConstruction'])}
          <p style="font-weight: 600; margin: 12px 0 4px;">Fabric & Weight</p>
          {render_spec_table(specs['fabric'])}
          <p style="margin-top: 12px;"><strong>Note on fit:</strong> {notes.get('fit', '')}</p>
        </div>
      </div>
    </div>
    
    <div class="pdp-accordion-item">
      <button class="pdp-accordion-header" aria-expanded="false">
        <span>Design & Art</span>
        <span class="pdp-accordion-icon" aria-hidden="true">+</span>
      </button>
      <div class="pdp-accordion-collapse">
        <div class="pdp-accordion-content">
          {render_spec_table(specs['print'])}
          <p style="margin-top: 12px;"><strong>Wash & Finish:</strong> {notes.get('wash', notes.get('color', ''))}</p>
        </div>
      </div>
    </div>
    
    <div class="pdp-accordion-item">
      <button class="pdp-accordion-header" aria-expanded="false">
        <span>Care Instructions</span>
        <span class="pdp-accordion-icon" aria-hidden="true">+</span>
      </button>
      <div class="pdp-accordion-collapse">
        <div class="pdp-accordion-content">
          <ul style="padding-left: 20px; display: flex; flex-direction: column; gap: 6px;">
            {''.join([f'<li>{c}</li>' for c in care])}
          </ul>
        </div>
      </div>
    </div>
    
    <div class="pdp-accordion-item">
      <button class="pdp-accordion-header" aria-expanded="false">
        <span>Shipping & Returns</span>
        <span class="pdp-accordion-icon" aria-hidden="true">+</span>
      </button>
      <div class="pdp-accordion-collapse">
        <div class="pdp-accordion-content">
          <p><strong>Shipping:</strong> {shipping['shipping']}</p>
          <p style="margin-top: 8px;"><strong>Returns:</strong> {shipping['returns']}</p>
        </div>
      </div>
    </div>
  </section>

  <!-- Reused Brand Strip Marquee -->
  <div class="stage-marquee-bottom" aria-hidden="true">
    <div class="marquee-track">
      <span class="marquee-item">STACK IN SILENCE</span>
      <span class="marquee-sep">✦</span>
      <span class="marquee-item">ALL WE NEED IS MONEY</span>
      <span class="marquee-sep">✦</span>
      <span class="marquee-item">STACK IN SILENCE</span>
      <span class="marquee-sep">✦</span>
      <span class="marquee-item">ALL WE NEED IS MONEY</span>
      <span class="marquee-sep">✦</span>
      <span class="marquee-item">STACK IN SILENCE</span>
      <span class="marquee-sep">✦</span>
      <span class="marquee-item">ALL WE NEED IS MONEY</span>
      <span class="marquee-sep">✦</span>
    </div>
  </div>

  <!-- Complete The Set -->
  <section class="pdp-set-section" aria-label="Complete the set">
    <div class="pdp-set-title">Complete The Set</div>
    <div class="pdp-set-grid">
      {''.join(set_cards_html)}
    </div>
  </section>

  <!-- Footer -->
  <footer class="pdp-footer">
    <a href="/" aria-label="Stack In Silence Home">
      <img src="/assets/wordmark_clean.png" alt="Stack In Silence" style="height: 24px; opacity: 0.8;" />
    </a>
    <div class="pdp-footer-links">
      <a href="/#shop">Shop</a>
      <a href="#size-guide" id="footer-size-guide">Size Guide</a>
      <a href="#shipping">Shipping</a>
      <a href="#returns">Returns</a>
      <a href="#privacy">Privacy</a>
    </div>
    <div class="pdp-footer-copy">© 2026 Stack In Silence. Wear the reminder. All rights reserved.</div>
  </footer>

  <!-- Mobile Sticky Bottom Add to Cart Bar -->
  <div id="mobile-sticky-bar" class="pdp-mobile-sticky-bar">
    <div>
      <div style="font-weight: 700; font-size: 13px; text-transform: uppercase;">{title}</div>
      <div style="font-family: var(--font-mono); font-size: 12px; opacity: 0.8;">{price['formatted']} USD</div>
    </div>
    <button id="btn-mobile-add" class="pdp-add-btn" style="height: 40px; padding: 0 20px; font-size: 11px;">
      Add to cart
    </button>
  </div>

  <!-- Lightbox Modal -->
  <div id="pdp-lightbox" class="pdp-lightbox" role="dialog" aria-modal="true" aria-label="Zoomed Product Image">
    <button id="lightbox-close" class="pdp-lightbox-close" aria-label="Close zoomed image">✕</button>
    <button id="lightbox-prev" class="pdp-lightbox-nav pdp-lightbox-prev" aria-label="Previous image">←</button>
    <div class="pdp-lightbox-content">
      <img id="lightbox-img" class="pdp-lightbox-img" src="{f_info['url']}" alt="{title}" />
    </div>
    <button id="lightbox-next" class="pdp-lightbox-nav pdp-lightbox-next" aria-label="Next image">→</button>
  </div>

  <!-- Size Guide Drawer -->
  <div id="size-guide-drawer" class="drawer-modal" aria-hidden="true">
    <div class="drawer-backdrop" id="size-guide-backdrop"></div>
    <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="size-guide-heading">
      <div class="cart-title-row">
        <h2 id="size-guide-heading" class="drawer-title">Size Guide ({size_chart['unit']})</h2>
        <button id="size-guide-close" class="drawer-close" aria-label="Close size guide">✕</button>
      </div>
      <div class="drawer-content" style="padding: 24px;">
        <table class="pdp-spec-table" style="text-align: center;">
          <thead><tr>{sc_headers}</tr></thead>
          <tbody>{sc_rows}</tbody>
        </table>
        <p style="margin-top: 16px; font-size: 12px; opacity: 0.8; line-height: 1.6;">
          Measurements are in {size_chart['unit']}. {notes.get('fit', '')}
        </p>
      </div>
    </div>
  </div>

  <!-- Shared Cart Drawer -->
  <div id="cart-drawer" class="drawer-modal cart-drawer" aria-hidden="true">
    <div class="drawer-backdrop" id="cart-backdrop"></div>
    <div class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cart-heading">
      <div class="cart-title-row">
        <h2 id="cart-heading" class="drawer-title">Your Bag</h2>
        <span id="cart-count-title" class="cart-count-pill">0 items</span>
        <button id="cart-close" class="drawer-close" aria-label="Close bag">✕</button>
      </div>
      <div class="drawer-content cart-content" id="cart-items-container">
        <!-- Rendered dynamically by cart.js -->
      </div>
      <div class="cart-footer" id="cart-footer">
        <div class="cart-subtotal-row">
          <span>Subtotal</span>
          <span id="cart-subtotal" class="cart-subtotal-val">$0.00 USD</span>
        </div>
        <p class="cart-disclaimer">Shipping and taxes calculated at checkout. Demo storefront mode active.</p>
        <button id="btn-checkout" class="btn-checkout">Proceed to Checkout →</button>
      </div>
    </div>
  </div>

  <!-- Client-side Product Model Injection -->
  <script>
    window.__PRODUCT_DATA__ = {json.dumps(prod)};
  </script>
  <script type="module" src="/src/product.js"></script>
</body>
</html>
"""

def main():
    products = load_products()
    print(f"Loaded {len(products)} products from {CONTENT_DIR}")

    for handle, prod in products.items():
        html = generate_product_html(prod, products)

        # 1. Output to public/products/<handle>/index.html
        pub_out_dir = os.path.join(PUBLIC_DIR, handle)
        os.makedirs(pub_out_dir, exist_ok=True)
        pub_out_file = os.path.join(pub_out_dir, 'index.html')
        with open(pub_out_file, 'w', encoding='utf-8') as f:
            f.write(html)
        print(f"Generated {pub_out_file}")

        # 2. Output to products/<handle>/index.html in root (for direct dev routing)
        root_out_dir = os.path.join('products', handle)
        os.makedirs(root_out_dir, exist_ok=True)
        root_out_file = os.path.join(root_out_dir, 'index.html')
        with open(root_out_file, 'w', encoding='utf-8') as f:
            f.write(html)
        print(f"Generated {root_out_file}")

    print("ALL STATIC PRODUCT PAGES BUILT SUCCESSFULLY.")

if __name__ == '__main__':
    main()
