'use strict';
// Ponsel, tablet dan desktop terpisah. Perangkat simulasi Chromium, tanpa mikrofon pengguna.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { chromium } = require('playwright-core');
const { serve } = require('../server.cjs');
const tap = (page, name) =>
  page
    .locator('[data-do="' + name + '"]:visible')
    .first()
    .click();
const talk = (page, name) =>
  page
    .locator('[data-talk="' + name + '"]:visible')
    .last()
    .click();
const send = async (page, text) => {
  await page.fill('#talkInput', text);
  await page.press('#talkInput', 'Enter');
  await page.waitForFunction(() => document.getElementById('talkInput').value === '');
};
const shot = async (page, name) => {
  if (!process.env.SHOTS) return;
  await page.waitForTimeout(260);
  await page.screenshot({ path: process.env.SHOTS + '/' + name + '.jpg', quality: 88 });
};
async function test() {
  const live = process.env.GAME_URL;
  if (!live) delete process.env.DATABASE_URL;
  const server = createServer(serve);
  if (!live) {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
  }
  const base = live || 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const errors = [],
    pages = [];
  async function device(width, height, name, hero) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(35000);
    pages.push(page);
    page.on('pageerror', (err) => {
      console.error('pageerror', err.message);
      errors.push(err.message);
    });
    await page.addInitScript(() => {
      window.pcs = [];
      window.captured = [];
      const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (opts) => {
        const s = await real(opts);
        captured.push(...s.getAudioTracks());
        return s;
      };
      const Peer = RTCPeerConnection;
      window.RTCPeerConnection = class extends Peer {
        constructor(config) {
          super(config);
          pcs.push(this);
        }
      };
    });
    await page.goto(base);
    await page.waitForFunction(() => loading.hidden);
    await page.evaluate(
      ([name, hero]) => {
        P.playerName = name;
        P.selectedChar = hero;
        renderHome();
      },
      [name, hero],
    );
    await tap(page, 'start');
    await tap(page, 'modeSet:online');
    await tap(page, 'saveMode');
    await page.waitForSelector('#joinCode');
    return page;
  }
  try {
    const [a, b, ...others] = await Promise.all([
      device(1120, 720, 'Rimba', 'gatotkaca'),
      device(390, 844, 'Tirta', 'nyai'),
      ...(!live
        ? [
            device(812, 375, 'Banyu', 'komo'),
            device(320, 610, 'Wulan', 'kancil'),
            device(760, 560, 'Bima', 'zeus'),
            device(375, 760, 'Genta', 'jabar'),
          ]
        : []),
    ]);
    await tap(a, 'room:create');
    await a.waitForSelector('.lobbyChat');
    const code = await a.innerText('.panelBody h2');
    for (const page of [b, ...others]) {
      await page.fill('#joinCode', code);
      await tap(page, 'room:join');
      await page.waitForSelector('.lobbyChat');
    }
    const all = [a, b, ...others];
    await a.waitForFunction((n) => document.querySelectorAll('.standing').length === n, all.length);
    await shot(b, 'lobby');
    await talk(a, 'open');
    await send(a, 'Halo, siap main bareng?');
    await b.waitForSelector('.talkCount');
    await talk(b, 'open');
    await b.getByText('Halo, siap main bareng?').waitFor();
    await send(b, 'Siap! Ayo main 🎲');
    await a.getByText('Siap! Ayo main 🎲').waitFor();
    await shot(b, 'chat');
    await shot(a, 'desktop');
    if (!live) {
      await Promise.all(others.map((p) => talk(p, 'open')));
      await send(others[0], '<i>Ini teks</i>');
      await b.getByText('<i>Ini teks</i>').waitFor();
      assert.equal(await b.locator('#talkLog i').count(), 0);
      await shot(others[0], 'landscape');
      await shot(others[1], 'small');
    }
    console.log('PASS chat di ruang tunggu · ' + all.length + ' pemain, pesan dua arah, jumlah pesan baru');
    await Promise.all(all.map((p) => talk(p, 'join')));
    await Promise.all(all.map((p) => p.waitForSelector('#talkVoice .voiceToggle')));
    for (const p of all) assert.equal(await p.evaluate(() => captured.length), 0);
    await Promise.all(
      all.map((p) =>
        p.waitForFunction(
          (n) => pcs.filter((pc) => pc.connectionState === 'connected').length === n,
          all.length - 1,
          { timeout: 50000 },
        ),
      ),
    );
    console.log('PASS WebRTC · ' + (all.length * (all.length - 1)) / 2 + ' koneksi, masuk tanpa mikrofon');
    await Promise.all([a, b].map((p) => talk(p, 'mic')));
    await Promise.all(
      all.map((p) =>
        p.waitForFunction(
          async () => {
            for (const pc of pcs) {
              const stats = await pc.getStats();
              if (
                [...stats.values()].some(
                  (r) =>
                    r.type === 'inbound-rtp' &&
                    r.kind === 'audio' &&
                    r.packetsReceived > 0 &&
                    r.totalAudioEnergy > 0,
                )
              )
                return true;
            }
            return false;
          },
          undefined,
          { timeout: 24000 },
        ),
      ),
    );
    await shot(b, 'voice');
    await b.locator('#talkRoster button').first().click();
    assert.equal(
      await b.evaluate(() => [...document.querySelectorAll('audio')].filter((a) => a.muted).length),
      1,
    );
    assert.equal(await b.getByText('Halo, siap main bareng?').count(), 0);
    await b.locator('#talkRoster button').first().click();
    await talk(b, 'mic');
    await b.waitForFunction(() => captured[0].readyState === 'ended');
    console.log('PASS energi audio diterima dua arah · bisukan pemain · mikrofon benar-benar berhenti');
    if (!live) {
      const c = others[1];
      await c.evaluate(
        () =>
          (navigator.mediaDevices.getUserMedia = async () => {
            throw new DOMException('Denied', 'NotAllowedError');
          }),
      );
      await talk(c, 'mic');
      await c.getByText(/belum diizinkan/).waitFor();
      await talk(c, 'leave');
      await c.waitForFunction(() => pcs.every((p) => p.connectionState === 'closed'));
      await talk(c, 'quick2');
      await b.locator('#talkLog').getByText('Keren!').waitFor();
      console.log('PASS izin ditolak dan keluar suara · chat tetap jalan');
    }
    await Promise.all(all.map((p) => talk(p, 'close')));
    await tap(a, 'room:start');
    await Promise.all(all.map((p) => p.waitForSelector('.orderCard')));
    await shot(b, 'deal');
    for (const [i, p] of all.entries()) await tap(p, 'card:' + i);
    await Promise.all(all.map((p) => p.waitForFunction(() => game?.phase === 'roll' && !busy)));
    await shot(b, 'board');
    await shot(a, 'boardWide');
    if (!live) await shot(others[1], 'boardSmall');
    await talk(a, 'open');
    await talk(a, 'emote0');
    await b.waitForSelector('#emote0');
    await talk(b, 'open');
    await talk(b, 'emote2');
    await a.waitForSelector('#emote1');
    console.log('PASS balas emote di papan · dua perangkat');
    const turnIndex = await a.evaluate(() => game.active);
    const turn = all[turnIndex];
    const receiver = all[(turnIndex + 1) % all.length];
    await talk(turn, 'open');
    await turn.focus('#talkInput');
    await turn.keyboard.type('Tes di papan');
    await turn.keyboard.press('Enter');
    await receiver.waitForSelector('.boardHud .talkCount');
    await talk(receiver, 'open');
    await receiver.getByText('Tes di papan').waitFor();
    assert.equal(await turn.evaluate(() => game.phase), 'roll');
    await shot(receiver, 'onBoard');
    await Promise.all([turn, receiver].map((p) => p.keyboard.press('Escape')));
    assert.equal(await a.evaluate(() => captured[0].readyState), 'live');
    for (const p of all) {
      await tap(p, 'pause');
      await tap(p, 'leave');
      await p.waitForFunction(
        () =>
          !game &&
          pcs.every((pc) => pc.connectionState === 'closed') &&
          captured.every((t) => t.readyState === 'ended'),
      );
    }
    if (!live) {
      await a.reload();
      await a.waitForFunction(() => loading.hidden);
      await tap(a, 'start');
      await tap(a, 'room:resume');
      await a.waitForFunction(() => game && !busy && seat === 0 && !game.players[seat].bot);
      assert((await a.evaluate(() => game.seq)) >= all.length);
      await tap(a, 'pause');
      await tap(a, 'leave');
      console.log('PASS kembali ke ruang dari lobi setelah memuat ulang');
    }
    assert.deepEqual(errors, []);
    console.log(
      'PASS ruang → kartu → chat di papan tanpa melempar dadu → keluar dan hentikan seluruh koneksi',
    );
  } catch (e) {
    for (const [i, p] of pages.entries()) {
      await shot(p, 'issue' + i).catch(() => {});
      console.error(
        await p
          .evaluate(() => [
            document.querySelector('#talkNotice')?.innerText,
            document.querySelector('#talkRoster')?.innerText,
            pcs.map((pc) =>
              [
                pc.connectionState,
                pc.iceConnectionState,
                pc.signalingState,
                pc.localDescription?.sdp.match(/a=candidate:/g)?.length || 0,
                pc.remoteDescription?.sdp.match(/a=candidate:/g)?.length || 0,
              ].join(' '),
            ),
          ])
          .catch(() => null),
      );
    }
    throw e;
  } finally {
    await browser.close();
    if (!live) server.close();
  }
}
test().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
