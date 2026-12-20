'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');
const { stored } = require('../lib/db.cjs');
const { league } = require('../lib/league.cjs');
const { create, transition } = require('../lib/room.cjs');
const D = require('../src/data.js');
const P = require('../src/progress.js');
const { Game, skill } = require('../src/engine.js');
const player = { hero: 'zeus', dice: 'penyu', name: 'Mega' };
test('Koleksi Saga, 16 landmark unik, satu suara untuk setiap karakter', () => {
  const cities = D.tiles.filter((x) => x.type === 'city');
  assert.equal(new Set(cities.map((x) => D.landmarks[x.id])).size, 16);
  for (const t of cities) assert.ok(t.lmName && fs.existsSync('assets/' + D.landmarks[t.id] + '.webp'));
  const p = P.clean({ coins: 10000000, gems: 100000 });
  for (const h of D.characters) {
    assert.ok(fs.statSync('assets/voices/' + h.id + '.mp3').size > 1000);
    assert.ok(fs.existsSync('assets/' + h.id + '.webp') && skill(h.id).id);
    if (['TOKOH', 'DEWA'].includes(h.rar))
      assert.equal(
        P.buy(p, 'chars', h.id, 'gems'),
        ['kerja', 'situs', 'jendral', 'sekretaris'].includes(h.id),
      );
  }
  assert.equal(D.characters.filter((x) => x.rar === 'TOKOH').length, 7);
  assert.equal(D.characters.filter((x) => x.rar === 'DEWA').length, 4);
  for (const n of [1, 5, 10]) {
    assert.equal(
      D.sagaRates[n].reduce((a, b) => a + b),
      100,
    );
    const drops = D.draw(p, 'saga', 'gems', n, () => 0.9999);
    assert.ok(drops.length === n && drops.every((d) => d.id === 'zeus' && d.rar === 'DEWA'));
  }
  assert.equal(D.draw(p, 'saga', 'coins', 1, () => 0.75)[0].rar, 'TOKOH');
  assert.equal(D.draw(p, 'saga', 'coins', 1, () => 0.94)[0].rar, 'DEWA');
});
test('Enam kursi, bot mengambil alih, kembali ke status terbaru tanpa membocorkan kartu', () => {
  const r = create({ map: 'pagi' }, '123ABC', 0);
  const run = (action, t, extra) => transition(r, { action, player, ...extra }, t).reply;
  const users = Array.from({ length: 6 }, (_, i) => run(i ? 'join' : 'create', 10 + i));
  assert.throws(() => run('join', 18), /penuh/);
  const { key } = users[0];
  run('start', 20, { key });
  run('away', 25, { key });
  assert.throws(() => run('resume', 26, { key: 'palsu' }), /berakhir/);
  const bot = run('poll', 3000, { key: users[5].key, seq: 0 });
  assert.equal(bot.frame.state.seq, 1);
  assert.equal(bot.frame.state.players[0].bot, true);
  const back = run('resume', 3100, { key });
  assert.equal(back.frame.state.players[0].bot, false);
  assert.equal(back.frame.state.seq, 1);
  assert.ok(back.frame.reset && back.frame.state.deck.every((v) => v === 0 || v === 1));
  assert.equal(back.seat, 0);
  const chat = run('talk', 4000, { key, op: 'emote', text: '👏', seat: 5 });
  assert.equal(chat.talk.lines.at(-1).seat, 0);
  assert.throws(() => run('talk', 4100, { key, op: 'emote', text: '🔥' }), /Tunggu/);
  assert.throws(() => run('talk', 5000, { key, op: 'emote', text: '<svg>' }), /Emote/);
  for (const u of users) run('away', 5200, { key: u.key });
  const next = run('resume', 80000, { key: users[1].key });
  assert.equal(next.frame.state.seq, 1);
  assert.equal(next.frame.state.active, 1);
  assert.equal(next.frame.state.players[1].bot, false);
  assert.equal(
    run('move', 80001, { key: users[1].key, seq: 1, cmd: 'card', val: next.frame.state.deck.indexOf(1) })
      .frame.state.seq,
    2,
  );
});
test('Postgres menyimpan ruang kosong 24 jam dan menolak penukaran kode ganda meski ada sinkronisasi', async () => {
  const db = new PGlite();
  try {
    const sql = async (q, args) => (await db.query(q, args)).rows;
    await db.exec(
      'CREATE ROLE juragan_app;' +
        fs.readFileSync('db/001-rooms.sql', 'utf8') +
        fs.readFileSync('db/002-league.sql', 'utf8'),
    );
    const request = (action, extra = {}) => league({ action, ...extra }, sql);
    const u = await request('register', {
      profile: { coins: 1200, gems: 160, redemptions: { PENYUSURYA: true } },
    });
    const data = { key: u.key, revision: u.revision, code: '  penyusurya  ', coins: 1e9 };
    await assert.rejects(request('redeem', { ...data, code: 'xxx' }), /tidak ditemukan/);
    const trials = await Promise.allSettled([request('redeem', data), request('redeem', data)]);
    assert.equal(trials.filter((r) => r.value?.gift).length, 1);
    const updated = await request('load', { key: u.key });
    assert.equal(updated.profile.coins, 51200);
    assert.equal(updated.profile.gems, 2160);
    assert.equal(updated.profile.ownedDice.filter((x) => x === 'penyu').length, 1);
    assert.ok(!updated.profile.redemptions);
    const saved = await request('save', {
      key: u.key,
      revision: updated.revision,
      profile: { ...updated.profile, redemptions: {} },
    });
    await assert.rejects(request('redeem', { ...data, revision: saved.revision }), /sudah/);
    const { key, code } = await stored({ action: 'create', player }, sql);
    const guest = await stored({ action: 'join', code, player }, sql);
    await stored({ action: 'start', key, code }, sql);
    for (const token of [key, guest.key]) await stored({ action: 'away', code, key: token }, sql);
    await db.exec("UPDATE public.juragan_rooms_v1 SET updated_at=now()-interval '23 hours'");
    const back = await stored({ action: 'resume', code, key }, sql);
    assert.ok(back.frame.reset && !back.frame.state.players[0].bot);
    await db.exec("UPDATE public.juragan_rooms_v1 SET updated_at=now()-interval '25 hours'");
    await assert.rejects(stored({ action: 'resume', code, key }, sql), /ditutup/);
  } finally {
    await db.close();
  }
});
