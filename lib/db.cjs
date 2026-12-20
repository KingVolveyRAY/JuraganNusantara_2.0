'use strict';
const { Pool } = require('pg');
const { attachDatabasePool } = require('@vercel/functions');
const { neon } = require('@neondatabase/serverless');
const { RoomError, validate, create, transition, serialize, newCode, hashKey } = require('./room.cjs');
let query;
function connection() {
  if (query) return query;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL belum diatur');
  // Hanya untuk jaringan yang memblokir port Postgres. Kedua driver memakai SQL berparameter.
  if (process.env.JURAGAN_DB_TRANSPORT === 'https') {
    const sql = neon(url);
    query = (statement, params = []) =>
      sql.query(statement, params, { fetchOptions: { signal: AbortSignal.timeout(9000) } });
  } else {
    const pool = new Pool({
      connectionString: url,
      max: 5,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 8000,
      enableChannelBinding: true,
      query_timeout: 9500,
      allowExitOnIdle: true,
    });
    pool.on('error', (e) => console.error('Postgres pool', e.code || 'disconnected'));
    if (process.env.VERCEL) attachDatabasePool(pool);
    query = async (statement, params) => (await pool.query(statement, params)).rows;
  }
  return query;
}
async function health() {
  const rows = await connection()(
    'SELECT 1 AS ok, EXISTS (SELECT 1 FROM public.juragan_rooms_v1 LIMIT 1) AS active',
  );
  return rows[0]?.ok === 1;
}
const roomTTL =
  "CASE WHEN state #>> '{game,phase}' <> 'end' THEN interval '24 hours' ELSE interval '15 minutes' END";
async function stored(data, sql = connection()) {
  validate(data);
  const { action, code, seq } = data;
  if (action === 'create') {
    const playerRoom = create(data, newCode(), Date.now());
    const { reply } = transition(playerRoom, data);
    await sql('DELETE FROM public.juragan_rooms_v1 WHERE updated_at < now() - ' + roomTTL);
    for (let retry = 0; retry < 4; retry++) {
      const added = await sql(
        `INSERT INTO public.juragan_rooms_v1(code,state)
        SELECT $1, $2::jsonb WHERE (SELECT count(*) FROM public.juragan_rooms_v1)<256
        ON CONFLICT DO NOTHING RETURNING code`,
        [playerRoom.code, JSON.stringify(serialize(playerRoom))],
      );
      if (added.length) return { ...reply, code: playerRoom.code };
      playerRoom.code = newCode();
    }
    throw new RoomError('Server penuh. Coba beberapa saat lagi.');
  }
  // Compare-and-swap. Satu revisi hanya dapat dikonfirmasi satu kali, juga pada instans berbeda.
  const maxTries = action === 'talk' ? 10 : 6;
  for (let attempt = 0; attempt < maxTries; attempt++) {
    const now = Date.now();
    const seat = Number.isInteger(data.seat) && data.seat >= 0 && data.seat <= 5 ? data.seat : 6;
    const [row] = await sql(
      `SELECT revision, CASE
       WHEN $2::boolean AND state #>> '{game,seq}'=$3 AND (state->>'checkAt')::bigint>$4
         AND ($7::text IS NULL OR COALESCE(state #>> '{talk,v}','0')=$7)
         AND state->'members'->($5::int)->>'hash'=$6 AND state->'members'->($5::int)->>'gone' IS NULL
       THEN NULL ELSE state END AS doc
       FROM public.juragan_rooms_v1 WHERE code=$1 AND updated_at > now() - ${roomTTL}`,
      [
        code,
        action === 'poll',
        Number.isInteger(seq) ? String(seq) : '-1',
        now,
        seat,
        hashKey(data.key),
        Number.isSafeInteger(data.since) ? String(data.since) : null,
      ],
    );
    if (!row) throw new RoomError('Ruang tidak ditemukan atau sudah ditutup.');
    if (row.doc === null) return { code, seat };
    const { reply, dirty, remove } = transition(row.doc, data, now);
    if (!dirty) return reply;
    const result = remove
      ? await sql('DELETE FROM public.juragan_rooms_v1 WHERE code=$1 AND revision=$2 RETURNING code', [
          code,
          row.revision,
        ])
      : await sql(
          `UPDATE public.juragan_rooms_v1 SET state=$3::jsonb,revision=revision+1,updated_at=now()
          WHERE code=$1 AND revision=$2 RETURNING code`,
          [code, row.revision, JSON.stringify(serialize(row.doc))],
        );
    if (result.length) return reply;
  }
  throw new RoomError('Ruang sibuk, coba lagi.');
}
module.exports = { stored, health, connection };
