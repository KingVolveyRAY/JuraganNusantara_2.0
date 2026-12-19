'use strict';
// Jalankan pada profil Chromium sementara agar pemeriksaan installability berlaku juga di CI.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
async function test() {
  const context = await chromium.launchPersistentContext('', {
    executablePath: process.env.CHROMIUM_PATH,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const url = process.env.GAME_URL || 'http://127.0.0.1:3000/';
    await page.addInitScript(() => {
      const BrowserAudio = Audio;
      window.Audio = class extends BrowserAudio {
        constructor(...args) {
          super(...args);
          window.musicTest = this;
        }
      };
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#loading .mascot');
    await page.waitForFunction(() => document.getElementById('loading').hidden);
    await page.waitForFunction(() => !!navigator.serviceWorker?.controller, undefined, { timeout: 90000 });
    const cached = await page.evaluate(async () => {
      const keys = await caches.keys();
      const cache = await caches.open(keys.find((k) => k.startsWith('juragan-v1-')));
      return (await cache.keys()).map((r) => new URL(r.url).pathname);
    });
    assert(cached.includes('/index.html') && cached.includes('/assets/komo.webp'));
    assert(!cached.some((s) => s.startsWith('/api/')));
    const cdp = await context.newCDPSession(page);
    await cdp.send('Page.enable');
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    assert.deepEqual(installabilityErrors, []);
    console.log('PASS PWA · install errors [] · cache', cached.length);
    await page.locator('[data-do="prefs"]').first().click();
    await page.waitForSelector('[data-do="install"]');
    assert.match(await page.locator('#offlineStatus').innerText(), /siap dimainkan/);
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#loading .mascot');
    await page.waitForFunction(() => loading.hidden);
    await page.locator('[data-do="start"]').first().click();
    await page.waitForSelector('#loading .mascot');
    await page.waitForFunction(() => window.musicTest.currentTime > 0.1);
    assert.equal(Math.round(await page.evaluate(() => musicTest.duration)), 108);
    const clip = await page.evaluate(async () => {
      const r = await fetch('/assets/layar.mp3', { headers: { Range: 'bytes=5-20' } });
      return [r.status, (await r.arrayBuffer()).byteLength];
    });
    assert.deepEqual(clip, [206, 16]);
    console.log('PASS musik luring · 108 detik · HTTP Range 206');
    await page.locator('.orderCard').first().click();
    await page.waitForFunction(() => game?.seq >= 1);
    assert.deepEqual(errors, []);
    console.log('PASS offline · muat ulang → Komo → mulai → animasi peta → kartu');
  } finally {
    await context.close();
  }
}
test().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
