'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const room = require('./api/room.js');
const health = require('./api/health.js');
const league = require('./api/league.js');
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.mp3': 'audio/mpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain',
  '.webmanifest': 'application/manifest+json',
};
function serve(req, res) {
  const url = req.url.split('?')[0];
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (url === '/api/room') return room(req, res);
  if (url === '/api/health') return health(req, res);
  if (url === '/api/league') return league(req, res);
  const rel = url === '/' ? 'index.html' : url.slice(1);
  if (
    !['GET', 'HEAD'].includes(req.method) ||
    !/^(assets\/(?:layar|jejak|voices\/[a-z]+)\.mp3|index\.html|sw\.js|manifest\.webmanifest|icons\/[a-z0-9-]+\.png|src\/[a-z-]+\.(css|js)|assets\/[a-z_]+\.webp|assets\/fonts\/[A-Za-z-]+\.(woff2|txt))$/.test(
      rel,
    )
  ) {
    res.writeHead(404);
    return res.end();
  }
  fs.readFile(path.join(__dirname, 'public', rel), (err, buf) => {
    if (err) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(rel)], 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}
module.exports = { serve };
if (require.main === module) {
  for (const file of ['.env.local', '.env']) if (fs.existsSync(file)) process.loadEnvFile(file);
  if (!fs.existsSync('public/sw.js')) require('./scripts/build.cjs');
  const port = Number(process.env.PORT || 3000);
  http.createServer(serve).listen(port, process.env.HOST || '0.0.0.0', () => {
    console.log(
      'Juragan Nusantara berjalan di port ' +
        port +
        ' · ' +
        (process.env.DATABASE_URL ? 'Postgres' : 'memori lokal'),
    );
  });
}
