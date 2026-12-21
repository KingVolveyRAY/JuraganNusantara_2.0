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
      const play = HTMLMediaElement.prototype.play;
      window.played = [];
      HTMLMediaElement.prototype.play = function (...args) {
        if (this.src) window.played.push(new URL(this.src, location.href).pathname);
        return play.apply(this, args);
      };
      // Ukur gain pada jalur musik asli, tanpa mengganti sumber audio.
      const original = AudioContext.prototype.createMediaElementSource;
      AudioContext.prototype.createMediaElementSource = function (element) {
        const source = original.call(this, element);
        if (element !== window.musicTest) return source;
        const connect = source.connect.bind(source);
        source.connect = (bus) => {
          window.musicBus = bus;
          window.meter = this.createAnalyser();
          bus.connect(meter);
          return connect(bus);
        };
        return source;
      };
      window.hasAudio = () => {
        if (!window.meter) return false;
        const data = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(data);
        return data.some((x) => Math.abs(x) > 0.0002);
      };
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
    const songs = ['/assets/jejak.mp3', '/assets/layar.mp3'];
    assert.deepEqual(cached.filter((x) => x.endsWith('.mp3')).sort(), songs);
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
    const waitSong = async (id, duration, level) => {
      await page.waitForFunction(
        ({ id, duration, level }) =>
          musicTest.currentSrc.endsWith('/' + id + '.mp3') &&
          Math.round(musicTest.duration) === duration &&
          musicTest.currentTime > 0.15 &&
          !musicTest.paused &&
          window.musicBus &&
          Math.abs(musicBus.gain.value - level) < 0.002 &&
          window.hasAudio(),
        { id, duration, level },
      );
      const clip = await page.evaluate(async (name) => {
        const r = await fetch('/assets/' + name + '.mp3', { headers: { Range: 'bytes=5-20' } });
        return [r.status, (await r.arrayBuffer()).byteLength];
      }, id);
      assert.deepEqual(clip, [206, 16]);
    };
    await page.locator('[data-do="prefs"]').first().click();
    await waitSong('layar', 108, 0.24);
    await page.evaluate(() => sound.power());
    await page.waitForFunction(() => musicBus.gain.value < 0.09);
    await page.waitForFunction(() => musicBus.gain.value > 0.235);
    console.log('PASS musik lobi 108 dtk · gain 24% → di bawah 9% saat jurus → pulih');
    await page.locator('[data-audio="matchVolume"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.locator('#overlay [data-do=close]').first().click();
    await page.locator('[data-do=chars]').first().click();
    await page.locator('[data-do="select:zeus"]').click();
    await page.waitForSelector('.inspect h3:has-text("Zeus")');
    assert.equal(await page.locator('[data-do^="speak:"]').count(), 0);
    await page.locator('#overlay [data-do=close]').first().click();
    await page.locator('[data-do="start"]').first().click();
    await page.locator('[data-do=saveMode]').click();
    await page.waitForSelector('#loading .mascot');
    await waitSong('jejak', 96, 0.19);
    await page.locator('#shroud [data-do=pause]').click();
    await page.locator('#overlay [data-do=mute]').click();
    await page.waitForFunction(() => musicTest.paused);
    await page.locator('#overlay [data-do=mute]').click();
    await waitSong('jejak', 96, 0.19);
    await page.locator('#overlay [data-do=leave]').click();
    await waitSong('layar', 108, 0.24);
    assert.equal(await page.evaluate(() => Storage.read(saveKey).matchVolume), 19);
    console.log('PASS lagu laga 96 dtk · volume, bisu, kembali ke lobi dan Range 206 luring');
    await page.locator('[data-do=start]').first().click();
    await page.locator('[data-do=resumeLocal]').click();
    await waitSong('jejak', 96, 0.19);
    await page.locator('.orderCard').first().click();
    await page.waitForFunction(() => game?.seq >= 1);
    assert.deepEqual(await page.evaluate(() => [...new Set(window.played)].sort()), songs);
    console.log('PASS pilih karakter dan mulai laga · hanya dua lagu diputar, tanpa dialog karakter');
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
