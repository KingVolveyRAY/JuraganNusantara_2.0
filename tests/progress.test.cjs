'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const P = require('../src/progress.js');
const D = require('../src/data.js');
const at = Date.parse('2027-01-31T16:59:59.999Z');
const make = () => P.clean({ coins: 12500, gems: 250 });

test('Kalender WIB berganti pada tengah malam, Senin dan awal bulan', () => {
  const testDay = Date.parse('2027-01-26T16:59:59.999Z');
  for (const key of P.periods) {
    assert.equal(+P.period(key, at).end, at + 1);
    assert.equal(P.period(key, at + 1).id, '2027-02-01');
    assert.equal(P.period(key, testDay).id === P.period(key, testDay + 1).id, key !== 'day');
  }
  const p = make();
  P.add(p, { visits: 1 }, at);
  for (const key of P.periods) assert.equal(P.status(p, key, at + 1).goals[0].count, 0);
});

test('27 target bertingkat, peti 3/6/9, hadiah dan klaim tunggal', () => {
  const p = make();
  const stats = P.periods.map((k) => P.status(p, k, at));
  for (let i = 0; i < 3; i++) {
    assert.equal(stats[i].goals.length, 9);
    assert.deepEqual(
      stats[i].boxes.map((x) => x.target),
      i === 2 ? [] : [3, 6, 9],
    );
    if (i > 0)
      stats[i].goals.forEach((goal, j) => {
        const before = stats[i - 1].goals[j];
        assert.ok(goal.target > before.target);
        assert.ok(goal.reward.every((n, t) => n > before.reward[t]));
      });
  }
  assert.equal(P.claim(p, 'day', 'boxes', 0, at), undefined);
  const fields = ['visits', 'played', 'rolls', 'builds', 'skills', 'draws', 'laps', 'dragons', 'wins'];
  const payments = new Set();
  fields.forEach((field, n) => {
    P.add(p, { [field]: 999 }, at);
    for (const key of P.periods) {
      const current = P.status(p, key, at);
      assert.equal(current.completed, n + 1);
      assert.ok(P.claim(p, key, 'goals', n, at));
      assert.equal(P.claim(p, key, 'goals', n, at), undefined);
      current.boxes.forEach((box, i) => {
        assert.equal(box.done, n + 1 >= box.target);
        if (!box.done || box.claimed) return;
        const [c, g] = [p.coins, p.gems];
        const reward = P.claim(p, key, 'boxes', i, at);
        payments.add(reward.join(','));
        assert.deepEqual(reward, [p.coins - c, p.gems - g]);
        assert.equal(P.claim(p, key, 'boxes', i, at), undefined);
      });
    }
  });
  assert.equal(payments.size, 6);
  assert.ok(P.periods.every((k) => !P.status(P.clean(p), k, at).ready));
});

test('Pembelian langsung Senja Bali sekali bayar. UR dan EX terkunci', () => {
  for (const currency of ['coins', 'gems']) {
    const p = make(),
      initial = p[currency];
    assert.equal(P.buyMap(p, 'senja', currency), true);
    assert.equal(P.buyMap(p, 'senja', currency), false);
    assert.equal(P.buyMap(p, 'malam', currency), false);
    assert.equal(P.buyMap(p, 'istana', currency), false);
    assert.equal(p[currency], initial - (currency === 'coins' ? 3800 : 65));
    assert.equal(P.clean(p).activeTheme, 'senja');
    const empty = make();
    empty[currency] = 0;
    assert.equal(P.buyMap(empty, 'senja', currency), false);
  }
});

test('Peluang UR dan EX, jaminan per paket dan semua katalog UR', () => {
  for (const catalog of [D.characters, D.pendants, D.maps, D.dice])
    assert.ok(catalog.some((x) => x.rar === 'UR'));
  for (const table of [D.rates, D.specialRates]) {
    let prev = 0;
    for (const n of [1, 5, 10]) {
      assert.equal(
        table[n].reduce((a, b) => a + b),
        100,
      );
      assert.ok(table[n].at(-1) > prev);
      prev = table[n].at(-1);
    }
  }
  for (const type of Object.keys(D.pools)) {
    for (const n of [5, 10]) {
      const p = make();
      p.gems = 1500;
      const draws = D.draw(p, type, 'gems', n, () => 0, at);
      assert.equal(draws.length, n);
      assert.equal(draws.at(-1).rar, type === 'saga' ? 'SSR' : n === 5 ? 'SR' : 'SSR');
      assert.equal(p.gems, 1500 - D.price(type, 'gems', n));
    }
  }
});

