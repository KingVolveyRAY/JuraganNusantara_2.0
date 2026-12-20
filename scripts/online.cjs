// Tes integrasi opt-in. Dua instans server dapat dipakai untuk menguji penyimpanan bersama.
const assert = require('node:assert/strict');
for (const file of ['.env.local', '.env']) if (require('node:fs').existsSync(file)) process.loadEnvFile(file);
const origin = process.env.GAME_URL || 'http://127.0.0.1:3000';
const second = process.env.SECOND_URL || origin;
const players = [
  { name: 'Tes A', hero: 'sri', dice: 'merak', items: { padi: 1 } },
  { name: 'Tes B', hero: 'antaboga', dice: 'badak' },
];
const sessions = [];
async function send(path, data, expected = 200) {
  const res = await fetch(new URL('/api/room', path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(22000),
  });
  const result = await res.json();
  if (expected) assert.equal(res.status, expected, result.error || 'Status tidak sesuai');
  return { status: res.status, ...result };
}
async function test() {
  const health = await (await fetch(new URL('/api/health', origin))).json();
  assert.equal(health.storage, 'postgres');
  console.log('GET /api/health', JSON.stringify(health));
  const standings = await fetch(new URL('/api/league', origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'board' }),
  });
  const { rows } = await standings.json();
  assert.equal(standings.status, 200);
  assert.ok(Array.isArray(rows) && rows.length <= 50);
  assert.ok(rows.every((r) => r.games > 0 && !r.profile && !r.key && !r.access_hash));
  console.log('PASS peringkat nasional · hanya statistik publik');
  let code;
  try {
    const a = await send(origin, { action: 'create', player: players[0], map: 'kawah' });
    code = a.code;
    sessions.push({ code, key: a.key, seat: a.seat });
    const b = await send(second, { action: 'join', code, player: players[1] });
    sessions.push({ code, key: b.key, seat: b.seat });
    assert.equal(b.members.length, 2);
    assert.ok(!JSON.stringify(b).includes(a.key));
    const first = await send(origin, { ...sessions[0], action: 'start' });
    assert.deepEqual(first.frame.state.deck, [1, 1]);
    assert.equal(first.frame.state.map, 'kawah');
    assert.equal(first.frame.state.players[0].dice, 'merak');
    assert.equal(first.frame.state.players[0].items.padi, 1);
    assert.equal(first.frame.state.tiles[17].type, 'market');
    assert(!('limit' in first.frame.state));
    console.log('PASS create → join → start · 2 pemain, kartu tertutup');
    const joined = await send(origin, { ...sessions[0], action: 'poll', seq: 0, since: -1 });
    const msg = { action: 'talk', op: 'say', text: 'Sampai jumpa di papan!' };
    await send(second, { ...sessions[1], ...msg, key: 'invalid' }, 400);
    await send(second, { ...sessions[1], ...msg });
    const inbox = await send(origin, { ...sessions[0], action: 'poll', seq: 0, since: joined.talk.v });
    assert.equal(inbox.frame, undefined);
    assert.equal(inbox.talk.lines.at(-1).text, msg.text);
    assert.equal(inbox.talk.lines.at(-1).name, players[1].name);
    const idle = await send(origin, { ...sessions[0], action: 'poll', seq: 0, since: inbox.talk.v });
    assert(!idle.talk && !idle.frame);
    console.log('PASS chat privat · akses ditolak tanpa sesi, pesan diterima tanpa mengubah giliran');
    const card = { action: 'move', cmd: 'card', val: 0, seq: 0 };
    await send(second, { ...sessions[1], ...card }, 400);
    const results = await Promise.all(
      [origin, second].map((host) => send(host, { ...sessions[0], ...card }, 0)),
    );
    assert.deepEqual(results.map((x) => x.status).sort(), [200, 400]);
    const deal = await send(second, { ...sessions[1], ...card, val: 1, seq: 1 });
    assert.equal(deal.frame.state.phase, 'roll');
    const seat = deal.frame.state.active;
    const next = await send(origin, {
      ...sessions[seat],
      action: 'move',
      cmd: 'roll',
      val: { zone: 2, oe: null },
      seq: 2,
    });
    assert.equal(next.frame.state.seq, 3);
    const remote = await send(second, { ...sessions[1 - seat], action: 'poll', seq: 2 });
    assert.deepEqual(remote.frame.state, next.frame.state);
    const noop = await send(second, { ...sessions[1 - seat], action: 'poll', seq: 3 });
    assert.equal(noop.frame, undefined);
    console.log('PASS giliran ilegal ditolak · aksi ganda 200/400 · roll → poll seq=3 identik');
    const emote = await send(origin, { ...sessions[0], action: 'talk', op: 'emote', text: '👏' });
    assert.equal(emote.talk.lines.at(-1).seat, 0);
    const guest = sessions[1 - seat];
    await send(second, { ...guest, action: 'away' });
    const back = await send(origin, { ...guest, action: 'resume' });
    assert(back.frame.reset && !back.frame.state.players[guest.seat].bot);
    assert.equal(back.frame.state.seq, 3);
    console.log('PASS emote · keluar dan lanjut pada seq=3');
    if (process.env.CHECK_DB === '1') {
      const { connection } = require('../lib/db.cjs');
      const [row] = await connection()(
        "SELECT state #>> '{game,seq}' AS seq, current_user AS role, revision FROM public.juragan_rooms_v1 WHERE code=$1",
        [code],
      );
      assert.equal(row.seq, '3');
      console.log('PASS Neon SELECT', JSON.stringify(row));
    }
  } finally {
    for (const session of sessions) await send(origin, { ...session, action: 'leave' });
    if (code) {
      await send(second, { ...sessions[0], action: 'poll' }, 400);
      console.log('PASS leave · ruang tes ditutup');
    }
  }
}
test().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
