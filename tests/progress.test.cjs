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

test('Pembelian peta permanen sekali bayar, EX dikunci untuk musim', () => {
  for (const currency of ['coins', 'gems']) {
    const p = make(),
      initial = p[currency];
    assert.equal(P.buyMap(p, 'malam', currency), true);
    assert.equal(P.buyMap(p, 'malam', currency), false);
    assert.equal(P.buyMap(p, 'istana', currency), false);
    assert.equal(p[currency], initial - (currency === 'coins' ? 7400 : 120));
    assert.equal(P.clean(p).activeTheme, 'malam');
    p[currency] = 0;
    assert.equal(P.buyMap(p, 'senja', currency), false);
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
  for (const type of ['chars', 'pendants', 'season']) {
    for (const n of [5, 10]) {
      const p = make();
      const draws = D.draw(p, type, 'gems', n, () => 0, at);
      assert.equal(draws.length, n);
      assert.equal(draws.at(-1).rar, n === 5 ? 'SR' : 'SSR');
      assert.equal(p.gems, 250 - D.price(type, 'gems', n));
    }
  }
});

test('Gacha musiman menjamin EX ke-30, pergantian hadiah dan konversi peta duplikat', () => {
  for (const moment of [at, at + 1]) {
    const season = D.season(moment);
    for (const [i, item] of [season.hero, season.charm, season.map.id].entries()) {
      const p = make();
      p.pity = { key: season.key, count: 29 };
      const draw = () => {
        const rolls = [0, (i + 0.5) / 3, 0];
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
  assert.notEqual(D.season(at).idx, D.season(at + 1).idx);
  const p = make();
  p.pity = { key: D.season(at).key, count: 29 };
  assert.equal(D.draw(p, 'season', 'gems', 1, () => 0, at + 1)[0].rar, 'R');
  assert.deepEqual(p.pity, { key: D.season(at + 1).key, count: 1 });
});
