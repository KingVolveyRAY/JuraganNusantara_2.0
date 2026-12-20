const { test } = require('node:test');
const assert = require('node:assert/strict');
const D = require('../src/data.js');
const { Game, pair, skill, ranges } = require('../src/engine.js');
const { handle } = require('../lib/room.cjs');
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const players = [
  { name: 'Bayu', hero: 'gatotkaca', dice: 'jati' },
  { name: 'Citra', hero: 'kancil', dice: 'mendung' },
];
const make = () => {
  const g = new Game(players, 'pagi', random(42));
  g.deck = [1, 2];
  g.act('card', 0);
  g.act('card', 1);
  return g;
};
test('Kartu tersembunyi menentukan nomor unik dan tidak bisa diambil ulang', () => {
  const g = new Game(players);
  g.deck = [2, 1];
  g.act('card', 0);
  assert.equal(g.act('card', 0), null);
  g.act('card', 1);
  assert.deepEqual(g.order, [1, 0]);
  assert.equal(g.p.id, 1);
});
test('Gacha menaikkan peluang, memenuhi jaminan, dan menolak pembelian tanpa dana', () => {
  const p = { coins: 0, gems: 0, ownedChars: {}, pendants: {} };
  assert.equal(D.draw(p, 'chars', 'gems', 10).length, 0);
  assert.deepEqual(
    [1, 5, 10].map((n) => D.rates[n][2]),
    [6, 10, 15],
  );
  for (const type of ['pendants', 'chars'])
    for (const n of [1, 5, 10]) {
      p.coins = 1000000;
      const pulls = D.draw(p, type, 'coins', n, () => 0);
      assert.equal(pulls.length, n);
      assert.equal(pulls.at(-1).rar, n === 10 ? 'SSR' : n === 5 ? 'SR' : 'R');
      assert.equal(p.coins, 1000000 - D.price(type, 'coins', n) + pulls.reduce((s, x) => s + x.refund, 0));
      assert.ok(pulls.every((x) => x.level <= 3));
    }
});
test('Ganjil, genap, dan semua rentang bidikan memiliki hasil legal', () => {
  const rng = random(142);
  for (const r of ranges)
    for (const parity of [0, 1])
      for (let i = 0; i < 200; i++) {
        const [a, b] = pair(r, parity, rng);
        assert.equal((a + b) % 2, parity);
        assert.ok(a + b >= r[0] && a + b <= r[1]);
      }
});
test('Kompas dan naga memberi efek yang benar dan hanya satu kali', () => {
  const g = make();
  g.p.turns = 3;
  assert.ok(g.act('dragon'));
  assert.equal(g.act('dragon'), null);
  assert.equal(g.p.cash, D.cash + 75000);
  assert.equal(skill(g.p.hero).id, 'arah');
  assert.ok(g.act('power').some((e) => e.type === 'power'));
  assert.equal(g.act('power'), null);
  assert.equal(g.act('target', 13), null);
  g.act('target', 4);
  assert.equal(g.act('roll', { zone: 3, oe: null }).find((e) => e.type === 'dice').steps, 4);
  assert.equal(g.p.pos, 4);
  assert.equal(g.phase, 'build');
  assert.equal(g.act('build', 3), null);
  g.act('build', 1);
  assert.equal(g.tiles[4].owner, 0);
  assert.equal(g.tiles[4].level, 1);
});
test('Penyimpanan dapat dilanjutkan tanpa mengulang lemparan', () => {
  const g = make();
  g.act('power');
  g.act('target', 5);
  g.act('roll', { zone: -1, oe: null });
  const copy = Game.restore(JSON.parse(JSON.stringify(g.state())));
  assert.equal(copy.phase, 'build');
  assert.equal(copy.tile.id, 5);
  assert.ok(copy.act('build', 0));
  assert.equal(copy.tiles[5].owner, 0);
});
test('Monopoli tidak mengakhiri laga, bangkrut dalam duel mengakhiri laga', () => {
  for (const ids of [
    [5, 16, 23],
    [1, 2, 4, 6, 8, 9, 11],
    [1, 2, 4, 5, 6],
  ]) {
    const g = make();
    ids.forEach((i) => (g.tiles[i].owner = 1));
    assert.equal(g.victory(), false);
  }
  const g = make();
  g.p.cash = 0;
  g.charge(10000, 1);
  assert.equal(g.phase, 'end');
  assert.equal(g.result.ranking[0], 1);
});
test('Penjualan aset tidak dapat menjual milik orang lain atau petak dua kali', () => {
  const g = make();
  g.p.cash = 0;
  g.tiles[1].owner = 0;
  g.tiles[2].owner = 1;
  g.tiles[4].owner = 0;
  g.charge(80000, null);
  assert.equal(g.phase, 'sell');
  assert.equal(g.act('sell', [1, 1, 2]), null);
  g.act('sell', [4]);
  assert.equal(g.tiles[2].owner, 1);
  assert.equal(g.tiles[4].owner, null);
  assert.ok(g.players[0].cash >= 0);
});
test('Server menyembunyikan nomor kartu dan menolak langkah di luar giliran', () => {
  const r = handle({ action: 'create', player: players[0] });
  const q = handle({ action: 'join', code: r.code, player: players[1] });
  const ready = handle({ ...r, action: 'start' });
  assert.deepEqual(ready.frame.state.deck, [1, 1]);
  assert.throws(() => handle({ ...q, action: 'move', cmd: 'card', val: 0, seq: 0 }));
  const first = handle({ ...r, action: 'move', cmd: 'card', val: 0, seq: 0 });
  assert.equal(first.frame.state.seq, 1);
  assert.throws(() => handle({ ...r, action: 'move', cmd: 'card', val: 0, seq: 0 }));
  handle({ ...r, action: 'leave' });
  handle({ ...q, action: 'leave' });
});
test('300 laga lengkap, 51 karakter, 10 peta dan 2–6 pemain', () => {
  const rng = random(756);
  for (let n = 0; n < 300; n++) {
    const seats = D.shuffle(D.characters, rng)
      .slice(0, 2 + (n % 5))
      .map((h) => ({
        hero: h.id,
        name: h.name,
        bot: true,
        dice: D.randomItem(D.dice, rng).id,
        star: 1 + (n % 3),
        items: Object.fromEntries(
          D.shuffle(D.pendants, rng)
            .slice(0, 3)
            .map((x) => [x.id, 1 + (n % 3)]),
        ),
      }));
    const g = new Game(seats, D.maps[n % D.maps.length].id, rng);
    while (g.phase !== 'end') {
      const a = g.auto();
      assert.ok(g.act(...a));
      assert.ok(g.seq < 1000);
      assert.ok(g.players.every((p) => Number.isFinite(p.cash) && p.cash >= 0 && p.pos >= 0 && p.pos < 28));
      assert.ok(g.tiles.every((t) => t.owner === null || !g.players[t.owner].out));
    }
    assert.equal(new Set(g.result.ranking).size, seats.length);
    assert.equal(g.outs.length, seats.length - 1);
    assert.deepEqual(g.result.ranking.slice(1), [...g.outs].reverse());
    assert.equal(g.players[g.result.ranking[0]].out, false);
  }
});

