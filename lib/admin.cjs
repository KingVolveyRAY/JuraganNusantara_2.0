'use strict';
const Data = require('../src/data.js');
const Progress = require('../src/progress.js');
const { RoomError } = require('./room.cjs');

// Hanya id baris hasil autentikasi. Kode JN, nama dan profil kiriman tidak menentukan izin.
function canTest(player) {
  return !!player.id && player.id === process.env.JURAGAN_TEST_ADMIN_ID;
}

// Kembalikan hanya kolom JSON yang berubah. Perintah ini tidak menerima profil atau id tujuan.
function grant(player, request) {
  if (!canTest(player)) throw new RoomError('Panel Admin tidak tersedia untuk akun ini.');
  const { op, amount, revision } = request;
  const add = ['coins', 'gems', 'xp'].includes(op);
  const allowed = ['key', 'action', 'op', 'revision'];
  if (add) allowed.push('amount');
  if (
    !Number.isSafeInteger(revision) ||
    revision < 1 ||
    Object.keys(request).some((k) => !allowed.includes(k))
  )
    throw new RoomError('Permintaan admin tidak valid.');
  const p = Progress.clean(player.profile);
  if (add) {
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > Progress.balanceLimit - p[op])
      throw new RoomError('Masukkan jumlah bulat positif. Batas saldo 1.000.000.000.');
    return { [op]: p[op] + amount };
  }
  if (op === 'pass') {
    const { id, claimed } = Progress.passStatus(p);
    return { pass: { id, claimed, xp: 10000 } };
  }
  if (op === 'unlock' || op === 'max') {
    const levels = (items, current) =>
      Object.fromEntries(items.map(({ id }) => [id, op === 'max' ? 3 : current[id] || 1]));
    return {
      ownedChars: levels(Data.characters, p.ownedChars),
      pendants: levels(Data.pendants, p.pendants),
      ownedDice: Data.dice.map((die) => die.id),
      ownedMaps: Object.fromEntries(Data.maps.map((m) => [m.id, 1])),
    };
  }
  throw new RoomError('Perintah admin tidak dikenal.');
}
module.exports = { canTest, grant };
