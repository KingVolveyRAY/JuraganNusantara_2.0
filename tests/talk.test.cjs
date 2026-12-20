'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');
const { create, transition, hashKey } = require('../lib/room.cjs');
const { stored } = require('../lib/db.cjs');
const { league } = require('../lib/league.cjs');
const { peer } = require('../lib/talk.cjs');
const player = { name: 'Sari', hero: 'kancil', dice: 'jati' };
const setup = () => {
  const table = create({}, 'C0FFEE', 0);
  const send = (key, params, now = 0) =>
    transition(table, { action: 'talk', key, since: -1, ...params }, now).reply;
  const a = send(null, { action: 'create', player });
  const b = send(null, { action: 'join', player: { ...player, name: 'Bayu' } });
  return { table, a, b, send };
};
test('Chat ruang memeriksa sesi, membatasi spam, menyaring kode masuk dan memisahkan pemain yang baru datang', () => {
  const { table, a, b, send } = setup();
  const say = { op: 'say', text: ' Halo \n teman!  ', name: 'Palsu', seat: 1, from: b.talk.me };
  assert.throws(() => send('salah', say), /Sesi/);
  const first = send(a.key, say);
  const line = first.talk.lines[0];
  assert.deepEqual([line.from, line.text, line.name], [a.talk.me, 'Halo teman!', 'Sari']);
  assert.throws(() => send(a.key, say, 10), /Tunggu/);
  for (const text of ['  ', '\u200B', 'a'.repeat(181), 'JN-' + 'f'.repeat(40), { text: 'abc' }, '\ud800']) {
    assert.throws(() => send(a.key, { op: 'say', text }, 851));
  }
  const c = send(null, { action: 'join', player }, 900);
  assert.equal(c.talk.lines.length, 0);
  const polled = send(b.key, { action: 'poll' }, 1000);
  assert.equal(polled.talk.lines.length, 1);
  assert(!JSON.stringify(polled).includes(a.key) && !JSON.stringify(polled).includes(hashKey(a.key)));
  assert.equal(send(b.key, { action: 'poll', since: polled.talk.v }, 1000).talk, undefined);
  for (let i = 1; i <= 42; i++) send(a.key, { op: 'say', text: 'Teks ' + i }, 1000 * i);
  assert.equal(table.talk.lines.length, 40);
  send(a.key, { action: 'leave' }, 43000);
  assert.throws(() => send(a.key, say, 44000), /Sesi/);
  const host = send(b.key, { action: 'poll' }, 45000);
  assert.equal(host.seat, 0);
  assert.equal(host.talk.me, b.talk.me);
  assert.equal(host.talk.people.length, 2);
});
test('SDP hanya ke penerima yang ikut suara, hanya audio dan hangus saat pemain keluar atau sesi habis', () => {
  const { table, a, b, send } = setup();
  const c = send(null, { action: 'join', player });
  const [left, right] = [a, b].sort((x, y) => (x.talk.me < y.talk.me ? -1 : 1));
  const call = peer(),
    dest = peer();
  send(left.key, { op: 'join', call });
  const result = send(right.key, { op: 'join', call: dest });
  const offer = {
    op: 'signal',
    call,
    to: right.talk.me,
    dest,
    attempt: peer(),
    type: 'offer',
    sdp: 'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n',
  };
  assert.throws(() => send(left.key, { ...offer, sdp: offer.sdp + 'm=video 42\r\n' }));
  assert.throws(() => send(left.key, { ...offer, dest: peer() }));
  assert.throws(() => send(c.key, offer));
  send(left.key, offer, 500);
  const poll = { action: 'poll', since: result.talk.v, call: dest };
  assert.equal(send(right.key, poll, 650).talk.links[0].sdp, offer.sdp);
  assert.deepEqual(send(c.key, poll, 700).talk.links, []);
  assert.deepEqual(send(right.key, { ...poll, call: null }, 800).talk.links, []);
  const answer = { ...offer, type: 'answer', to: left.talk.me, call: dest, dest: call };
  assert.throws(() => send(right.key, { ...answer, attempt: peer() }, 900));
  send(right.key, answer, 1000);
  assert.equal(send(left.key, { ...poll, call }, 1500).talk.links[0].type, 'answer');
  send(right.key, { op: 'leave', call: dest }, 1700);
  assert.deepEqual(table.talk.links, []);
  assert.throws(() => send(left.key, offer, 1900));
  assert.throws(() => send(left.key, { op: 'mic', mic: true, call }, 43000));
  assert.equal(
    send(c.key, { action: 'poll' }, 44000).talk.people.some((x) => x.call),
    false,
  );
});
test('Postgres menyimpan chat dan langkah bersamaan, termasuk saat jalur cepat polling aktif', async () => {
  const db = new PGlite();
  const sql = async (q, args) => (await db.query(q, args)).rows;
  const req = (data) => stored(data, sql);
  try {
    await db.exec(fs.readFileSync('db/001-rooms.sql', 'utf8'));
    const a = await req({ action: 'create', player, since: -1 });
    const { code } = a;
    const b = await req({ action: 'join', player, code, since: -1 });
    const start = await req({ action: 'start', key: a.key, code, since: a.talk.v });
    const idle = { action: 'poll', key: b.key, seat: b.seat, code, seq: 0, since: start.talk.v };
    assert.equal((await req(idle)).talk, undefined);
    await req({ action: 'talk', code, key: a.key, op: 'say', text: 'Halo' });
    const row = await req(idle);
    assert.equal(row.frame, undefined);
    assert.equal(row.talk.lines[0].text, 'Halo');
    await Promise.all([
      req({ action: 'move', cmd: 'card', val: 0, seq: 0, key: a.key, code }),
      req({ action: 'talk', code, key: b.key, op: 'say', text: 'Balasan' }),
    ]);
    const current = await req(idle);
    assert.equal(current.frame.state.seq, 1);
    assert.equal(current.talk.lines.length, 2);
    assert(!('talk' in current.frame.state));
    assert(!JSON.stringify(current.frame).includes('Balasan'));
    await assert.rejects(req({ ...idle, action: 'talk', op: 'say', text: 'Hai', key: 'salah' }));
  } finally {
    await db.close();
  }
});
test('Ranked mengisolasi chat dan suara per duel, mempertahankan timer dan menghapus chat saat selesai', async () => {
  const db = new PGlite();
  const sql = async (q, args) => (await db.query(q, args)).rows;
  let match;
  const req = (action, key, data = {}) => league({ action, key, match, ...data }, sql);
  try {
    await db.exec('CREATE ROLE juragan_app;' + fs.readFileSync('db/002-league.sql', 'utf8'));
    const [a, b, c] = await Promise.all(
      ['Bima', 'Sari', 'Jati'].map(
        async (playerName) => (await req('register', null, { profile: { playerName, coins: 5 } })).key,
      ),
    );
    await req('queue', a, { hero: 'kancil' });
    match = (await req('queue', b, { hero: 'komo' })).active;
    const start = await req('watch', a, { since: -1, seq: -1 });
    const read = async () =>
      (await sql('SELECT revision,deadline,state FROM public.juragan_ranked_v1 WHERE id=$1', [match]))[0];
    const before = await read();
    const say = { op: 'say', text: 'Semangat!' };
    await assert.rejects(req('talk', c, say));
    const call = peer();
    await req('talk', b, { op: 'join', call });
    await req('talk', b, say);
    const after = await read();
    assert.deepEqual([after.deadline, after.revision], [before.deadline, before.revision]);
    const row = await req('watch', a, { seq: 0, since: start.talk.v });
    assert(!row.frame && row.talk.lines[0].name === 'Sari');
    assert.equal(row.talk.people.find((p) => p.name === 'Sari').call, call);
    await Promise.all([
      req('move', start.seat === 0 ? a : b, { seq: 0, cmd: 'card', val: 0 }),
      req('talk', a, { ...say, text: 'Ayo!' }),
    ]);
    const move = await req('watch', b, { seq: 0, since: row.talk.v });
    assert.equal(move.frame.state.seq, 1);
    assert.equal(move.talk.lines.length, 2);
    assert.equal((await read()).revision, 2);
    await req('concede', a);
    assert.equal((await read()).state.talk, undefined);
    assert.equal((await req('watch', b, { seq: 0, since: -1 })).talk, undefined);
    await assert.rejects(req('talk', a, say));
    assert(!JSON.stringify(await req('board')).includes('Semangat!'));
  } finally {
    await db.close();
  }
});