test('Ruang JSON bisa dipulihkan, token tetap privat dan bot mengambil alih saat putus', () => {
  const { create, transition, serialize } = require('../lib/room.cjs');
  const now = Date.now();
  let r = create({ map: 'malam' }, 'ABCDEF', now);
  function run(data, elapsed = 0) {
    r = JSON.parse(JSON.stringify(serialize(r)));
    return transition(r, data, now + elapsed).reply;
  }
  const a = run({ action: 'create', player: players[0] });
  const b = run({ action: 'join', player: players[1] });
  assert.ok(!JSON.stringify(r).includes(a.key));
  const start = run({ ...a, action: 'start' });
  assert.ok(!JSON.stringify(start).includes('hash'));
  assert.deepEqual(start.frame.state.deck, [1, 1]);
  const poll = run({ ...b, action: 'poll', seq: 0 }, 46000);
  assert.equal(poll.frame, undefined);
  const takeover = run({ ...b, action: 'poll', seq: 0 }, 66000);
  assert.equal(takeover.frame.state.seq, 1);
  assert.equal(takeover.frame.state.players[0].bot, true);
  assert.equal(takeover.frame.state.active, 1);
  assert.throws(() => run({ ...a, action: 'poll' }, 66500), /berakhir/);
});

test('Token lama tak dapat mengambil alih kursi setelah pemilik keluar', () => {
  const a = handle({ action: 'create', player: players[0] });
  const b = handle({ action: 'join', code: a.code, player: players[1] });
  handle({ ...a, action: 'leave' });
  assert.equal(handle({ ...b, action: 'poll' }).seat, 0);
  assert.throws(() => handle({ ...a, action: 'poll' }), /berakhir/);
  handle({ ...b, action: 'leave' });
});

