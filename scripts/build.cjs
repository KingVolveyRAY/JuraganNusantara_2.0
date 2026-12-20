'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dest = 'public';
const files = ['index.html', 'manifest.webmanifest'];
for (const folder of ['src', 'assets', 'icons']) {
  for (const name of fs.readdirSync(folder, { recursive: true })) {
    const file = folder + '/' + name.replaceAll('\\', '/');
    if (
      /^(?:assets\/(?:layar|jejak|voices\/[a-z]+)\.mp3|src\/[a-z-]+\.(?:js|css)|icons\/[a-z0-9-]+\.png|assets\/[a-z_]+\.webp|assets\/fonts\/[a-zA-Z-]+\.(?:txt|woff2))$/.test(
        file,
      )
    )
      files.push(file);
    else if (fs.statSync(file).isFile()) throw new Error('Berkas di luar daftar publik: ' + file);
  }
}
const sw = fs.readFileSync('scripts/sw.js', 'utf8');
const hash = crypto.createHash('sha256').update(sw);
fs.rmSync(dest, { recursive: true, force: true });
for (const file of files.sort()) {
  const out = path.join(dest, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const buf = fs.readFileSync(file);
  hash.update(file).update(buf);
  fs.writeFileSync(out, buf);
}
const version = hash.digest('hex').slice(0, 16);
const urls = files.map((file) => '/' + file);
fs.writeFileSync(
  dest + '/sw.js',
  "const CACHE='juragan-v1-" + version + "', FILES=" + JSON.stringify(urls) + ';\n' + sw,
);
console.log('PWA siap · ' + urls.length + ' berkas luring · ' + version);
