'use strict';
// Semua perubahan koleksi dalam tes ini hanya di profil peramban sementara.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
async function test() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const p = await browser.newPage({ viewport: { width: 1357, height: 688 }, serviceWorkers: 'block' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400 && r.url().includes('/assets/')) errors.push(new URL(r.url()).pathname);
    });
    p.setDefaultTimeout(15000);
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/');
    await p.waitForSelector('[data-do="pass"]');
    await p.waitForFunction(() => loading.hidden);
    const tap = (a) =>
      p
        .locator('[data-do="' + a + '"]:visible')
        .last()
        .click();
    await p.evaluate(() => {
      P.reduced = true;
      for (let i = 0; i < 40; i++) Progress.earnMatch(P, true);
      renderHome();
    });
    await tap('pass');
    await tap('claimPass');
    assert.equal(await p.locator('.prize').count(), 5);
    assert.equal(await p.evaluate(() => Storage.read(saveKey).pass.claimed), 100);
    await tap('pass');
    assert(await p.locator('[data-do=claimPass]').isDisabled());
    await tap('close');
    console.log('PASS Pass bulanan · 100 level · 5 gacha bonus · klaim tersimpan sekali');
    await p.evaluate(async () => {
      P.mode = 'friends';
      P.count = 6;
      P.activeTheme = 'kawah';
      P.selectedDice = 'merak';
      P.friends = ['kebo', 'sri', 'antaboga', 'jabar', 'zeus'];
      await startGame(true);
    });
    for (let i = 0; i < 6; i++) {
      await tap('card:' + i);
      await p.waitForFunction(() => !busy);
    }
    assert.equal(await p.locator('#journal,.round').count(), 0);
    for (const [width, height] of [
      [1357, 688],
      [1280, 820],
      [1024, 768],
      [390, 844],
      [844, 390],
      [320, 600],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(150);
      for (let i = 0; i < 2; i++) {
        const check = await p.evaluate(() => {
          const mid = (el) => {
            const r = el.getBoundingClientRect();
            return [r.left + r.width / 2, r.top + r.height / 2];
          };
          const blocked = $$('.plot').filter(
            (el) => document.elementFromPoint(...mid(el))?.closest('.plot') !== el,
          );
          return {
            positions: $$('.score').map((el) => {
              const [x, y] = mid(el);
              return [x > innerWidth / 2, y > innerHeight / 2];
            }),
            count: $$('.plot').length,
            blocked: blocked.map((el) => el.dataset.do),
            width: $('#wood').width,
          };
        });
        assert.equal(check.positions.length, 6);
        assert.deepEqual(check.positions.slice(0, 4), [
          [true, false],
          [false, false],
          [true, true],
          [false, true],
        ]);
        assert(check.width > 0);
        assert.equal(check.count, 28);
        assert.deepEqual(check.blocked, [], width + '×' + height + ' terhalang ' + check.blocked);
        await tap('cam');
        await p.waitForTimeout(80);
      }
    }
    console.log(
      'PASS kamera 3D · 6 ukuran layar · 4 sudut · 28 petak dapat diketuk sebelum dan sesudah rotasi',
    );
    await p.evaluate(() => {
      game.p.pos = 17;
      game.landed();
      refresh();
    });
    const id = await p.evaluate(() => game.active);
    await tap('market:1');
    await p.waitForFunction(() => !busy);
    assert.equal(await p.evaluate((id) => game.players[id].cargo, id), 300000);
    const monuments = await p.evaluate(async () => {
      const previous = structuredClone(game.tiles);
      const cities = game.tiles.filter((t) => t.type === 'city');
      for (const t of cities) {
        t.owner = 0;
        t.level = 3;
      }
      drawTiles();
      await Promise.all($$('#monuments img').map((x) => x.decode()));
      const result = [
        $$('#monuments img').length,
        $$('#landLabels strong').filter((x) => x.textContent && x.offsetHeight).length,
      ];
      game.tiles = previous;
      drawTiles();
      return result;
    });
    assert.deepEqual(monuments, [16, 16]);
    console.log('PASS 16 landmark dan 16 nama daerah tetap terlihat');
    const counts = await p.evaluate(async () => {
      let dual = 0;
      for (const d of Data.dice) {
        const stage = $('.cinema');
        const fx = rollFx({ d1: 2, d2: 6, steps: 8, skin: d.id }, stage, (n) => (n > 1000 ? 220 : 60));
        if (['UR', 'EX'].includes(d.rar)) {
          await new Promise((r) => setTimeout(r, 115));
          if (
            $$('.landedDie')
              .map((e) => e.getAttribute('aria-label'))
              .join('') === '26'
          )
            dual++;
        }
        await fx;
      }
      return [Data.dice.length, dual];
    });
    assert.deepEqual(counts, [17, 12]);
    console.log('PASS Pasar Rempah · 17 animasi dadu · hasil kedua figur UR/EX sesuai angka');
    await tap('roll');
    await p.waitForFunction(() => !busy);
    const result = await p.evaluate(async () => {
      const start = P.xp;
      // Majukan simulasi hingga eliminasi terakhir, lalu periksa alur hadiah lewat UI.
      let n = 0;
      while (game.phase !== 'end' && n++ < 1000) game.act(...game.auto());
      refresh();
      const end = P.xp;
      refresh();
      return [game.phase, end - start, P.xp - end, !!$('.matchXp')];
    });
    assert.equal(result[0], 'end');
    assert([100, 250].includes(result[1]));
    assert.equal(result[2], 0);
    assert(result[3]);
    assert.deepEqual(errors, []);
    console.log('PASS laga lokal 6 pemain · kartu → lempar → hasil · XP pemain sekali');
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
