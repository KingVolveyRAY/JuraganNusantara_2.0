'use strict';
const crypto = require('node:crypto');
const Data = require('../src/data.js');
const { Game } = require('../src/engine.js');

const memory = new Map();
const hashKey = (key) =>
  crypto
    .createHash('sha256')
    .update(typeof key === 'string' ? key : '')
    .digest('hex');
const newCode = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const { RoomError } = require('./errors.cjs');
const Talk = require('./talk.cjs');
function check(ok, message) {
  if (!ok) throw new RoomError(message);
}

function seatData(x) {
  check(
    typeof x?.hero === 'string' &&
      Object.hasOwn(Data.hero, x.hero) &&
      typeof x.dice === 'string' &&
      Object.hasOwn(Data.die, x.dice),
    'Pilihan karakter atau dadu tidak valid.',
  );
  const name =
    (typeof x.name === 'string'
      ? x.name
          .replace(/[\x00-\x1f]/g, '')
          .trim()
          .slice(0, 16)
      : '') || 'Juragan';
  const items = Object.fromEntries(
    Object.entries(x.items || {})
      .filter(([key, v]) => Object.hasOwn(Data.charm, key) && [1, 2, 3].includes(v))
      .slice(0, 3),
  );
  return { hero: x.hero, dice: x.dice, star: [1, 2, 3].includes(x.star) ? x.star : 1, name, items };
}
function snapshot(r, events) {
  const g = r.game;
  const state = structuredClone({ ...g.state(), deck: g.deck.map((x) => (x ? 1 : 0)) });
  r.frames.push({ state, events });
  if (r.frames.length > 5) r.frames.shift();
}
function apply(r, args, now) {
  const events = r.game.act(...args);
  check(events, 'Langkah tidak tersedia.');
  snapshot(r, events);
  r.changed = now;
}
function setBot(r, i, bot) {
  r.game.players[i].bot = bot;
  // Status kursi bukan giliran baru. Jangan menggandakan seq atau membuka isi dek.
  for (const frame of r.frames) frame.state.players[i].bot = bot;
}
function depart(r, i) {
  if (r.game?.phase !== 'end') Talk.membership(r, r.members[i].peer);
  if (!r.game) r.members.splice(i, 1);
  else {
    r.members[i].gone = true;
    setBot(r, i, true);
  }
}
const empty = (r) => r.members.every((m) => m.gone);
function tick(r, now, allowBot) {
  let dirty = false;
  for (let i = r.members.length - 1; i >= 0; i--) {
    const m = r.members[i];
    if (!m.gone && now - m.last > 65000) {
      depart(r, i);
      dirty = true;
    }
  }
  const g = r.game;
  if (allowBot && !empty(r) && g && g.phase !== 'end' && g.p.bot && now - r.changed >= 1200) {
    apply(r, g.auto(), now);
    dirty = true;
  }
  return dirty;
}
function validate(data) {
  check(
    data &&
      ['poll', 'create', 'join', 'leave', 'away', 'resume', 'start', 'move', 'talk'].includes(data.action),
    'Permintaan tidak dikenal.',
  );
  if (data.action !== 'create')
    check(typeof data.code === 'string' && /^[A-F0-9]{6}$/.test(data.code), 'Kode ruang tidak valid.');
}
function create(data, code, now) {
  return {
    code,
    changed: now,
    map: Data.maps.some((m) => m.id === data.map) ? data.map : 'pagi',
    members: [],
    frames: [],
  };
}
// Transisi murni dari satu salinan ruang. Tidak bergantung pada timer proses di Vercel.
function transition(r, data, now = Date.now()) {
  const { action, seq } = data;
  check(r, 'Ruang tidak ditemukan atau sudah ditutup.');
  if (r.game && !(r.game instanceof Game)) r.game = Game.restore(r.game);
  let dirty = action !== 'poll';
  if (action !== 'create') {
    if (tick(r, now, action === 'poll')) dirty = true;
    check((action === 'resume' && r.game) || !empty(r), 'Ruang tidak ditemukan atau sudah ditutup.');
  }
  let key = data.key;
  let who = r.members.findIndex(
    (m) => m.hash === hashKey(key) && (!m.gone || (action === 'resume' && !m.left)),
  );
  if (action === 'resume') {
    check(r.game && who >= 0, 'Sesi pemain telah berakhir.');
    const m = r.members[who];
    if (m.gone) {
      delete m.gone;
      setBot(r, who, false);
      if (r.game.phase !== 'end') m.joined = Talk.membership(r);
    }
  }
  if (action === 'create' || action === 'join') {
    check(!r.game && r.members.length < 6, 'Ruang penuh atau pertandingan sudah dimulai.');
    who = r.members.length;
    key = crypto.randomBytes(24).toString('hex');
    const player = seatData(data.player);
    r.members.push({ hash: hashKey(key), player, last: now, peer: Talk.peer(), joined: Talk.membership(r) });
  }
  check(who >= 0, 'Sesi pemain telah berakhir.');
  const member = r.members[who];
  if (now - member.last >= 14000) dirty = true;
  if (dirty) member.last = now;
  if (action === 'leave' || action === 'away') {
    const paused = action === 'away' && r.game && r.game.phase !== 'end';
    if (!paused) member.left = true;
    depart(r, who);
    r.checkAt = now;
    return {
      reply: { ok: true },
      dirty: true,
      remove: empty(r) && (!r.game || r.game.phase === 'end' || r.members.every((m) => m.left)),
    };
  }
  const chat = action === 'talk' && Talk.change(r, who, data, now);
  if (action === 'start') {
    check(!r.game && who === 0 && r.members.length >= 2, 'Tunggu minimal dua pemain dan pemilik ruang.');
    r.game = new Game(
      r.members.map((m) => m.player),
      r.map,
    );
    snapshot(r, []);
  }
  if (action === 'move') {
    check(r.game && seq === r.game.seq && r.game.active === who, 'Giliran sudah berubah.');
    apply(r, [data.cmd, data.val], now);
  }
  // Sebelum batas ini, polling dengan nomor urut sama hanya perlu membaca metadata.
  if (dirty)
    r.checkAt = Math.min(
      ...r.members.filter((m) => !m.gone).map((m) => m.last + 14000),
      r.game && r.game.phase !== 'end' && r.game.p.bot ? r.changed + 1200 : Infinity,
    );
  if (chat) return { reply: chat, dirty: true };
  const reply = { code: r.code, seat: who };
  if (r.game?.phase === 'end') delete r.talk;
  else if (Number.isSafeInteger(data.since)) reply.talk = Talk.read(r, who, data, now);
  if (!r.game) {
    if (action === 'create' || action === 'join') reply.key = key;
    Object.assign(reply, {
      map: r.map,
      members: r.members.map((m) => ({ name: m.player.name, hero: m.player.hero })),
    });
  } else {
    const revision = Number.isInteger(seq) ? seq : -1;
    let frame =
      action === 'resume'
        ? { state: r.frames.at(-1).state, events: [], reset: true }
        : r.frames.find((x) => x.state.seq === revision + 1);
    if (!frame && revision !== r.game.seq) frame = { state: r.frames.at(-1).state, events: [], reset: true };
    if (frame) reply.frame = frame;
  }
  return { reply, dirty };
}
function serialize(room) {
  return { ...room, game: room.game?.state() };
}
function expired(room, now) {
  const ttl = room.game && room.game.phase !== 'end' ? 86400000 : 900000;
  return room.members.every((m) => now - m.last > ttl);
}
function handle(data) {
  validate(data);
  const now = Date.now();
  let r = memory.get(data.code);
  if (r && expired(r, now)) {
    memory.delete(data.code);
    r = null;
  }
  if (data.action === 'create') {
    for (const [code, old] of memory) if (expired(old, now)) memory.delete(code);
    check(memory.size < 64, 'Server penuh. Coba beberapa saat lagi.');
    do {
      r = create(data, newCode(), now);
    } while (memory.has(r.code));
  }
  const change = transition(r, data, now);
  if (change.remove) memory.delete(r.code);
  else if (change.dirty) memory.set(r.code, r);
  return change.reply;
}
module.exports = { RoomError, validate, create, transition, handle, serialize, newCode, hashKey, snapshot };
