'use strict';
// Jalankan dari root proyek dengan eSpeak NG dan FFmpeg di PATH.
const { execFileSync: run } = require('node:child_process'),
  fs = require('node:fs'),
  path = require('node:path');
const lines = {
  gatotkaca: 'Otot kawat, tulang besi!',
  kancil: 'Ayo, kejar aku!',
  nyai: 'Ombak, mengalirlah!',
  buto: 'Giliran raksasa!',
  garuda: 'Terbang tinggi!',
  hanoman: 'Secepat angin!',
  timun: 'Biji ajaib, tumbuhlah!',
  barong: 'Jiwa pelindung!',
  srikandi: 'Panahku siap!',
  pocong: 'Lompat lagi!',
  pitung: 'Ayo, abang dulu!',
  kunti: 'Aku di belakangmu!',
  cindelaras: 'Kokok sang juara!',
  mandalika: 'Cahaya pantai!',
  cenderawasih: 'Sayap pelangi!',
  beji: 'Air, mengalirlah!',
  saweri: 'Bentangkan layar!',
  malin: 'Aku pulang!',
  komo: 'Ayo main!',
  lutung: 'Dari balik daun!',
  jonggrang: 'Seribu candi!',
  cindaku: 'Auman rimba!',
  burung: 'Awan, lindungi aku!',
  biwar: 'Naga, hadapilah aku!',
  rangda: 'Malam telah tiba!',
  keong: 'Kilau emas!',
  basuki: 'Penjaga bumi!',
  pahit: 'Satukan negeri!',
  hijau: 'Bunga bermekaran!',
  kebo: 'Maju bersama!',
  katak: 'Lompatan sakti!',
  bidara: 'Pusaka hutan!',
  sri: 'Panen berlimpah!',
  blorong: 'Emas untukku!',
  antaboga: 'Bumi bergetar!',
  genderuwo: 'Jangan ganggu pohonku!',
  wewe: 'Kabut, selimuti!',
  tuyul: 'Koinnya, untukku!',
  banaspati: 'Api menyala!',
  kuyang: 'Terbang dalam gelap!',
  jabar: 'Mangga, kita mulai!',
  sawit: 'Waktunya panen!',
  kayu: 'Pahat dan palu!',
  kerja: 'Paket telah tiba!',
  situs: 'Jejak ditemukan!',
  jendral: 'Pasukan, maju!',
  sekretaris: 'Surat istimewa!',
  athena: 'Perisai kebijaksanaan!',
  hades: 'Gerbang arwah, buka!',
  poseidon: 'Bangkitlah, samudra!',
  zeus: 'Dengarkan gemuruh petir!',
};
const female =
  'nyai timun srikandi kunti mandalika cenderawasih jonggrang rangda keong hijau bidara sri blorong wewe kuyang athena situs'.split(
    ' ',
  );
const deep =
  'hades zeus poseidon genderuwo buto garuda basuki antaboga pahit cindaku banaspati jendral'.split(' ');

const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'juragan-voice-'));
fs.mkdirSync('assets/voices', { recursive: true });
try {
  for (const [i, id] of Object.keys(lines).entries()) {
    const low = deep.includes(id),
      high = female.includes(id),
      wav = path.join(dir, id + '.wav');
    run('espeak-ng', [
      '-v',
      'id+' + (high ? 'f' : 'm') + (1 + (i % 4)),
      '-s',
      String((low ? 146 : 166) + (i % 7) * 2),
      '-p',
      String((low ? 24 : high ? 57 : 48) + (i % 6) * 3),
      '-w',
      wav,
      lines[id],
    ]);
    run('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-i',
      wav,
      '-af',
      'highpass=f=105,lowpass=f=7200,aecho=0.85:0.54:' +
        (low ? '87:0.45' : '45:0.20') +
        ',loudnorm=I=-19:TP=-2:LRA=7',
      '-ar',
      '24000',
      '-ac',
      '1',
      '-b:a',
      '64k',
      'assets/voices/' + id + '.mp3',
    ]);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
