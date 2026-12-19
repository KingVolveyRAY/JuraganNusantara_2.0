'use strict';
const { handle, RoomError } = require('./room.cjs');
const db = require('./db.cjs');
function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(body));
}
async function read(req) {
  if (Number(req.headers['content-length']) > 10000) throw new RoomError('Pesan terlalu panjang.');
  try {
    if (req.body !== undefined) {
      const parsed = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (Buffer.byteLength(JSON.stringify(parsed)) > 10000) throw new RoomError('Pesan terlalu panjang.');
      return parsed;
    }
    const chunks = [];
    let length = 0;
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 10000) throw new RoomError('Pesan terlalu panjang.');
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (err) {
    if (err instanceof RoomError) throw err;
    throw new RoomError('Pesan tidak valid.');
  }
}
function endpoint(health = false, service = null) {
  return async (req, res) => {
    if (req.method !== (health ? 'GET' : 'POST')) return json(res, 405, { error: 'Metode tidak diizinkan.' });
    try {
      const postgres = !!process.env.DATABASE_URL;
      if (!postgres && process.env.VERCEL) throw new Error('Database belum tersedia.');
      if (health) {
        if (postgres && !(await db.health())) throw new Error('Database tidak aktif.');
        return json(res, 200, {
          game: 'Juragan Nusantara',
          version: 3,
          storage: postgres ? 'postgres' : 'memory',
        });
      }
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || ''))
        return json(res, 415, { error: 'Gunakan JSON.' });
      const data = await read(req);
      if (service) return json(res, 200, await service(data));
      return json(res, 200, postgres ? await db.stored(data) : handle(data));
    } catch (e) {
      if (e instanceof RoomError) return json(res, 400, { error: e.message });
      console.error('Layanan ruang', e.code || e.name);
      return json(res, 503, { error: 'Ruang online belum tersedia. Coba lagi sebentar.' });
    }
  };
}
module.exports = endpoint;
