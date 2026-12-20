'use strict';
const { randomBytes, createHmac } = require('node:crypto');
const { RoomError } = require('./errors.cjs');

const limit = 40;
const peer = () => randomBytes(8).toString('hex');
const validId = (id) => typeof id === 'string' && /^[a-f0-9]{16}$/.test(id);
const check = (ok, message = 'Permintaan obrolan tidak valid.') => {
  if (!ok) throw new RoomError(message);
};
function channel(state) {
  return (state.talk ??= { v: 0, lines: [], voice: {}, links: [] });
}
function remove(t, id) {
  delete t.voice[id];
  t.links = t.links.filter((link) => link.from !== id && link.to !== id);
}
function membership(state, leaving) {
  const t = channel(state);
  if (leaving) remove(t, leaving);
  return ++t.v;
}
function clean(t, now) {
  for (const [id, voice] of Object.entries(t.voice)) if (voice.until <= now) remove(t, id);
  t.links = t.links.filter((link) => now - link.at < 30000);
  t.lines = t.lines.filter((line) => now - line.at < 600000);
}
// ID publik hanya berlaku di ruang ini. Jangan sertakan kunci, hash sesi, atau ID profil.
function participants(state) {
  if (state.members)
    return state.members.map((m) =>
      m.gone
        ? null
        : {
            id: m.peer,
            name: m.player.name,
            hero: m.player.hero,
            joined: m.joined || 0,
          },
    );
  return state.game.players.map((p, i) => ({ id: 'p' + i, name: p.name, hero: p.hero, joined: 0 }));
}
function read(state, seat, request, now = Date.now()) {
  const t = channel(state);
  if (request.action !== 'talk' && (!Number.isSafeInteger(request.since) || t.v === request.since)) return;
  const people = participants(state);
  const me = people[seat];
  if (!me?.id) return;
  const mine = t.voice[me.id];
  const lines = t.lines.filter((item) => item.n > me.joined && now - item.at < 600000);
  const expiries = Object.values(t.voice)
    .map((x) => x.until)
    .filter((until) => until > now);
  if (lines.length) expiries.push(lines[0].at + 600000);
  const subscribed = mine?.until > now && request.call === mine.call;
  return {
    v: t.v,
    serverTime: now,
    refreshMs: expiries.length ? Math.min(...expiries) - now : undefined,
    me: me.id,
    people: people
      .filter((p) => p?.id)
      .map(({ id, name, hero }) => {
        const v = t.voice[id];
        return { id, name, hero, ...(v?.until > now ? { call: v.call, mic: v.mic } : {}) };
      }),
    lines,
    links: subscribed
      ? t.links.filter(
          (link) =>
            link.to === me.id &&
            link.dest === mine.call &&
            t.voice[link.from]?.until > now &&
            now - link.at < 30000,
        )
      : [],
  };
}
// Kredensial TURN REST berlaku singkat. Rahasia utama tetap di server.
function iceServers(now) {
  const urls = (process.env.JURAGAN_TURN_URLS || '')
    .split(',')
    .map((x) => x.trim())
    .filter((x) => /^turns?:[^\s@]+$/i.test(x));
  const secret = process.env.JURAGAN_TURN_SECRET;
  if (!secret || !urls.length) return [];
  const username = Math.floor(now / 1000 + 3600) + ':' + peer();
  return [{ urls, username, credential: createHmac('sha1', secret).update(username).digest('base64') }];
}
const emotes = ['😂', '👏', '🔥', '😭', '😎', '😱', '🙏', '❤️'];
function message(t, me, raw, now, seat) {
  check(typeof raw === 'string' && raw.length <= 180, 'Pesan maksimal 180 karakter.');
  const text = raw
    .replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  check(text && text.isWellFormed() && /[^\p{Cf}\s]/u.test(text), 'Tulis pesan terlebih dulu.');
  check(!/JN-[a-f0-9]{40}/i.test(text), 'Jangan bagikan kode masuk di obrolan.');
  const prev = t.lines.findLast((item) => item.from === me.id);
  check(!prev || now - prev.at >= 750, 'Tunggu sebentar sebelum mengirim lagi.');
  t.lines.push({
    n: t.v + 1,
    from: me.id,
    name: me.name,
    hero: me.hero,
    text,
    at: now,
    ...(seat == null ? {} : { emote: true, seat }),
  });
  if (t.lines.length > limit) t.lines.shift();
}
function signal(t, id, data, now) {
  const { call, to, dest, attempt, type, sdp } = data;
  check(
    typeof to === 'string' &&
      id !== to &&
      Object.hasOwn(t.voice, to) &&
      t.voice[to].call === dest &&
      validId(attempt),
    'Teman sudah berganti sesi suara.',
  );
  check(type === (id < to ? 'offer' : 'answer'));
  check(
    typeof sdp === 'string' &&
      sdp.length < 8800 &&
      /^v=0\r?\n/.test(sdp) &&
      /^m=audio /m.test(sdp) &&
      sdp.match(/^m=/gm)?.length === 1 &&
      !sdp.includes('\0') &&
      sdp.isWellFormed(),
  );
  if (type === 'answer')
    check(t.links.some((link) => link.from === to && link.to === id && link.attempt === attempt));
  const same = (link) => link.from === id && link.to === to;
  const prev = t.links.find(same);
  check(!prev || now - prev.at >= 400, 'Tunggu sebentar.');
  // Maksimal satu penawaran dan satu jawaban per pasangan.
  t.links = t.links.filter(
    (link) => !same(link) && !(type === 'offer' && link.from === to && link.to === id),
  );
  t.links.push({ from: id, call, to, dest, attempt, type, sdp, at: now });
}
function change(state, seat, data, now = Date.now()) {
  check(state.game?.phase !== 'end', 'Obrolan sudah berakhir.');
  const me = participants(state)[seat];
  check(me?.id, 'Sesi obrolan tidak tersedia.');
  const t = channel(state);
  clean(t, now);
  const { op, call } = data;
  const id = me.id;
  if (op === 'emote') {
    check(emotes.includes(data.text), 'Emote tidak tersedia.');
    message(t, me, data.text, now, seat);
  } else if (op === 'say') message(t, me, data.text, now);
  else {
    check(validId(call));
    let voice = t.voice[id];
    if (op === 'join') {
      check(!voice || now - voice.start >= 1200, 'Tunggu sebentar sebelum masuk kembali.');
      remove(t, id);
      voice = t.voice[id] = { call, mic: false, start: now, last: now };
    } else {
      check(voice?.call === call, 'Sesi suara berakhir. Gabung lagi untuk berbicara.');
      if (op === 'leave') remove(t, id);
      else if (op === 'signal') signal(t, id, data, now);
      else if (op === 'mic') {
        check(typeof data.mic === 'boolean');
        voice.mic = data.mic;
      } else check(op === 'pulse' && now - voice.last >= 5000);
    }
    voice.until = now + 41000;
    if (op === 'pulse') voice.last = now;
  }
  t.v++;
  return { talk: read(state, seat, data, now), ...(op === 'join' ? { ice: iceServers(now) } : {}) };
}
module.exports = { read, change, peer, membership };
