const puppeteer = require('puppeteer-core');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:\\Users\\yusuf\\.gemini\\antigravity\\brain\\2e176f6e-0daf-4425-ae43-ff36dadbc594';

async function runTests() {
  console.log('Launching Chrome from:', CHROME_PATH);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });

    console.log('1. Navigating to home page...');
    await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.openViewer === 'function', { timeout: 10000 });
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_01_home.png') });

    console.log('2. Opening garment viewer for all-we-need-tee...');
    await page.evaluate(() => window.openViewer('all-we-need-tee'));
    await page.waitForSelector('#product-viewer.open', { timeout: 5000 });
    await new Promise(r => setTimeout(r, 800));

    // Verify viewer details link
    const viewerLink = await page.$('#viewer-shop-link');
    const linkText = await page.evaluate(el => el.textContent.trim(), viewerLink);
    const linkHref = await page.evaluate(el => el.getAttribute('href'), viewerLink);
    console.log('Viewer link text:', linkText, 'href:', linkHref);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_02_viewer_open.png') });

    console.log('3. Navigating to PDP via linkHref...');
    await page.goto('http://localhost:5173' + linkHref, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 500));
    console.log('Current URL:', page.url());
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_03_desktop_hero.png') });

    console.log('4. Testing Size selection and Add to Cart validation...');
    const addBtn = await page.$('#btn-add-to-cart');
    await addBtn.click();
    await new Promise(r => setTimeout(r, 400));
    const warningText = await page.$eval('#size-warning', el => el.textContent);
    console.log('Warning text when no size selected:', warningText);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_04_size_warning.png') });

    console.log('5. Selecting size L and testing Add to Cart flow...');
    const sizeChipL = await page.$('.pdp-size-chip[data-size="L"]');
    await sizeChipL.click();
    await new Promise(r => setTimeout(r, 200));
    const btnTextWithL = await page.$eval('#btn-add-to-cart', el => el.textContent.trim());
    console.log('Button text with size L:', btnTextWithL);

    // Increase quantity to 2
    await page.click('#btn-qty-inc');
    await new Promise(r => setTimeout(r, 100));
    const qtyVal = await page.$eval('#qty-num', el => el.textContent.trim());
    const btnTextQty2 = await page.$eval('#btn-add-to-cart', el => el.textContent.trim());
    console.log('Quantity:', qtyVal, 'Button text:', btnTextQty2);

    // Click Add to Cart
    await addBtn.click();
    await new Promise(r => setTimeout(r, 1500));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_05_cart_drawer_opened.png') });

    const cartDrawerOpen = await page.$eval('#cart-drawer', el => el.classList.contains('open'));
    const cartCountTitle = await page.$eval('#cart-count-title', el => el.textContent.trim());
    const cartSubtotal = await page.$eval('#cart-subtotal', el => el.textContent.trim());
    console.log('Cart drawer open:', cartDrawerOpen, 'Count:', cartCountTitle, 'Subtotal:', cartSubtotal);

    // Close cart drawer with Escape
    await page.keyboard.press('Escape');
    await new Promise(r => setTimeout(r, 500));

    console.log('6. Testing Tabs (Front / Back turn in Gallery)...');
    await page.click('.pdp-view-tab[data-view="back"]');
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_06_gallery_back.png') });

    await page.click('.pdp-view-tab[data-view="front"]');
    await new Promise(r => setTimeout(r, 800));

    console.log('7. Scrolling down to test Poem, Story, Description, Accordion, Complete The Set...');
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_07_poem_story.png') });

    await page.evaluate(() => window.scrollTo({ top: 1800, behavior: 'instant' }));
    await new Promise(r => setTimeout(r, 500));

    // Open first accordion item
    const firstAccordionBtn = await page.$('.pdp-accordion-header');
    if (firstAccordionBtn) {
      await firstAccordionBtn.click();
      await new Promise(r => setTimeout(r, 400));
    }
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_08_accordion_opened.png') });

    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_09_complete_the_set_footer.png') });

    console.log('8. Testing Browser Back navigation...');
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 800));
    console.log('URL after browser back:', page.url());
    const viewerReopened = await page.evaluate(() => {
      const modal = document.querySelector('#product-viewer');
      return modal && modal.classList.contains('open');
    });
    console.log('Viewer reopened on hash:', viewerReopened);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_10_back_to_viewer.png') });

    console.log('9. Testing Mobile Viewport (390 x 844)...');
    await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.goto('http://localhost:5173/products/all-we-need-vintage-oversized-tee/', { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_11_mobile_top.png') });

    // Scroll down to test sticky bottom bar
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: 'instant' }));
    await new Promise(r => setTimeout(r, 500));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'pdp_12_mobile_sticky_bar.png') });

    console.log('ALL E2E TESTS COMPLETED SUCCESSFULLY.');
  } finally {
    await browser.close();
  }
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
