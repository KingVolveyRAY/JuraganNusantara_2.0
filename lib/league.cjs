'use strict';
const { randomUUID, randomBytes, randomInt } = require('node:crypto');
const { Game } = require('../src/engine.js');
const Progress = require('../src/progress.js');
const { RoomError, hashKey, snapshot } = require('./room.cjs');
const { redeem } = require('./redeem.cjs');
const { canTest, grant } = require('./admin.cjs');
const { connection } = require('./db.cjs');
const Talk = require('./talk.cjs');
const matchPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const pilots = ['gatotkaca', 'nyai', 'kancil', 'komo'];
const assert = (ok, message) => {
  if (!ok) throw new RoomError(message);
};
const identity = (p) => ({
  name: p.profile.playerName,
  rating: p.rating,
  wins: p.wins,
  games: p.games,
  active: p.active_match,
  hero: p.hero,
  last: p.last_result,
});
const resultFor = (p) => ({
  ...identity(p),
  profile: Progress.clean(p.profile),
  revision: p.revision,
  canTest: canTest(p),
});
const fields = 'id,profile,revision,rating,wins,games,hero,active_match,last_result';
async function lookup(sql, key) {
  assert(typeof key === 'string' && /^JN-[a-f0-9]{40}$/.test(key), 'Kode sinkronisasi tidak valid.');
  const [p] = await sql('SELECT ' + fields + ' FROM public.juragan_players_v1 WHERE access_hash=$1', [
    hashKey(key),
  ]);
  assert(p, 'Kode sinkronisasi tidak ditemukan.');
  return p;
}
async function ranking(sql, key) {
  const mine = key ? (await lookup(sql, key)).id : null;
  const rows = await sql(
    `WITH standings AS (
 SELECT row_number() OVER (ORDER BY rating DESC,wins DESC,id) AS position,
 profile->>'playerName' AS name,hero,rating,wins,games,COALESCE(id=$1::uuid,false) AS mine
 FROM public.juragan_players_v1 WHERE games>0)
 SELECT * FROM standings WHERE position<=50 OR mine ORDER BY position`,
    [mine],
  );
  return { rows };
}
async function pair(sql, me) {
  const [other] = await sql(
    `SELECT id,profile->>'playerName' AS name,hero,rating FROM public.juragan_players_v1
 WHERE queued_at IS NOT NULL AND seen_at>now()-interval '18 seconds' AND active_match IS NULL AND id<>$1
 ORDER BY abs(rating-$2::integer),queued_at LIMIT 1`,
    [me.id, me.rating],
  );
  if (!other) return null;
  const seats = [{ id: me.id, name: me.profile.playerName, hero: me.hero, rating: me.rating }, other];
  if (randomInt(2)) seats.reverse();
  const game = new Game(
    seats.map((p) => ({ name: p.name, hero: p.hero, star: 1, dice: 'jati', items: {} })),
    'pagi',
  );
  const match = { game, frames: [], rating: seats.map((p) => p.rating) };
  snapshot(match, []);
  match.game = game.state();
  const id = randomUUID();
  // Kunci kedua pemain dalam urutan tetap. Batalkan seluruh pemasangan jika salah satu membatalkan antrean.
  const [created] = await sql(
    `WITH ready AS MATERIALIZED (
 SELECT id FROM public.juragan_players_v1 WHERE id IN ($1,$2) AND queued_at IS NOT NULL AND active_match IS NULL
 AND seen_at>now()-interval '18 seconds' ORDER BY id FOR UPDATE
 ), created AS (
 INSERT INTO public.juragan_ranked_v1(id,p1,p2,state,deadline)
 SELECT $3,$1,$2,$4::jsonb,now()+interval '75 seconds' WHERE (SELECT count(*) FROM ready)=2 RETURNING id
 )
 UPDATE public.juragan_players_v1 SET active_match=created.id, queued_at=NULL FROM created
 WHERE juragan_players_v1.id IN ($1,$2) RETURNING created.id`,
    [seats[0].id, seats[1].id, id, JSON.stringify(match)],
  );
  return created?.id;
}
function elo(winner, ratings) {
  const points = Math.max(1, Math.round(32 / (1 + 10 ** ((ratings[winner] - ratings[1 - winner]) / 400))));
  return winner === 0 ? [points, -points] : [-points, points];
}
function response(id, seat, state, seq, remaining) {
  let frame = state.frames.find((f) => f.state.seq === seq + 1);
  const latest = state.frames.at(-1);
  if (seq !== latest.state.seq && (!frame || seq < 0 || state.delta))
    frame = { state: latest.state, events: [], reset: true };
  if (state.delta && seq !== latest.state.seq && latest.state.seq === seq + 1) frame = latest;
  return { match: id, seat, frame, remaining: Math.max(0, Number(remaining)), delta: state.delta?.[seat] };
}
async function battle(sql, p, data) {
  const id = data.match;
  assert(typeof id === 'string' && matchPattern.test(id), 'Kode laga tidak valid.');
  const seq = Number.isSafeInteger(data.seq) ? data.seq : -1;
  for (let attempt = 0; attempt < 4; attempt++) {
    const [r] = await sql(
      `SELECT p1,revision,state,ended_at,extract(epoch FROM deadline-now())::float AS remaining
   FROM public.juragan_ranked_v1 WHERE id=$1 AND $2 IN (p1,p2)`,
      [id, p.id],
    );
    assert(r, 'Laga ranked tidak ditemukan.');
    const seat = r.p1 === p.id ? 0 : 1,
      state = r.state;
    if (data.action === 'talk') {
      assert(!r.ended_at && r.remaining > 0, 'Obrolan sudah berakhir.');
      const version = state.talk?.v || 0;
      const reply = Talk.change(state, seat, data);
      // Revisi langkah dan waktu giliran tidak ikut berubah saat ada pesan masuk.
      const updated = await sql(
        `UPDATE public.juragan_ranked_v1 SET state=jsonb_set(state,'{talk}',$3::jsonb)
         WHERE id=$1 AND revision=$2 AND COALESCE(state #>> '{talk,v}','0')=$4
          AND ended_at IS NULL AND deadline>now() RETURNING id`,
        [id, r.revision, JSON.stringify(state.talk), String(version)],
      );
      if (updated.length) return reply;
      continue;
    }
    if (r.ended_at || (data.action === 'watch' && r.remaining > 0)) {
      const row = response(id, seat, state, seq, r.remaining);
      if (!r.ended_at && Number.isSafeInteger(data.since)) row.talk = Talk.read(state, seat, data);
      return row;
    }
    delete state.talk;
    const game = Game.restore(state.game);
    let events = [];
    if (r.remaining <= 0 || data.action === 'concede') {
      const loser = r.remaining <= 0 ? game.active : seat;
      game.end(game.players[1 - loser], r.remaining <= 0 ? 'Waktu giliran habis' : 'Lawan menyerah');
      game.seq++;
    } else {
      assert(data.action === 'move' && game.active === seat && game.seq === seq, 'Giliran sudah berubah.');
      events = game.act(data.cmd, data.val);
      assert(events, 'Langkah tidak tersedia.');
    }
    snapshot({ game, frames: state.frames }, events);
    state.game = game.state();
    const end = game.phase === 'end';
    if (end) {
      state.delta = elo(game.result.ranking[0], state.rating);
      // Saat laga selesai, cukup simpan hasil terakhir untuk pemain yang terhubung ulang.
      state.frames = state.frames.slice(-1);
      delete state.game;
    }
    // Perubahan skor dan penutupan laga berada dalam satu pernyataan SQL atomik.
    const [won] = await sql(
      `WITH step AS (
    UPDATE public.juragan_ranked_v1 SET state=$3::jsonb ||
     CASE WHEN NOT $4::boolean AND state ? 'talk' THEN jsonb_build_object('talk',state->'talk') ELSE '{}'::jsonb END,
     revision=revision+1,
     ended_at=CASE WHEN $4::boolean THEN now() END, deadline=now()+interval '75 seconds'
     WHERE id=$1 AND revision=$2 AND ended_at IS NULL RETURNING id,p1,p2
   ), scored AS (
    UPDATE public.juragan_players_v1 AS u SET active_match=NULL,
     games=u.games+1, rating=u.rating+(CASE WHEN u.id=step.p1 THEN $5::int ELSE -$5::int END),
     wins=u.wins+CASE WHEN (u.id=step.p1)=($5::int>0) THEN 1 ELSE 0 END,
     last_result=jsonb_build_object('match',step.id,'delta',CASE WHEN u.id=step.p1 THEN $5::int ELSE -$5::int END)
     FROM step WHERE $4::boolean AND u.active_match=step.id AND u.id IN (step.p1,step.p2)
   ) SELECT id FROM step`,
      [id, r.revision, JSON.stringify(state), end, state.delta?.[0] || 0],
    );
    if (won) return response(id, seat, state, seq, 75);
  }
  throw new RoomError('Laga sedang diperbarui. Coba lagi.');
}
async function league(data, sql = connection()) {
  assert(data && typeof data.action === 'string', 'Permintaan tidak valid.');
  const { action, key } = data;
  if (action === 'board') return ranking(sql, key);
  if (action === 'register' || action === 'save') {
    assert(
      data.profile && typeof data.profile === 'object' && Number.isSafeInteger(data.profile.coins),
      'Profil tidak lengkap.',
    );
    const profile = JSON.stringify(Progress.clean(data.profile));
    if (action === 'register') {
      const token = 'JN-' + randomBytes(20).toString('hex');
      const [p] = await sql(
        'INSERT INTO public.juragan_players_v1(id,access_hash,profile) VALUES ($1,$2,$3::jsonb) RETURNING ' +
          fields,
        [randomUUID(), hashKey(token), profile],
      );
      return { ...resultFor(p), key: token };
    }
    assert(typeof key === 'string' && Number.isSafeInteger(data.revision), 'Sesi tidak valid.');
    const [p] = await sql(
      `UPDATE public.juragan_players_v1 SET profile=$3::jsonb || CASE WHEN profile ? 'redemptions' THEN jsonb_build_object('redemptions',profile->'redemptions') ELSE '{}'::jsonb END,revision=revision+1,updated_at=now() WHERE access_hash=$1 AND revision=$2 RETURNING ` +
        fields,
      [hashKey(key), data.revision, profile],
    );
    return p ? resultFor(p) : { conflict: true };
  }
  // Untuk giliran tetap, hindari mengirim profil dan riwayat animasi dari Postgres di setiap polling.
  if (
    action === 'watch' &&
    Number.isSafeInteger(data.seq) &&
    data.seq >= 0 &&
    data.seq < 1e6 &&
    typeof data.match === 'string' &&
    matchPattern.test(data.match)
  ) {
    const [idle] = await sql(
      `SELECT extract(epoch FROM r.deadline-now())::float AS remaining
     FROM public.juragan_ranked_v1 r JOIN public.juragan_players_v1 p ON p.active_match=r.id
     WHERE r.id=$1 AND p.access_hash=$2 AND r.revision=$3 AND r.ended_at IS NULL AND r.deadline>now()
      AND ($4::text IS NULL OR COALESCE(r.state #>> '{talk,v}','0')=$4)`,
      [data.match, hashKey(key), data.seq + 1, Number.isSafeInteger(data.since) ? String(data.since) : null],
    );
    if (idle) return idle;
  }
  const me = await lookup(sql, key);
  if (action === 'load') return resultFor(me);
  if (action === 'admin' || action === 'redeem') {
    const { patch, gift } = action === 'redeem' ? redeem(me, data) : { patch: grant(me, data) };
    // Satu revisi untuk sinkronisasi dan tindakan admin agar klik ulang tidak menggandakan saldo.
    if (data.revision !== me.revision) return { conflict: true };
    const [row] = await sql(
      'UPDATE public.juragan_players_v1 SET profile=profile || $4::jsonb, revision=revision+1,updated_at=now() WHERE id=$1 AND access_hash=$2 AND revision=$3 RETURNING ' +
        fields,
      [me.id, hashKey(key), me.revision, JSON.stringify(patch)],
    );
    return row ? { ...resultFor(row), ...(gift ? { gift } : {}) } : { conflict: true };
  }
  if (action === 'cancel') {
    const [row] = await sql(
      'UPDATE public.juragan_players_v1 SET queued_at=NULL WHERE id=$1 RETURNING active_match',
      [me.id],
    );
    return { active: row.active_match };
  }
  if (action === 'queue') {
    if (me.active_match) return { active: me.active_match };
    assert(pilots.includes(data.hero), 'Pilih jagoan liga.');
    const [p] = await sql(
      `UPDATE public.juragan_players_v1 SET queued_at=COALESCE(queued_at,now()),seen_at=now(),hero=$2
     WHERE id=$1 AND active_match IS NULL RETURNING ` + fields,
      [me.id, data.hero],
    );
    if (!p) return { active: (await lookup(sql, key)).active_match };
    const active = await pair(sql, p);
    return { active: active || null };
  }
  if (['watch', 'move', 'concede', 'talk'].includes(action)) return battle(sql, me, data);
  throw new RoomError('Permintaan tidak dikenal.');
}
module.exports = { league, elo };