test('Gacha musiman menjamin EX ke-30, pergantian hadiah dan konversi peta duplikat', () => {
  const boundary = +D.season(at).ends;
  for (const moment of [boundary - 1, boundary]) {
    const season = D.season(moment);
    for (const [i, item] of [season.hero, season.charm, season.map.id, season.dice].entries()) {
      const p = make();
      p.pity = { key: season.key, count: 29 };
      const draw = () => {
        const rolls = [0, (i + 0.5) / 4, 0];
        return D.draw(p, 'season', 'gems', 1, () => rolls.shift(), moment)[0];
      };
      assert.equal(draw().id, item);
      assert.equal(p.pity.count, 0);
      if (i === 2) {
        p.pity.count = 29;
        assert.equal(draw().refund, 2500);
        assert.equal(p.ownedMaps[item], 1);
      }
    }
  }
  assert.notEqual(D.season(at).idx, D.season(boundary).idx);
  const p = make();
  p.pity = { key: D.season(at).key, count: 29 };
  assert.equal(D.draw(p, 'season', 'gems', 1, () => 0, boundary)[0].rar, 'EX');
  assert.deepEqual(p.pity, { key: D.season(boundary).key, count: 0 });
});

test('Katalog dan aturan pembelian menolak seluruh UR dan EX tanpa mengubah saldo', () => {
  const profile = make(),
    before = structuredClone(profile);
  for (const [type, items] of Object.entries({
    chars: D.characters,
    pendants: D.pendants,
    dice: D.dice,
    maps: D.maps,
  })) {
    for (const item of items.filter((x) => ['UR', 'EX'].includes(x.rar))) {
      assert.equal(item.buyCoins, undefined);
      assert.equal(item.buyGems, undefined);
      for (const cur of ['coins', 'gems']) assert.equal(P.buy(profile, type, item.id, cur), false);
    }
  }
  assert.deepEqual(profile, before);
  assert.equal(P.buy(profile, 'dice', 'zamrud', 'coins'), true);
  assert.equal(P.buy(profile, 'dice', 'zamrud', 'coins'), false);
  assert.equal(profile.coins, 10700);
  assert.ok(profile.ownedDice.includes('zamrud'));
});
test('Biaya berbeda untuk enam kategori, dana kurang tidak membayar atau mengubah jaminan', () => {
  const prices = {
    pendants: [1500, 30],
    chars: [2400, 48],
    dice: [3200, 64],
    maps: [4000, 80],
    season: [4800, 96],
    saga: [6000, 120],
  };
  for (const [type, amounts] of Object.entries(prices)) {
    for (const [i, cur] of ['coins', 'gems'].entries())
      for (const n of [1, 5, 10]) {
        const profile = make(),
          amount = n * amounts[i];
        profile[cur] = amount - 1;
        const before = structuredClone(profile);
        assert.equal(D.price(type, cur, n), amount);
        assert.deepEqual(D.draw(profile, type, cur, n), []);
        assert.deepEqual(profile, before);
        profile[cur] = amount;
        const results = D.draw(profile, type, cur, n, () => 0);
        assert.equal(results.length, n);
        assert.equal(profile[cur], i === 0 ? results.reduce((a, r) => a + r.refund, 0) : 0);
      }
  }
});
test('Jaminan UR per kategori sampai 40 tarikan bertahan lintas musim dan sinkronisasi', () => {
  for (const type of ['chars', 'pendants', 'dice', 'maps']) {
    let profile = P.clean({ coins: 500000, gems: 10000 });
    for (let i = 0; i < 39; i++) assert.notEqual(D.draw(profile, type, 'coins', 1, () => 0, at)[0].rar, 'UR');
    D.draw(profile, 'season', 'coins', 1, () => 0, at);
    profile = P.clean(profile);
    assert.equal(profile.urPity[type], 39);
    assert.ok(Object.entries(profile.urPity).every(([k, v]) => k === type || v === 0));
    const [item] = D.draw(profile, type, 'gems', 5, () => 0, at + 1);
    assert.equal(item.kind, type);
    assert.equal(item.rar, 'UR');
    assert.equal(profile.urPity[type], 4);
    assert.equal(profile.pity.count, 1);
    assert.equal(D.draw(profile, type, 'coins', 1, () => 0.999, at + 1)[0].rar, 'UR');
    assert.equal(profile.urPity[type], 0);
  }
});
test('Gacha Dadu mengutamakan UR unik, peta tersimpan, dan pemilik lama tetap bisa memakai UR', () => {
  const profile = P.clean({
    coins: 100000,
    gems: 1500,
    ownedDice: ['singa'],
    ownedMaps: { malam: 1 },
    ownedChars: { rangda: 2 },
    selectedChar: 'rangda',
    selectedDice: 'singa',
    activeTheme: 'malam',
  });
  for (const item of ['macan', 'komodo', 'rangkong', 'badak', 'pesut', 'orangutan', 'belawa', 'macan']) {
    const r = [0.999, 0];
    const roll = D.draw(profile, 'dice', 'coins', 1, () => r.shift())[0];
    assert.equal(roll.id, item);
    assert.equal(roll.refund, !roll.isNew ? 1800 : 0);
  }
  assert.equal(profile.ownedDice.length, 10);
  for (const id of ['borneo', 'padar', 'toba'])
    assert.equal(D.draw(profile, 'maps', 'gems', 1, () => 0.999)[0].id, id);
  assert.equal(D.draw(profile, 'maps', 'gems', 1, () => 0.999)[0].refund, 2500);
  const saved = P.clean(profile);
  assert.deepEqual(
    [saved.selectedChar, saved.ownedChars.rangda, saved.selectedDice, saved.activeTheme],
    ['rangda', 2, 'singa', 'malam'],
  );
  const fresh = make();
  const item = D.draw(fresh, 'maps', 'coins', 1, () => 0.999)[0];
  assert.equal(item.id, 'borneo');
  assert.ok(P.clean(fresh).ownedMaps.borneo);
});

