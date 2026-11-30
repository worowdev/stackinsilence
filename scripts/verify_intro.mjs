import puppeteer from 'puppeteer-core';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const EDGE_EXE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const BASE_URL = 'http://localhost:4173';
const OUT_DIR = path.resolve('scratch/verify_intro');
fs.mkdirSync(OUT_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function startPreviewServer() {
  const srv = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], {
    shell: true,
    stdio: 'pipe',
  });
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(BASE_URL);
      if (res.ok) return srv;
    } catch (_) {}
    await sleep(250);
  }
  throw new Error('Preview server failed to start on 4173');
}

async function measureCLS(page) {
  await page.evaluateOnNewDocument(() => {
    window.__cls = 0;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch (_) {}
  });
}

async function runHandoffFrames(browser, width, height, tag) {
  const page = await browser.newPage();
  await page.setViewport({ width, height });
  await measureCLS(page);
  await page.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });

  // Wait for Enter button ready
  await page.waitForSelector('#intro-enter-wrap.ready', { timeout: 6000 });
  await page.click('#intro-enter-btn');
  await sleep(300);

  const playState = await page.evaluate(() => {
    const v = document.getElementById('intro-video');
    return {
      paused: v?.paused,
      muted: v?.muted,
      volume: v?.volume,
      inert: document.getElementById('app')?.inert,
    };
  });

  // Seek near end (7.75s) and let natural ended trigger handoff so we capture exact frames
  await page.evaluate(() => {
    const v = document.getElementById('intro-video');
    if (v) v.currentTime = Math.max(0, (v.duration || 7.93) - 0.15);
  });

  // Wait until HANDOFF starts
  await page.waitForFunction(() => window.introController?.state === 'HANDOFF', { timeout: 5000 });

  const times = [0, 100, 200, 350, 600, 900, 1300];
  // Freeze rAF handoff progression or sample via applyAlignedFrame?
  // For aligned mode, sample deterministic timestamps cleanly via applyAlignedFrame so screenshots are exact!
  const isAligned = await page.evaluate(() => document.documentElement.classList.contains('intro-handoff-aligned'));
  if (isAligned) {
    await page.evaluate(() => {
      cancelAnimationFrame(window.introController.handoffRaf);
    });
    for (const t of times) {
      await page.evaluate((ms) => {
        window.introController.applyAlignedFrame(ms);
      }, t);
      await page.screenshot({ path: path.join(OUT_DIR, `${tag}_t${String(t).padStart(4, '0')}.png`) });
    }
    await page.evaluate(() => window.introController.finish());
  } else {
    // Dissolve mode on portrait phone
    for (const t of [0, 150, 300, 450]) {
      await page.screenshot({ path: path.join(OUT_DIR, `${tag}_t${String(t).padStart(4, '0')}.png`) });
      await sleep(150);
    }
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro-on'), { timeout: 3000 });
  }

  const endState = await page.evaluate(() => ({
    cls: window.__cls || 0,
    overlayExists: !!document.getElementById('intro-overlay'),
    videoExists: !!document.getElementById('intro-video'),
    inert: document.getElementById('app')?.inert,
    introOn: document.documentElement.classList.contains('intro-on'),
  }));
  await page.close();
  return { playState, isAligned, endState };
}

