'use strict';
// Paket satu berkas. Semua gambar dan font ditanam agar tidak memerlukan CDN.
const fs = require('node:fs'),
  path = require('node:path');
const bytes = (f) => fs.readFileSync(path.join(__dirname, f));
const read = (f) => bytes(f).toString('utf8');
const assets = {};
for (const file of fs.readdirSync(path.join(__dirname, 'assets'))) {
  if (file.endsWith('.webp')) assets[file.slice(0, -5)] = bytes('assets/' + file).toString('base64');
}
const preload = `<script>
window.PACK=Object.create(null);
window.JN_VOICES=${JSON.stringify(Object.fromEntries(fs.readdirSync(path.join(__dirname, 'assets/voices')).map((file) => [file.slice(0, -4), 'data:audio/mpeg;base64,' + bytes('assets/voices/' + file).toString('base64')])))};
window.JN_MATCH='data:audio/mpeg;base64,${bytes('assets/jejak.mp3').toString('base64')}';
window.JN_TRACK='data:audio/mpeg;base64,${bytes('assets/layar.mp3').toString('base64')}';
for(const [name,src] of Object.entries(${JSON.stringify(assets)})){
 const data=Uint8Array.from(atob(src),c=>c.charCodeAt(0));
 window.PACK[name]=URL.createObjectURL(new Blob([data],{type:'image/webp'}));
}
</script>`;
const html = read('index.html')
  .replace(/<link rel="(?:manifest|apple-touch-icon|preload)"[^>]*>/g, '')
  .replace('href="assets/komo.webp"', 'href="data:image/webp;base64,' + assets.komo + '"')
  .replace(
    /<link rel="stylesheet" href="([^"]+)">/g,
    (_, f) =>
      '<style>\n' +
      read(f).replace(
        /url\(\.\.\/(assets\/fonts\/[a-z]+\.woff2)\)/g,
        (_, font) => 'url(data:font/woff2;base64,' + bytes(font).toString('base64') + ')',
      ) +
      '\n</style>',
  )
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + read(f) + '\n</script>')
  .replace('</head>', () => preload + '\n</head>')
  .replace(
    '</body>',
    () =>
      '<!--\n' +
      ['Lilita', 'Nunito']
        .map((x) => read('assets/fonts/OFL-' + x + '.txt'))
        .join('\n')
        .replaceAll('--', '—') +
      '\n-->\n</body>',
  );
const out = process.argv[2] || path.join(__dirname, 'dist', 'Juragan-Nusantara.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('Game luring siap di ' + out);
