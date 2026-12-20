'use strict';
const Data = require('../src/data.js');
const Progress = require('../src/progress.js');
const { RoomError } = require('./errors.cjs');

// Kode publik. Klaim terikat ke akun yang masuk, hadiah selalu ditentukan server.
const codes = { PENYUSURYA: { dice: 'penyu', coins: 50000, gems: 2000 } };

function redeem(player, data) {
  const code = typeof data.code === 'string' ? data.code.trim().toUpperCase() : '';
  if (!Object.hasOwn(codes, code)) throw new RoomError('Kode hadiah tidak ditemukan.');
  const claims = player.profile.redemptions || {};
  if (Object.hasOwn(claims, code)) throw new RoomError('Kode ini sudah kamu tukar.');
  const gift = codes[code];
  const p = Progress.clean(player.profile);
  const patch = { redemptions: { ...claims, [code]: true } };
  for (const unit of ['coins', 'gems']) {
    patch[unit] = p[unit] + (gift[unit] || 0);
    if (patch[unit] > Progress.balanceLimit)
      throw new RoomError('Saldo terlalu tinggi. Belanjakan dulu sebelum menukar kode.');
  }
  if (gift.dice && Data.die[gift.dice]?.rar === 'EX')
    patch.ownedDice = [...new Set([...p.ownedDice, gift.dice])];
  if (gift.hero && Data.hero[gift.hero]?.rar === 'EX')
    patch.ownedChars = { ...p.ownedChars, [gift.hero]: p.ownedChars[gift.hero] || 1 };
  return { patch, gift };
}
module.exports = { redeem };
