const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PGlite } = require('@electric-sql/pglite');
const fs = require('node:fs');
const { league } = require('../lib/league.cjs');
const { Game } = require('../src/engine.js');
test('Profil tersinkron, revisi terlindungi, ranked sah dan poin hanya dicatat sekali', async () => {
  const db = new PGlite();
  const sql = async (query, params) => (await db.query(query, params)).rows;
  const request = (action, key, rest = {}) => league({ action, key, ...rest }, sql);
  try {
    await db.exec('CREATE ROLE juragan_app;' + fs.readFileSync('db/002-league.sql', 'utf8'));
    const users = await Promise.all(
      ['Bayu', 'Juwita', 'Tamu'].map((playerName) =>
        request('register', null, { profile: { playerName, coins: 1500 } }),
      ),
    );
    const [a, b, c] = users.map((u) => u.key);
    const profile = {
      ...users[0].profile,
      coins: 1620,
      rating: 99999,
      ownedMaps: { istana: 1 },
      pass: { id: '2027-01-01', xp: 2360, claimed: 20 },
    };
    const update = await request('save', a, { revision: 1, profile });
    assert.equal(update.rating, 1000);
    assert.deepEqual((await request('load', a)).profile.pass, profile.pass);
    assert.equal((await request('load', a)).profile.coins, 1620);
    assert.equal((await request('load', a)).profile.ownedMaps.istana, 1);
    assert.equal((await request('save', a, { revision: 1, profile })).conflict, true);
    assert.equal((await request('queue', a, { hero: 'komo' })).active, null);
    await request('cancel', a);
    assert.equal((await request('queue', b, { hero: 'nyai' })).active, null);
    const match = (await request('queue', a, { hero: 'gatotkaca' })).active;
    assert.ok(match);
    await assert.rejects(request('watch', c, { match }));
    const ready = await request('watch', a, { match });
    assert.deepEqual(ready.frame.state.deck, [1, 1]);
    const idle = await request('watch', a, { match, seq: 0 });
    assert.ok(!idle.frame && idle.remaining > 0 && idle.remaining <= 75);
    await assert.rejects(request('watch', c, { match, seq: 0 }));
    const seats = ready.seat === 0 ? [a, b] : [b, a];
    await assert.rejects(request('move', seats[1], { match, cmd: 'card', val: 0, seq: 0 }));
    let state = ready.frame.state,
      reply;
    while (state.phase !== 'end') {
      const [cmd, val] = Game.restore(state).auto();
      reply = await request('move', seats[state.active], { match, cmd, val, seq: state.seq });
      state = reply.frame.state;
      assert.ok(state.seq < 1000);
    }
    const end = await request('concede', a, { match });
    assert.deepEqual(end.frame.state.result, state.result);
    const standings = await request('board', a);
    assert.equal(standings.rows.length, 2);
    assert.equal(standings.rows[0].rating, 1016);
    assert.equal(standings.rows[1].rating, 984);
    assert.ok(standings.rows.every((r) => r.games === 1 && !r.id && !r.profile));
    assert.equal((await request('load', a)).active, null);
    await request('queue', a, { hero: 'komo' });
    const next = (await request('queue', b, { hero: 'kancil' })).active;
    await sql("UPDATE public.juragan_ranked_v1 SET deadline=now()-interval '1 minute' WHERE id=$1", [next]);
    const timeout = await request('watch', a, { match: next });
    assert.equal(timeout.frame.state.result.reason, 'Waktu giliran habis');
    assert.equal((await request('load', b)).games, 2);
  } finally {
    await db.close();
  }
});