test('Festival 15 hari WIB mencakup semua EX musiman dan tokoh UR tanpa putus', () => {
  const ex = new Set(),
    ur = new Set();
  let now = +D.season(at).ends;
  for (let i = 0; i < 11; i++) {
    const e = D.season(now);
    assert.equal(+e.ends - now, 15 * 86400000);
    assert.equal(e.ends.getUTCHours(), 17);
    assert.equal(e.key, D.season(+e.ends - 1).key);
    assert.notEqual(e.hero, D.season(e.ends).hero);
    assert.notEqual(e.ur, D.season(e.ends).ur);
    const r = [0.965, 0, 0];
    assert.equal(D.draw(make(), 'season', 'gems', 1, () => r.shift(), now)[0].id, e.ur);
    for (const id of e.ids) {
      ex.add(id);
      assert.equal(+D.nextEvent(id, now), now);
    }
    ur.add(e.ur);
    now = +e.ends;
  }
  for (const [list, total, nUR, nEX] of [
    [D.characters, 51, 11, 5],
    [D.dice, 17, 8, 4],
    [D.maps, 10, 4, 4],
    [D.pendants, 21, 6, 7],
  ]) {
    assert.equal(list.length, total);
    assert.equal(list.filter((x) => x.rar === 'UR').length, nUR);
    assert.equal(list.filter((x) => x.rar === 'EX').length, nEX);
    for (const o of list.filter((x) => x.rar === 'EX')) {
      if (o.redeem) {
        assert.equal(ex.has(o.id), false);
        continue;
      }
      assert(ex.has(o.id));
      assert(+D.nextEvent(o.id, at) <= at + 7 * 15 * 86400000);
    }
  }
  assert.equal(ur.size, 11);
});
test('Pass 100 level, gacha bonus per 20 level, anti klaim ganda, sinkronisasi dan pergantian bulan', () => {
  let p = make();
  assert.equal(P.claimPass(p, at), undefined);
  P.earnMatch(p, false, at);
  assert.equal(p.xp, 100);
  assert.equal(p.pass.xp, 150);
  P.earnMatch(p, true, at);
  assert.equal(p.xp, 350);
  assert.equal(P.passStatus(p, at).level, 4);
  const r = P.claimPass(p, at);
  assert(r.coins > 0 && r.gems > 0);
  assert.equal(r.draws.length, 0);
  assert.equal(P.claimPass(P.clean(p), at), undefined);
  for (let i = 0; i < 40; i++) P.earnMatch(p, true, at);
  assert.equal(p.pass.xp, 10000);
  p = P.clean(p);
  const loot = P.claimPass(p, at, () => 0);
  assert.deepEqual(
    loot.draws.map((x) => x.kind),
    ['chars', 'pendants', 'dice', 'maps', 'chars'],
  );
  assert.deepEqual(
    loot.draws.map((x) => x.rar),
    ['UR', 'UR', 'UR', 'UR', 'EX'],
  );
  assert.equal(P.claimPass(P.clean(p), at), undefined);
  assert.equal(P.passStatus(p, at + 1).level, 0);
  const xp = p.xp;
  P.earnMatch(p, false, at + 1);
  assert.equal(p.xp, xp + 100);
  assert.equal(p.pass.xp, 150);
  assert.equal(p.pass.claimed, 0);
  assert(p.ownedChars[loot.draws[4].id]);
  assert.equal(p.pity.count, 0);
});
