'use strict';
// Uji tanpa akun produksi. Server, dua pemain dan satu peramban pemulihan bersifat sementara.
const { readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { once } = require('node:events');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const { chromium } = require('playwright-core');
const { serve } = require('../server.cjs');
const handler = require('../lib/http.cjs');
const { league } = require('../lib/league.cjs');
const button = (page, action) => page.locator('[data-do="' + action + '"]:visible').first();
const tap = (page, action) => button(page, action).click();

async function test() {
  const oldAdmin = process.env.JURAGAN_TEST_ADMIN_ID;
  delete process.env.JURAGAN_TEST_ADMIN_ID;
  const db = new PGlite();
  const sql = async (q, params) => (await db.query(q, params)).rows;
  const route = handler(false, (body) => league(body, sql));
  const server = createServer((req, res) => (req.url === '/api/league' ? route(req, res) : serve(req, res)));
  let browser;
  try {
    await db.exec('CREATE ROLE juragan_app;' + readFileSync('db/002-league.sql', 'utf8'));
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    const errors = [];
    async function device(width, height) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base);
      await page.waitForFunction(() => loading.hidden);
      return page;
    }
    const [a, b, backup] = await Promise.all([device(1100, 720), device(390, 844), device(844, 390)]);
    for (const [page, name] of [
      [a, 'Rimba'],
      [b, 'Tirta'],
    ]) {
      await tap(page, 'profile');
      await page.fill('#nicknameInput', name);
      await page.locator('#nickname button').click();
      await tap(page, 'profile');
      await tap(page, 'sync:open');
      await tap(page, 'sync:create');
      await page.waitForSelector('#myCode');
    }
    await tap(backup, 'profile');
    await tap(backup, 'sync:open');
    await tap(backup, 'sync:input');
    await backup.fill('#syncInput', await a.locator('#myCode').inputValue());
    await tap(backup, 'sync:check');
    await tap(backup, 'sync:receive');
    await button(backup, 'sync:now').waitFor();
    assert.equal(await backup.evaluate(() => P.playerName), 'Rimba');
    console.log('PASS profil · pemulihan di perangkat lain');
    for (const [page, hero] of [
      [a, 'gatotkaca'],
      [b, 'nyai'],
    ]) {
      await tap(page, 'close');
      await tap(page, 'league');
      await tap(page, 'pilot:' + hero);
      await page.waitForSelector('[data-do="pilot:' + hero + '"].picked');
      await tap(page, 'league:queue');
    }
    const both = (f) => Promise.all([a, b].map(f));
    await both((p) => p.waitForSelector('.orderCard'));
    await both((p) => p.waitForSelector('#turnClock'));
    const [first, next] = (await a.evaluate(() => myTurn())) ? [a, b] : [b, a];
    await tap(first, 'card:0');
    await tap(next, 'card:1');
    await both((p) => p.waitForFunction(() => game.phase === 'roll' && !busy));
    assert.deepEqual(await a.evaluate(() => game.order), await b.evaluate(() => game.order));
    await a.locator('.boardHud [data-talk="open"]').click();
    await a.fill('#talkInput', 'Salam dari Rimba!');
    await a.press('#talkInput', 'Enter');
    await b.waitForSelector('.boardHud .talkCount');
    await b.locator('.boardHud [data-talk="open"]').click();
    await b.locator('#talkLog').getByText('Salam dari Rimba!').waitFor();
    assert.match(await b.innerText('#talkHint'), /dtk/);
    await both((p) => p.locator('#talkLayer [data-talk="join"]').click());
    await both((p) => p.waitForSelector('#talkVoice .voiceToggle'));
    await both((p) => p.keyboard.press('Escape'));
    assert.deepEqual(await a.evaluate(() => game.seq), await b.evaluate(() => game.seq));
    console.log('PASS chat Ranked · bertukar pesan dan masuk suara tanpa menghentikan waktu laga');
    await tap(a, 'pause');
    await tap(a, 'league:forfeit');
    await tap(a, 'league:concede');
    await both((p) => p.waitForSelector('.result'));
    await both(async (p) => assert.equal(await p.locator('audio, .talkDock:visible').count(), 0));
    assert.match(await a.innerText('.rankResult'), /-16 /);
    assert.match(await b.innerText('.rankResult'), /\+16 /);
    await both((p) => tap(p, 'leave'));
    await tap(b, 'league:board');
    await b.waitForSelector('.leagueRow.mine');
    assert.match(await b.locator('.leagueRow.mine').first().innerText(), /Tirta/);
    console.log('PASS duel ranked · pemilihan jagoan, kartu giliran, hasil Elo dan papan nasional');
    await a.waitForFunction(() => !Storage.read('juragan-profile-v1').dirty);
    await tap(backup, 'close');
    await tap(backup, 'daily');
    await tap(backup, 'gift');
    await tap(backup, 'profile');
    await tap(backup, 'sync:open');
    await tap(backup, 'sync:now');
    await button(backup, 'sync:send').waitFor();
    await tap(backup, 'sync:receive');
    await button(backup, 'sync:now').waitFor();
    assert.equal(await backup.evaluate(() => P.coins), await a.evaluate(() => P.coins));
    assert.deepEqual(errors, []);
    console.log('PASS profil · konflik terdeteksi dan diselesaikan tanpa menimpa otomatis');
    // Gunakan hanya ID akun sementara dari basis data uji.
    const [owner] = await sql(
      "SELECT id FROM public.juragan_players_v1 WHERE profile->>'playerName'='Tirta'",
    );
    process.env.JURAGAN_TEST_ADMIN_ID = owner.id;
    await both(async (p) => {
      await p.reload();
      await p.waitForFunction(() => loading.hidden);
      await tap(p, 'profile');
    });
    await button(b, 'league:admin').waitFor();
    assert.equal(await a.locator('[data-do="league:admin"]').count(), 0);
    await tap(b, 'league:admin');
    const start = await b.evaluate(() => [P.coins, P.gems, P.xp]);
    assert.equal(await b.locator('#testTools').count(), 1);
    await tap(b, 'league:admin-unlock');
    await b.waitForFunction(
      () =>
        P.ownedMaps.kawah === 1 &&
        P.ownedChars.sri === 1 &&
        P.ownedDice.includes('nagaapi') &&
        P.pendants.teratai === 1,
    );
    await tap(b, 'league:admin-max');
    await b.waitForFunction(() => P.ownedChars.sri === 3 && P.pendants.teratai === 3);
    const amounts = [100000, 750, 3500];
    for (const [i, k] of ['coins', 'gems', 'xp'].entries()) {
      await b.fill('#grant-' + k, String(amounts[i]));
      await tap(b, 'league:admin-' + k);
      await b.waitForFunction(([k, n]) => P[k] === n, [k, start[i] + amounts[i]]);
    }
    await tap(b, 'league:admin-pass');
    await b.waitForFunction(() => Progress.passStatus(P).level === 100);
    await b.reload();
    await b.waitForFunction(() => loading.hidden);
    assert.deepEqual(
      await b.evaluate(() => [P.coins, P.gems, P.xp]),
      start.map((v, i) => v + amounts[i]),
    );
    assert.equal(await b.evaluate(() => Object.hasOwn(Storage.read(saveKey), 'canTest')), false);
    await tap(backup, 'sync:input');
    await backup.fill('#syncInput', await b.evaluate(() => Storage.read('juragan-profile-v1').key));
    await tap(backup, 'sync:check');
    await tap(backup, 'sync:receive');
    await tap(backup, 'league:admin');
    assert.equal(await backup.evaluate(() => P.ownedChars.sri), 3);
    assert.equal(await backup.evaluate(() => P.gems), start[1] + 750);
    await tap(backup, 'close');
    await tap(backup, 'profile');
    await tap(backup, 'sync:open');
    await tap(backup, 'sync:input');
    await backup.fill('#syncInput', await a.evaluate(() => Storage.read('juragan-profile-v1').key));
    await tap(backup, 'sync:check');
    await tap(backup, 'sync:receive');
    await button(backup, 'sync:now').waitFor();
    assert.equal(await backup.locator('[data-do="league:admin"]').count(), 0);
    assert.equal(await backup.evaluate(() => Progress.passStatus(P).level), 0);
    assert.deepEqual(errors, []);
    await tap(backup, 'close');
    await tap(backup, 'league:redeem');
    const [coins, gems] = await backup.evaluate(() => [P.coins, P.gems]);
    await backup.fill('#redeemCode', 'penyusurya');
    await tap(backup, 'league:claimCode');
    await backup.waitForSelector('[data-do="prize:dice:penyu"]');
    assert.deepEqual(await backup.evaluate(() => [P.coins, P.gems, P.ownedDice.includes('penyu')]), [
      coins + 50000,
      gems + 2000,
      true,
    ]);
    await tap(backup, 'prize:dice:penyu');
    await tap(backup, 'equip');
    assert.equal(await backup.evaluate(() => P.selectedDice), 'penyu');
    assert.deepEqual(errors, []);
    console.log('PASS Redeem · Penyu Surya EX, +50.000 koin, +2.000 berlian dan pakai dadu');
    console.log('PASS Panel Admin · ponsel, koleksi dan EX, saldo, XP, Pass, pemulihan dan pergantian akun');
  } finally {
    if (oldAdmin === undefined) delete process.env.JURAGAN_TEST_ADMIN_ID;
    else process.env.JURAGAN_TEST_ADMIN_ID = oldAdmin;
    await browser?.close();
    server.close();
    await db.close();
  }
}
test().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