async function main() {
  const srv = await startPreviewServer();
  const browser = await puppeteer.launch({
    executablePath: EDGE_EXE,
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });

  const report = {};
  try {
    // 1. Handoff captures across 1440x900, 1920x1080, 390x844
    report.handoff_1440 = await runHandoffFrames(browser, 1440, 900, '1440x900');
    report.handoff_1920 = await runHandoffFrames(browser, 1920, 1080, '1920x1080');
    report.handoff_390 = await runHandoffFrames(browser, 390, 844, '390x844');

    // 2. Full playback quality (dropped frames, sync, sound mute toggle & persistence)
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1440, height: 900 });
      await page.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#intro-enter-wrap.ready', { timeout: 6000 });

      // Wheel start -> muted
      await page.mouse.move(720, 450);
      await page.mouse.wheel({ deltaY: 120 });
      await sleep(250);
      const afterWheel = await page.evaluate(() => {
        const v = document.getElementById('intro-video');
        return { state: window.introController?.state, muted: v?.muted };
      });

      // Speaker toggle -> unmutes mid-playback & remembers
      await page.click('#intro-mute-btn');
      const afterUnmute = await page.evaluate(() => ({
        muted: document.getElementById('intro-video')?.muted,
        saved: localStorage.getItem('sis_intro_muted'),
      }));

      // Wait for Skip button at 0.8s
      await page.waitForSelector('#intro-skip-btn.visible', { timeout: 2500 });

      // Seek to 5.0s (doors opening) and capture + check playback quality
      await page.evaluate(() => {
        const v = document.getElementById('intro-video');
        if (v) v.currentTime = 5.0;
      });
      await sleep(300);
      await page.screenshot({ path: path.join(OUT_DIR, 'sync_5s_doors.png') });
      const quality = await page.evaluate(() => {
        const v = document.getElementById('intro-video');
        const q = v?.getVideoPlaybackQuality?.() || {};
        return {
          totalVideoFrames: q.totalVideoFrames,
          droppedVideoFrames: q.droppedVideoFrames,
          currentTime: v?.currentTime,
        };
      });

      // Wait for natural end -> verify nothing plays after end
      await page.waitForFunction(() => window.introController?.state === 'DONE', { timeout: 6000 });
      report.playbackAndSound = { afterWheel, afterUnmute, quality, done: true };

      // Check reload within 24h (no ?intro=1) -> skipped!
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle0' });
      const reloadSkipped = await page.evaluate(() => !document.documentElement.classList.contains('intro-on'));
      report.reloadWithin24hSkipped = reloadSkipped;
      await page.close();
    }

    // 3. Mute persistence check on fresh ?intro=1 when sis_intro_muted='1'
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1440, height: 900 });
      await page.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });
      await page.evaluate(() => localStorage.setItem('sis_intro_muted', '1'));
      await page.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#intro-enter-wrap.ready', { timeout: 6000 });
      await page.click('#intro-enter-btn');
      await sleep(200);
      report.rememberedMuteOnEnter = await page.evaluate(() => document.getElementById('intro-video')?.muted);
      await page.evaluate(() => localStorage.removeItem('sis_intro_muted'));
      await page.close();
    }

    // 4. Skip at 1s, 3s, 6s, 7.5s + Esc + 3s idle autostart
    {
      const skips = {};
      for (const sec of [1.0, 3.0, 6.0, 7.5]) {
        const page = await browser.newPage();
        await page.setViewport({ width: 1440, height: 900 });
        await page.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });
        await page.waitForSelector('#intro-enter-wrap.ready', { timeout: 6000 });
        await page.click('#intro-enter-btn');
        await page.waitForSelector('#intro-skip-btn.visible', { timeout: 2500 });
        await page.evaluate((s) => {
          const v = document.getElementById('intro-video');
          if (v) v.currentTime = s;
        }, sec);
        await page.click('#intro-skip-btn');
        await page.waitForFunction(() => window.introController?.state === 'DONE', { timeout: 3000 });
        skips[`skip_${sec}s`] = true;
        await page.close();
      }

      // Esc key skip
      const escPage = await browser.newPage();
      await escPage.setViewport({ width: 1440, height: 900 });
      await escPage.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });
      await escPage.waitForSelector('#intro-enter-wrap.ready', { timeout: 6000 });
      await escPage.click('#intro-enter-btn');
      await sleep(200);
      await escPage.keyboard.press('Escape');
      await escPage.waitForFunction(() => window.introController?.state === 'DONE', { timeout: 3000 });
      skips.esc = true;
      await escPage.close();

      // 3s idle autostart (muted)
      const idlePage = await browser.newPage();
      await idlePage.setViewport({ width: 1440, height: 900 });
      await idlePage.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });
      await idlePage.waitForSelector('#intro-enter-wrap.ready', { timeout: 6000 });
      await sleep(3300);
      const idleRes = await idlePage.evaluate(() => ({
        state: window.introController?.state,
        muted: document.getElementById('intro-video')?.muted,
      }));
      skips.idleAutoStart = idleRes;
      await idlePage.close();

      report.skipsAndIdle = skips;
    }

    // 5. Deep link #<slug>, reduced motion, tab switch, resize mid-intro, Fast 3G fallback
    {
      // Deep link
      const dlPage = await browser.newPage();
      await dlPage.goto(`${BASE_URL}/#all-we-need-tee`, { waitUntil: 'networkidle0' });
      await sleep(300);
      report.deepLinkSkipped = await dlPage.evaluate(() => ({
        introOn: document.documentElement.classList.contains('intro-on'),
        viewerOpen: document.getElementById('product-viewer')?.classList.contains('open'),
      }));
      await dlPage.close();

      // Tab switch mid-intro pauses & resumes
      const tabPage = await browser.newPage();
      await tabPage.setViewport({ width: 1440, height: 900 });
      await tabPage.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });
      await tabPage.waitForSelector('#intro-enter-wrap.ready', { timeout: 6000 });
      await tabPage.click('#intro-enter-btn');
      await sleep(300);
      await tabPage.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      const pausedOnHide = await tabPage.evaluate(() => document.getElementById('intro-video')?.paused);
      await tabPage.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await sleep(150);
      const resumedOnShow = await tabPage.evaluate(() => !document.getElementById('intro-video')?.paused);
      report.tabSwitchPauseResume = { pausedOnHide, resumedOnShow };
      await tabPage.close();

      // Reduced motion
      const rmPage = await browser.newPage();
      await rmPage.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await rmPage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle0' });
      report.reducedMotionSkipped = await rmPage.evaluate(() => !document.documentElement.classList.contains('intro-on'));
      await rmPage.close();

      // Resize mid-intro
      const rzPage = await browser.newPage();
      await rzPage.setViewport({ width: 1440, height: 900 });
      await rzPage.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'networkidle0' });
      await rzPage.waitForSelector('#intro-enter-wrap.ready', { timeout: 6000 });
      await rzPage.click('#intro-enter-btn');
      await rzPage.setViewport({ width: 1600, height: 900 });
      await rzPage.evaluate(() => {
        const v = document.getElementById('intro-video');
        if (v) v.currentTime = 7.8;
      });
      await rzPage.waitForFunction(() => window.introController?.state === 'DONE', { timeout: 5000 });
      report.resizeMidIntroOk = true;
      await rzPage.close();

      // Fast 3G readiness fallback (block video bytes to simulate slow network)
      const netPage = await browser.newPage();
      const client = await netPage.target().createCDPSession();
      await client.send('Network.emulateNetworkConditions', {
        offline: false,
        downloadThroughput: (1.6 * 1024 * 1024) / 8,
        uploadThroughput: (750 * 1024) / 8,
        latency: 150,
      });
      // Also stall video media response > 4s to confirm 4s fallback triggers cleanly
      await netPage.setRequestInterception(true);
      netPage.on('request', (req) => {
        if (req.url().includes('/assets/intro/intro.')) {
          setTimeout(() => req.abort(), 5000);
        } else {
          req.continue();
        }
      });
      await netPage.goto(`${BASE_URL}/?intro=1`, { waitUntil: 'domcontentloaded' });
      await sleep(4700);
      report.fast3gFallbackDone = await netPage.evaluate(() => !document.documentElement.classList.contains('intro-on'));
      await netPage.close();
    }

    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close().catch(() => {});
    try {
      if (process.platform === 'win32' && srv.pid) {
        spawn('taskkill', ['/pid', String(srv.pid), '/f', '/t']);
      } else {
        srv.kill('SIGKILL');
      }
    } catch (_) {}
  }
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
