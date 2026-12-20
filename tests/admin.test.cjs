'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');
const { league } = require('../lib/league.cjs');
const Data = require('../src/data.js');
const Progress = require('../src/progress.js');

test('Panel Admin terbatas pada satu identitas server, tanpa akses ke akun lain atau skor liga', async () => {
  const saved = process.env.JURAGAN_TEST_ADMIN_ID;
  delete process.env.JURAGAN_TEST_ADMIN_ID;
  const db = new PGlite();
  const sql = async (q, params) => (await db.query(q, params)).rows;
  const req = (action, key, params = {}) => league({ action, key, ...params }, sql);
  try {
    await db.exec('CREATE ROLE juragan_app;' + fs.readFileSync('db/002-league.sql', 'utf8'));
    const original = {
      playerName: 'Juragan',
      coins: 900,
      gems: 3,
      canTest: true,
      ownedChars: { kancil: 2 },
      selectedChar: 'kancil',
      pass: { id: Progress.period('month').id, xp: 2850, claimed: 20 },
    };
    const user = await req('register', null, { profile: original });
    const { key } = user;
    const act = (op, revision, extra = {}) => req('admin', key, { op, revision, ...extra });
    assert.equal(user.canTest, false);
    assert(!Object.hasOwn(user.profile, 'canTest'));
    await assert.rejects(act('unlock', 1), /tidak tersedia/);
    const [{ id }] = await sql('SELECT id FROM public.juragan_players_v1');
    process.env.JURAGAN_TEST_ADMIN_ID = id;
    const other = await req('register', null, { profile: { ...original, id, admin: true }, canTest: true });
    assert.equal(other.canTest, false);
    assert.equal((await req('load', key)).canTest, true);
    const normal = await req('save', other.key, {
      revision: 1,
      profile: { ...other.profile, id, canTest: true, admin: true },
    });
    assert(!normal.canTest && !normal.profile.admin && !normal.profile.canTest);
    await assert.rejects(
      req('admin', other.key, { op: 'unlock', revision: 2, canTest: true, id }),
      /tidak tersedia/,
    );
    await assert.rejects(req('admin', undefined, { op: 'unlock', revision: 1 }), /tidak valid/);
    await assert.rejects(act('unlock', 1, { target: 'another' }), /tidak valid/);
    await assert.rejects(act('coins', 1, { amount: 1, profile: original }), /tidak valid/);
    for (const op of ['rating', 'wins', 'admin', 'role', '__proto__'])
      await assert.rejects(act(op, 1), /tidak dikenal/);
    for (const amount of [0, -1, 0.1, '11', null, NaN, 1e9, Infinity])
      await assert.rejects(act('coins', 1, { amount }), /bulat/);
    assert.equal((await req('load', key)).revision, 1);
    const responses = await Promise.all([act('coins', 1, { amount: 100 }), act('coins', 1, { amount: 100 })]);
    assert.equal(responses.filter((x) => x.conflict).length, 1);
    assert.equal((await req('load', key)).profile.coins, 1000);
    assert.deepEqual(await act('unlock', 1), { conflict: true });
    const unlocked = await act('unlock', 2);
    const p = unlocked.profile;
    assert.equal(p.selectedChar, 'kancil');
    assert.equal(p.ownedChars.kancil, 2);
    assert.equal(p.ownedChars.sri, 1);
    assert(Data.characters.every((x) => p.ownedChars[x.id]));
    assert(Data.pendants.every((x) => p.pendants[x.id]));
    assert(Data.dice.every((x) => p.ownedDice.includes(x.id)));
    assert(Data.maps.every((x) => p.ownedMaps[x.id]));
    const max = (await act('max', 3)).profile;
    assert(Data.characters.every((x) => max.ownedChars[x.id] === 3));
    assert(Data.pendants.every((x) => max.pendants[x.id] === 3));
    assert.equal((await act('gems', 4, { amount: 500 })).profile.gems, 503);
    assert.equal((await act('xp', 5, { amount: 250 })).profile.xp, 250);
    const result = await act('pass', 6);
    assert.deepEqual(result.profile.pass, { ...original.pass, xp: 10000 });
    assert.deepEqual([result.games, result.rating, result.wins], [0, 1000, 0]);
    assert.equal(result.revision, 7);
    assert.deepEqual(await req('load', other.key), normal);
    assert(!Object.hasOwn(result, 'id'));
    delete process.env.JURAGAN_TEST_ADMIN_ID;
    assert.equal((await req('load', key)).canTest, false);
    await assert.rejects(act('max', 7), /tidak tersedia/);
  } finally {
    if (saved !== undefined) process.env.JURAGAN_TEST_ADMIN_ID = saved;
    else delete process.env.JURAGAN_TEST_ADMIN_ID;
    await db.close();
  }
});