test('Dadu UR dan EX memberi bonus sesuai hasil yang dikirim ke animasi', () => {
  for (const [skin, sum, bonus] of [
    ['macan', 2, 90000],
    ['komodo', 8, 65000],
    ['singa', 5, 50000],
    ['rangkong', 9, 65000],
    ['badak', 6, 60000],
    ['pesut', 4, 90000],
    ['orangutan', 12, 165000],
    ['belawa', 5, 60000],
    ['rajawali', 10, 92000],
    ['nagaapi', 2, 240000],
    ['merak', 7, 95000],
  ]) {
    const g = make();
    g.p.dice = skin;
    g.p.target = sum;
    const events = g.act('roll', { zone: -1, oe: null });
    const face = events.find((e) => e.type === 'dice');
    assert.equal(face.skin, skin);
    assert.equal(face.d1 + face.d2, sum);
    assert.ok(events.some((e) => e.type === 'power' && e.title === D.die[skin].name));
    assert.ok(events.some((e) => e.type === 'money' && e.n === bonus));
  }
});

test('Keong Mas, Cangkang Surya dan Istana Keong Mas memberi tiga bonus pembangunan', () => {
  const g = make();
  g.map = 'istana';
  g.p.hero = 'keong';
  g.p.items.cangkang = 2;
  g.p.pos = g.tiles.find((t) => t.type === 'city').id;
  g.phase = 'build';
  const events = g.act('build', 0);
  assert.deepEqual(
    events.filter((e) => e.type === 'money' && e.n > 0).map((e) => e.n),
    [80000, 35000, 60000],
  );
});
test('Kayangan Basuki hadir setiap giliran, Mustika dan Naga Basuki memberi bonus langkah', () => {
  const g = make();
  g.map = 'kayangan';
  g.p.hero = 'basuki';
  g.p.items.sisik = 3;
  assert.ok(g.dragon);
  assert.ok(g.act('dragon').some((e) => e.n === 60000));
  assert.equal(g.act('dragon'), null);
  g.p.target = 4;
  const events = g.act('roll', { zone: -1, oe: null });
  assert.ok(events.some((e) => e.n === 48000));
  assert.ok(events.some((e) => e.n === 72000));
});
test('Tidak ada batas giliran, simpanan lama dilanjutkan dan bangkrut pertama menyisakan 3 pemain', () => {
  const base = make();
  const g = Game.restore({ ...base.state(), round: 25, limit: 25, log: [] });
  for (let i = 0; i < 150; i++) g.finish();
  assert.equal(g.phase, 'roll');
  assert(!('limit' in g.state()));
  assert(!('log' in g.state()));
  assert.equal(g.tiles[17].type, 'market');
  const four = new Game([...players, ...players]);
  four.order = [0, 1, 2, 3];
  four.phase = 'roll';
  four.players[3].cash = 30000000;
  four.p.cash = 0;
  four.charge(10000, 2);
  assert.equal(four.phase, 'roll');
  assert.equal(four.active, 1);
  assert.deepEqual(four.outs, [0]);
  four.p.cash = 0;
  four.tax(250000);
  assert.equal(four.active, 2);
  assert.equal(four.phase, 'roll');
  four.p.cash = 0;
  four.charge(250000, 3);
  assert.equal(four.phase, 'end');
  assert.deepEqual(four.result.ranking, [3, 2, 1, 0]);
});
test('Kelompok kota, tiga wisata dan satu sisi meningkatkan sewa', () => {
  const g = make();
  const own = (id) => (g.tiles[id].owner = 0);
  own(1);
  const base = g.rent(g.tiles[1], null);
  own(2);
  assert(g.rent(g.tiles[1], null) > base * 1.97);
  own(5);
  own(16);
  const beach = g.rent(g.tiles[5], null);
  own(23);
  assert.equal(g.rent(g.tiles[5], null), beach * 1.5);
  own(4);
  const before = g.rent(g.tiles[1], null);
  own(6);
  assert(g.rent(g.tiles[1], null) > before * 1.23);
  assert.equal(g.victory(), false);
});
test('Pasar Rempah menerima satu pilihan yang sah dan membayar kapal tepat sekali', () => {
  for (const choice of [0, 1, 2]) {
    const g = make();
    g.p.pos = 17;
    g.landed();
    assert.equal(g.phase, 'market');
    assert.equal(g.act('market', -1), null);
    assert.ok(g.act('market', choice));
    assert.equal(g.act('market', choice), null);
    g.finish();
    assert.equal(g.p.cash, D.cash + (choice === 0 ? 120000 : 0));
    assert.equal(g.p.shield, choice === 2);
    for (let i = 0; i < 2; i++) g.move(0, true, true);
    assert.equal(g.p.cash, D.cash + 700000 + [120000, 300000, 0][choice]);
  }
});
test('Seluruh 21 Takdir bisa dimainkan, termasuk gerak berantai dan interaksi Pasar', () => {
  assert.equal(new Set(D.cards.map((c) => c.id)).size, 21);
  for (const { id } of D.cards) {
    const g = make();
    g.p.pos = 10;
    g.phase = 'fate';
    g.fate = id;
    const events = g.act('fate');
    assert.ok(
      events.some((e) => e.type === 'notice'),
      id,
    );
    assert.notEqual(g.phase, 'fate', id);
    assert.ok(g.auto(), id);
    assert.ok(g.players.every((p) => Number.isFinite(p.cash)));
    if (id === 'pasar') assert.equal(g.phase, 'market');
    if (id === 'sail') assert.equal(g.p.pos, 13);
    if (id === 'storm') assert.equal(g.p.pos, 8);
  }
});
test('Semua jagoan punya jurus, peta dan jimat baru memengaruhi transaksi', () => {
  for (const h of D.characters) assert.ok(skill(h.id).desc);
  const g = make();
  g.p.hero = 'sri';
  g.map = 'sawah';
  g.p.items = { padi: 1, gunungan: 1 };
  g.tiles[4].owner = 0;
  g.move(0, true, true);
  assert.equal(g.p.cash, D.cash + 300000 + 45000 + 30000 + 28000 + 80000);
  g.map = 'padar';
  g.tiles[5].owner = 1;
  assert.equal(g.rent(g.tiles[5]), 225000);
  g.players[1].items.mahkota = 1;
  assert.equal(g.rent(g.tiles[5]), 266000);
  g.map = 'toba';
  g.p.items = { hudoq: 2 };
  const start = g.p.cash;
  g.tax(100000);
  assert.equal(g.players[0].cash, start - 24000);
});
