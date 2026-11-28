import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';

const ARTIFACT_DIR = 'C:\\Users\\yusuf\\.gemini\\antigravity\\brain\\2e176f6e-0daf-4425-ae43-ff36dadbc594';
const CHROME_PATH = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  console.log(`Launching test with Chrome: ${CHROME_PATH}`);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

  page.on('console', msg => {
    if (msg.type() === 'error') console.log(`[PAGE ERROR]: ${msg.text()}`);
  });

  console.log('Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await page.waitForFunction(() => typeof window.openViewer === 'function', { timeout: 10000 });
  await sleep(1000);

  // 1. TEST ARCH LONGSLEEVE (FRONT MODE & ARROWS)
  console.log('\n--- TEST 1: Arch Longsleeve Front Mode & Arrows ---');
  await page.evaluate(() => window.openViewer('arch-longsleeve'));
  await sleep(1200);

  let state = await page.evaluate(() => {
    const title = document.getElementById('viewer-title')?.textContent;
    const counter = document.getElementById('viewer-counter')?.textContent;
    const tabFront = document.getElementById('tab-front')?.classList.contains('active');
    const tabBack = document.getElementById('tab-back')?.classList.contains('active');
    const tabFlat = document.getElementById('tab-flat')?.classList.contains('active');
    const canvasVisible = !document.getElementById('viewer-canvas')?.classList.contains('dimmed');
    const galleryImgVisible = document.getElementById('viewer-gallery-img')?.classList.contains('visible');
    const dotsCount = document.querySelectorAll('.viewer-media-dot').length;
    return { title, counter, tabFront, tabBack, tabFlat, canvasVisible, galleryImgVisible, dotsCount };
  });
  console.log('Initial Front State:', state);
  if (!state.tabFront || !state.canvasVisible || state.counter !== '01 / 03') {
    throw new Error('Initial Front state mismatch: ' + JSON.stringify(state));
  }

  // Click Next Arrow (>)
  console.log('Clicking Next Arrow (>) ...');
  await page.click('#viewer-next');
  await sleep(600);

  state = await page.evaluate(() => {
    const title = document.getElementById('viewer-title')?.textContent;
    const counter = document.getElementById('viewer-counter')?.textContent;
    const galleryImg = document.getElementById('viewer-gallery-img');
    const imgSrc = galleryImg?.src;
    const imgVisible = galleryImg?.classList.contains('visible');
    const canvasDimmed = document.getElementById('viewer-canvas')?.classList.contains('dimmed');
    return { title, counter, imgSrc, imgVisible, canvasDimmed };
  });
  console.log('After 1st Next Arrow:', state);
  if (state.title !== 'STACK IN SILENCE ARCH LONGSLEEVE') {
    throw new Error('FAILED: Product changed when clicking arrow! Expected same cloth.');
  }
  if (state.counter !== '02 / 03' || !state.imgVisible || !state.imgSrc.includes('model-front-1.webp')) {
    throw new Error('FAILED: Expected model-front-1.webp and 02 / 03, got: ' + JSON.stringify(state));
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_arch_front_model1.png') });

  // Click Next Arrow (>) again
  console.log('Clicking Next Arrow (>) again ...');
  await page.click('#viewer-next');
  await sleep(600);

  state = await page.evaluate(() => {
    const title = document.getElementById('viewer-title')?.textContent;
    const counter = document.getElementById('viewer-counter')?.textContent;
    const galleryImg = document.getElementById('viewer-gallery-img');
    const imgSrc = galleryImg?.src;
    return { title, counter, imgSrc };
  });
  console.log('After 2nd Next Arrow:', state);
  if (state.title !== 'STACK IN SILENCE ARCH LONGSLEEVE') {
    throw new Error('FAILED: Product changed when clicking arrow!');
  }
  if (state.counter !== '03 / 03' || !state.imgSrc.includes('model-front-2.webp')) {
    throw new Error('FAILED: Expected model-front-2.webp and 03 / 03, got: ' + JSON.stringify(state));
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_arch_front_model2.png') });

  // 2. TEST BACK MODE
  console.log('\n--- TEST 2: Arch Longsleeve Back Mode ---');
  await page.click('#tab-back');
  await sleep(800);

  state = await page.evaluate(() => {
    const title = document.getElementById('viewer-title')?.textContent;
    const counter = document.getElementById('viewer-counter')?.textContent;
    const tabBack = document.getElementById('tab-back')?.classList.contains('active');
    const canvasVisible = !document.getElementById('viewer-canvas')?.classList.contains('dimmed');
    return { title, counter, tabBack, canvasVisible };
  });
  console.log('Back Mode initial:', state);
  if (state.counter !== '01 / 02' || !state.tabBack || !state.canvasVisible) {
    throw new Error('Back mode initial mismatch: ' + JSON.stringify(state));
  }

  // Click Next Arrow in Back Mode
  console.log('Clicking Next Arrow in Back Mode ...');
  await page.click('#viewer-next');
  await sleep(600);

  state = await page.evaluate(() => {
    const title = document.getElementById('viewer-title')?.textContent;
    const counter = document.getElementById('viewer-counter')?.textContent;
    const galleryImg = document.getElementById('viewer-gallery-img');
    const imgSrc = galleryImg?.src;
    const imgVisible = galleryImg?.classList.contains('visible');
    return { title, counter, imgSrc, imgVisible };
  });
  console.log('Back Mode after arrow:', state);
  if (state.counter !== '02 / 02' || !state.imgVisible || !state.imgSrc.includes('model-back-1.webp')) {
    throw new Error('FAILED: Expected model-back-1.webp and 02 / 02, got: ' + JSON.stringify(state));
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_arch_back_model1.png') });

  // 3. TEST FLAT MODE
  console.log('\n--- TEST 3: Arch Longsleeve Flat Mode ---');
  await page.click('#tab-flat');
  await sleep(800);

  state = await page.evaluate(() => {
    const title = document.getElementById('viewer-title')?.textContent;
    const counter = document.getElementById('viewer-counter')?.textContent;
    const tabFlat = document.getElementById('tab-flat')?.classList.contains('active');
    const galleryImg = document.getElementById('viewer-gallery-img');
    const imgSrc = galleryImg?.src;
    const isFlatClass = galleryImg?.classList.contains('is-flat');
    const imgVisible = galleryImg?.classList.contains('visible');
    return { title, counter, tabFlat, imgSrc, isFlatClass, imgVisible };
  });
  console.log('Flat Mode initial (Flat Front):', state);
  if (!state.tabFlat || !state.imgVisible || !state.isFlatClass || !state.imgSrc.includes('flat-front.webp')) {
    throw new Error('FAILED: Expected flat-front.webp in flat mode, got: ' + JSON.stringify(state));
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_arch_flat_front.png') });

  // Click Next Arrow in Flat Mode -> Flat Back!
  console.log('Clicking Next Arrow in Flat Mode ...');
  await page.click('#viewer-next');
  await sleep(600);

  state = await page.evaluate(() => {
    const title = document.getElementById('viewer-title')?.textContent;
    const counter = document.getElementById('viewer-counter')?.textContent;
    const galleryImg = document.getElementById('viewer-gallery-img');
    const imgSrc = galleryImg?.src;
    return { title, counter, imgSrc };
  });
  console.log('Flat Mode after arrow (Flat Back):', state);
  if (!state.imgSrc.includes('flat-back.webp') || state.counter !== '02 / 03') {
    throw new Error('FAILED: Expected flat-back.webp, got: ' + JSON.stringify(state));
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_arch_flat_back.png') });

  // 4. TEST MOBILE VIEWPORT (390x844) WITH ALL WE NEED TEE & MONEY ROSE SHIRT
  console.log('\n--- TEST 4: Mobile Viewport (390x844) ---');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await sleep(500);

  console.log('Opening all-we-need-tee on mobile ...');
  await page.evaluate(() => window.openViewer('all-we-need-tee'));
  await sleep(1000);

  state = await page.evaluate(() => {
    return {
      title: document.getElementById('viewer-title')?.textContent,
      counter: document.getElementById('viewer-counter')?.textContent,
      tabFront: document.getElementById('tab-front')?.classList.contains('active'),
      canvasVisible: !document.getElementById('viewer-canvas')?.classList.contains('dimmed')
    };
  });
  console.log('Mobile All We Need Tee initial:', state);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_mobile_tee_front3d.png') });

  // Next arrow on mobile
  await page.click('#viewer-next');
  await sleep(600);
  state = await page.evaluate(() => {
    const img = document.getElementById('viewer-gallery-img');
    return {
      title: document.getElementById('viewer-title')?.textContent,
      counter: document.getElementById('viewer-counter')?.textContent,
      imgSrc: img?.src,
      imgVisible: img?.classList.contains('visible')
    };
  });
  console.log('Mobile All We Need Tee Front Model:', state);
  if (!state.imgSrc.includes('model-front-1.webp')) {
    throw new Error('FAILED: Expected tee model-front-1.webp');
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_mobile_tee_front_model.png') });

  // Mobile Flat Tab
  await page.click('#tab-flat');
  await sleep(600);
  state = await page.evaluate(() => {
    const img = document.getElementById('viewer-gallery-img');
    return {
      title: document.getElementById('viewer-title')?.textContent,
      counter: document.getElementById('viewer-counter')?.textContent,
      imgSrc: img?.src
    };
  });
  console.log('Mobile All We Need Tee Flat Front:', state);
  if (!state.imgSrc.includes('flat-front.webp')) {
    throw new Error('FAILED: Expected tee flat-front.webp');
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_mobile_tee_flat_front.png') });

  // Next arrow in Flat Mode on mobile -> Flat Back
  await page.click('#viewer-next');
  await sleep(600);
  state = await page.evaluate(() => {
    const img = document.getElementById('viewer-gallery-img');
    return {
      title: document.getElementById('viewer-title')?.textContent,
      counter: document.getElementById('viewer-counter')?.textContent,
      imgSrc: img?.src
    };
  });
  console.log('Mobile All We Need Tee Flat Back:', state);
  if (!state.imgSrc.includes('flat-back.webp')) {
    throw new Error('FAILED: Expected tee flat-back.webp');
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_mobile_tee_flat_back.png') });

  // 5. TEST MONEY ROSE SHIRT
  console.log('\n--- TEST 5: Money Rose Shirt ---');
  await page.evaluate(() => window.openViewer('money-rose-shirt'));
  await sleep(1000);

  // Flat mode
  await page.click('#tab-flat');
  await sleep(600);
  state = await page.evaluate(() => {
    const img = document.getElementById('viewer-gallery-img');
    return {
      title: document.getElementById('viewer-title')?.textContent,
      counter: document.getElementById('viewer-counter')?.textContent,
      imgSrc: img?.src
    };
  });
  console.log('Money Rose Shirt Flat Front:', state);
  if (!state.imgSrc.includes('flat-front.webp')) {
    throw new Error('FAILED: Expected rose shirt flat-front.webp');
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_mobile_rose_flat_front.png') });

  // Next arrow -> Flat Back
  await page.click('#viewer-next');
  await sleep(600);
  state = await page.evaluate(() => {
    const img = document.getElementById('viewer-gallery-img');
    return {
      title: document.getElementById('viewer-title')?.textContent,
      counter: document.getElementById('viewer-counter')?.textContent,
      imgSrc: img?.src
    };
  });
  console.log('Money Rose Shirt Flat Back:', state);
  if (!state.imgSrc.includes('flat-back.webp')) {
    throw new Error('FAILED: Expected rose shirt flat-back.webp');
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'test_mobile_rose_flat_back.png') });

  console.log('\nALL TESTS PASSED WITH 100% ACCURACY!');
  await browser.close();
}

run().catch(err => {
  console.error('TEST ERROR:', err);
  process.exit(1);
});
