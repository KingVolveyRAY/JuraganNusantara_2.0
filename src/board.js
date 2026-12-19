'use strict';
const colors = ['#12c6e7', '#ed5669', '#9e73f6', '#f4972b'];
const prizeCoin = [1600, 850, 450, 180],
  prizeGem = [30, 12, 6, 0];
let game = null,
  online = null,
  localMode = 'solo',
  seat = 0,
  busy = false,
  run = 0,
  parity = null,
  gauge = null,
  flat = false,
  paused = false;
const myTurn = () => game && !game.p.bot && (!online || game.active === seat);
const playerName = (id) => esc(game.players[id].name);
const human = () => ({
  hero: P.selectedChar,
  name: P.playerName,
  dice: P.selectedDice,
  items: Object.fromEntries(P.equippedPendants.map((id) => [id, P.pendants[id]])),
  star: P.ownedChars[P.selectedChar] || 1,
});
const mapImg = () => art(mapInfo(game.map).art);
const labelTile = (t) =>
  ({
    Rangkasbitung: 'Rangkas',
    Yogyakarta: 'Yogya',
    Palembang: 'Palembang',
    Banyuwangi: 'Banyuwangi',
    Balikpapan: 'Balikpapan',
    'GILI TERASING': 'Gili Terasing',
    PELABUHAN: 'Pelabuhan',
    FESTIVAL: 'Festival',
  })[t.name] || t.name;
const currentMap = () => mapInfo(game.map);

function startGame(fresh = false) {
  if (P.resume && !fresh) {
    const { mode, state } = P.resume;
    return enterGame(Engine.Game.restore(state), mode);
  }
  if (P.mode === 'ranked') return League.action('hub');
  if (P.mode === 'online') return rooms.open();
  const bots = Data.shuffle(Data.characters.filter((x) => x.id !== P.selectedChar));
  const seats = [human()];
  for (let i = 0; i < P.count - 1; i++) {
    const bot = P.mode === 'solo',
      h = bot ? bots[i].id : P.friends[i],
      dice = bot ? Data.randomItem(Data.dice).id : P.selectedDice;
    seats.push({
      bot,
      name: bot ? Data.hero[h].name : 'Pemain ' + (i + 2),
      hero: h,
      dice,
      star: bot ? 1 : P.ownedChars[h] || 1,
      items: bot ? { [Data.randomItem(Data.pendants).id]: 1 } : human().items,
    });
  }
  return enterGame(new Engine.Game(seats, P.activeTheme, P.limit), P.mode);
}
async function enterGame(g, mode, net = null) {
  const token = ++run;
  game = g;
  localMode = mode;
  online = net;
  seat = net?.seat ?? 0;
  parity = null;
  busy = true;
  paused = false;
  closePanel();
  shroud.hidden = true;
  home.hidden = true;
  home.innerHTML = '';
  board.hidden = false;
  sound.setScene('match');
  sound.buy();
  const started = intro(game.map);
  for (const id of ['crouch', 'winhero', ...game.players.map((p) => 'jump_' + p.hero)]) {
    const sprite = new Image();
    sprite.src = art(id);
  }
  mountBoard();
  persist();
  await started;
  if (token === run) {
    busy = false;
    refresh();
  }
}
function persist() {
  if (!online && game) {
    P.resume = game.phase === 'end' ? null : { state: game.state(), mode: localMode };
    save();
  }
}
function leaveGame() {
  sound.setScene('lobby');
  ++run;
  loadToken++;
  cancelGauge();
  paused = false;
  busy = false;
  if (online?.ranked) League.stop();
  else if (online) rooms.leave();
  closePanel();
  loading.hidden = true;
  shroud.hidden = true;
  shroud.innerHTML = '';
  game = null;
  online = null;
  seat = 0;
  board.hidden = true;
  board.innerHTML = '';
  home.hidden = false;
  renderHome();
}
function pauseMenu() {
  if (!game) return;
  cancelGauge();
  paused = true;
  pop(
    'pause',
    online ? 'Opsi bermain' : 'Permainan dijeda',
    '<p class="center">' +
      currentMap().name +
      ' · Ronde ' +
      game.round +
      ' / ' +
      game.limit +
      '</p>' +
      btn('close', 'Kembali bermain', 'gold full') +
      mixPanel(true) +
      '<div class="setting">Kecepatan ' +
      seg([1, 2, 4], P.speed, 'speed', (x) => x + '×') +
      '</div>' +
      '<div class="row">' +
      btn('mute', icon(P.quiet ? 'mute' : 'sound') + (P.quiet ? 'Nyalakan' : 'Bisukan')) +
      btn('help', icon('help') + ' Aturan') +
      '</div>' +
      '<p class="hint">' +
      (online?.ranked
        ? 'Waktu tetap berjalan. Keluar dari duel berarti menyerah.'
        : online
          ? 'Laga online tetap berjalan. Jika keluar, bot akan menggantikanmu.'
          : 'Laga otomatis tersimpan di perangkat ini.') +
      '</p>' +
      btn(
        online?.ranked ? 'league:forfeit' : 'leave',
        icon('home') + (online?.ranked ? 'Menyerah' : online ? 'Keluar dari ruang' : 'Simpan dan ke lobi'),
        'full',
      ) +
      (!online
        ? '<div class="center" style="margin-top:1.2em">' +
          action('surrender', 'Hentikan pertandingan', 'dangerText') +
          '</div>'
        : ''),
    'compact',
  );
}
function mountBoard() {
  const m = currentMap();
  board.dataset.map = m.id;
  board.style.setProperty('--mapbg', 'url("' + mapImg() + '")');
  const birds = Array.from({ length: 4 }, (_, i) => '<i class="bird" style="--i:' + i + '"></i>').join('');
  board.innerHTML =
    '<header class="boardHud">' +
    circle('pause', 'pause', 'Menu permainan') +
    '<div class="arena">' +
    img('map') +
    '<span>' +
    m.name +
    '<small>' +
    modes[localMode] +
    '</small></span></div>' +
    '<div class="round"></div><div class="spacer"></div>' +
    circle('journal', 'journal', 'Catatan permainan') +
    circle('cam', 'camera', 'Ganti sudut pandang') +
    action('speedNext', P.speed + '×', 'circle speed', 'Kecepatan') +
    circle('help', 'help', 'Cara main') +
    '</header>' +
    '<div class="playArea"><div class="stage"><div class="surface ' +
    (flat ? 'flat' : '') +
    '"><div class="sea"><div class="glints">' +
    particles(45) +
    '</div><div class="seaShine"></div><div class="ship">' +
    img('ship') +
    '</div>' +
    birds +
    (m.id === 'pagi' ? '<div class="smoke"><i></i><i></i><i></i></div>' : '') +
    '<div id="monster"></div></div><div id="tiles"></div><div id="pawns"></div></div><div class="cinema"></div><div class="boardNote"></div></div>' +
    '<aside><div id="scores"></div><div id="journal"></div><div id="controls"></div></aside></div>';
  drawTiles();
  drawPawns();
  scoreboard();
}
function tileIcon(t) {
  return (
    { travel: 'ship', festival: 'gift', jail: 'island', start: 'flag' }[t.kind] ||
    { chance: 'cards', tax: 'coins', tourism: 'island' }[t.type]
  );
}
function building(t) {
  return t.type === 'tourism' ? 'island' : ['flag', 'villa', 'hotel', 'temple'][t.level];
}
const posCss = (t) => 'left:' + (t.c - 1) * 12.5 + '%;top:' + (t.r - 1) * 12.5 + '%';
function drawTiles() {
  const picking = myTurn() && ['flight', 'festival'].includes(game.phase) && !busy;
  const legal = picking ? game.targets() : [];
  $('#tiles').innerHTML = game.tiles
    .map((t) => {
      const owned = t.owner != null,
        image = owned ? building(t) : tileIcon(t),
        group = Data.groups[t.group] || '#c4a35b';
      const active = game.phase !== 'deal' && game.p.pos === t.id;
      const classes = [
        t.type,
        t.kind || '',
        owned ? 'owned' : '',
        legal.includes(t.id) ? 'eligible' : '',
        active ? 'here' : '',
        t.name.length >= 10 ? 'long' : '',
      ].join(' ');
      const val = t.cost ? '<small>' + short(owned ? game.rent(t, null) : t.cost) + '</small>' : '';
      return (
        '<button data-do="tile:' +
        t.id +
        '" class="tile ' +
        classes +
        '" style="' +
        posCss(t) +
        ';--group:' +
        group +
        ';--owner:' +
        (colors[t.owner] || 'transparent') +
        '" aria-label="' +
        esc(t.name) +
        '">' +
        (t.group ? '<i class="stripe"></i>' : '') +
        (image ? img(image, 'tokenArt') : '') +
        '<strong>' +
        labelTile(t) +
        '</strong>' +
        val +
        (owned
          ? '<em>' + (t.mult > 1 ? '×' + t.mult : 'P' + (game.order.indexOf(t.owner) + 1)) + '</em>'
          : '') +
        '</button>'
      );
    })
    .join('');
}
function drawPawns() {
  $('#pawns').innerHTML = game.players
    .map((p, i) => {
      if (p.out) return '';
      const at = game.tiles[p.pos],
        group = game.players.filter((x) => !x.out && x.pos === p.pos),
        num = group.indexOf(p);
      const dx = (num - (group.length - 1) / 2) * Math.min(3.7, 12 / group.length);
      return (
        '<div class="pawn ' +
        (game.active === i ? 'current' : '') +
        '" id="pawn' +
        i +
        '" style="left:' +
        ((at.c - 0.5) * 12.5 + dx) +
        '%;top:' +
        (at.r - 0.42) * 12.5 +
        '%;--pc:' +
        colors[i] +
        ';--delay:' +
        i * -0.5 +
        's;--multi:' +
        (group.length > 1 ? 0.7 : 1) +
        '"><div class="jumper">' +
        img(p.hero) +
        '<i>' +
        (game.order.indexOf(i) + 1 || '•') +
        '</i></div></div>'
      );
    })
    .join('');
}
function scoreboard() {
  const g = game;
  $('.round').innerHTML = '<b>Ronde ' + g.round + '</b> / ' + g.limit;
  $('#scores').innerHTML = g.players
    .map(
      (p) =>
        '<button class="score ' +
        (g.active === p.id ? 'current' : '') +
        (p.out ? ' out' : '') +
        '" style="--pc:' +
        colors[p.id] +
        '" data-do="player:' +
        p.id +
        '">' +
        avatar(p.hero) +
        '<div><strong>' +
        playerName(p.id) +
        '</strong><small>' +
        (p.out ? 'Bangkrut' : rp(p.cash)) +
        '</small></div><div class="propCount">' +
        img('villa') +
        g.holdings(p).length +
        '</div><i>' +
        (p.id + 1) +
        '</i></button>',
    )
    .join('');
  $$('#scores .score').forEach((el, i) => {
    el.style.order = g.order.indexOf(i);
    el.querySelector('i').textContent = g.order.indexOf(i) + 1 || '•';
  });
  $('#journal').innerHTML =
    '<button data-do="journal" class="logTitle">Catatan ' +
    icon('right') +
    '</button>' +
    g.log.slice(0, 4).map(logRow).join('');
}
function logRow(e) {
  return '<p><b style="color:' + colors[e.p] + '">' + playerName(e.p) + '</b> ' + esc(e.text) + '</p>';
}
function journal() {
  pop(
    'journal',
    'Catatan laga',
    '<div class="journal">' +
      (game.log.length
        ? game.log.map((e) => '<div><small>R' + e.round + '</small>' + logRow(e) + '</div>').join('')
        : 'Belum ada giliran.') +
      '</div>',
  );
}
function playerInfo(i) {
  const p = game.players[i],
    h = Data.hero[p.hero],
    s = Engine.skill(h.id),
    lots = game.holdings(p);
  pop(
    'player',
    playerName(i),
    '<div class="detail">' +
      avatar(p.hero) +
      '<div><h3>' +
      h.name +
      ' ' +
      badge(h.rar) +
      '</h3><p>' +
      h.perk +
      '</p><p><b>' +
      s.name +
      '</b> • ' +
      s.desc +
      '</p></div></div>' +
      '<div class="detail">' +
      diePreview(p.dice) +
      '<div><h3>' +
      Data.die[p.dice].name +
      '</h3><p>' +
      Data.die[p.dice].perk +
      '</p></div></div>' +
      '<p>Jimat • ' +
      (Object.keys(p.items)
        .map((id) => Data.charm[id].name + ' Lv.' + p.items[id])
        .join(', ') || 'Tidak ada') +
      '</p><p>Kas ' +
      rp(p.cash) +
      ' · Total aset ' +
      rp(game.score(p)) +
      '</p><p>Properti • ' +
      (lots.map((t) => t.name).join(', ') || 'Belum ada') +
      '</p>',
    'compact',
  );
}
function tileInfo(i) {
  const t = game.tiles[i],
    owned = t.owner != null;
  if (!busy && myTurn() && ['flight', 'festival'].includes(game.phase) && game.targets().includes(i))
    return sendAction('tile', i);
  if (busy || game.phase === 'deal') return;
  const text = t.cost
    ? (t.type === 'tourism'
        ? 'Miliki tiga wisata untuk langsung menang.'
        : Data.regions[t.group].name + ' · ' + t.lmName) +
      (owned
        ? '<p>Pemilik • ' +
          playerName(t.owner) +
          '<br>Tingkat • ' +
          (t.type === 'tourism' ? 'Wisata' : Engine.lvName[t.level]) +
          '<br>Sewa dasar saat ini • ' +
          rp(game.rent(t, null)) +
          '</p>'
        : '<p>Harga dasar • ' + rp(t.cost) + '</p>')
    : {
        start: 'Lewati untuk memperoleh gaji. ' + currentMap().desc,
        travel: 'Pilih petak tujuan saat giliran berikutnya.',
        jail: 'Bayar tebusan, gunakan surat jalan atau lempar kembar untuk bebas.',
        festival: 'Tingkatkan sewa salah satu propertimu.',
      }[t.kind] ||
      (t.type === 'tax'
        ? 'Bayar 45 ribu per properti, minimal 90 ribu.'
        : 'Dapatkan satu kartu acak dengan kejutan baik atau buruk.');
  pop(
    'tile',
    t.name,
    '<div class="detail">' +
      img(owned ? building(t) : tileIcon(t) || 'villa') +
      '<div>' +
      text +
      '</div></div>' +
      btn('close', 'Kembali', 'gold full'),
    'compact',
  );
}
function dealUI() {
  const g = game;
  shroud.hidden = false;
  shroud.className = 'dealing';
  shroud.innerHTML =
    circle('pause', 'pause', 'Opsi permainan', 'dealMenu') +
    '<div class="dealView"><h1>Pilih kartu giliran</h1><p>' +
    (g.phase === 'deal'
      ? myTurn()
        ? localMode === 'friends'
          ? playerName(g.active) + ', pilih satu kartu'
          : 'Nomor 1 jalan lebih dulu'
        : playerName(g.active) + ' sedang memilih…'
      : 'Urutan bermain sudah ditentukan') +
    '</p><div class="hand" style="--seats:' +
    g.players.length +
    '">' +
    g.players
      .map((_, i) => {
        const p = g.players[g.drawn[i]];
        return action(
          'card:' + i,
          '<div class="paper"><div class="backCard"><i></i>' +
            img('bolt') +
            '</div><div class="frontCard">' +
            (p
              ? '<span>' +
                (g.order.indexOf(p.id) + 1) +
                '</span>' +
                avatar(p.hero) +
                '<strong>' +
                playerName(p.id) +
                '</strong>'
              : '') +
            '</div></div>',
          'orderCard ' + (p ? 'revealed' : ''),
          'Kartu ' + (i + 1),
          !!p || !myTurn(),
        );
      })
      .join('') +
    '</div><div class="orderSlots"></div></div>';
}
function showOrder() {
  const g = game;
  $('.dealView p').textContent = 'Urutan bermain sudah ditentukan';
  $('.orderSlots').innerHTML = g.order
    .map((id, i) => '<span>' + (i + 1) + '. ' + playerName(id) + '</span>')
    .join('');
}
function controls() {
  const g = game,
    p = g.p,
    s = Engine.skill(p.hero);
  const ready = myTurn() && g.phase === 'roll' && !busy;
  const allowed = ready && !p.jail && !p.target && !p.shield && !p.tide && p.cooldown === 0;
  const skillText = p.target
    ? 'Bidik ' + p.target
    : p.shield
      ? 'Terlindung'
      : p.tide
        ? 'Arus aktif'
        : p.cooldown > 100
          ? 'Terpakai'
          : p.cooldown
            ? p.cooldown + ' giliran'
            : s.name;
  const event = g.dragon && p.lastDragon !== g.round;
  $('#monster').innerHTML = event
    ? action(
        'dragon',
        img('dragon') + (ready ? '<span>Ambil bonus!</span>' : ''),
        'dragon',
        'Ambil bonus naga',
        !ready,
      )
    : '';
  const picking = ['flight', 'festival'].includes(g.phase);
  const turn = ready ? 'Giliranmu' : myTurn() ? 'Giliran ' + playerName(p.id) : playerName(p.id) + ' bermain';
  const headline = localMode === 'friends' ? 'Giliran ' + playerName(p.id) : turn;
  $('#controls').innerHTML =
    '<div class="turnText" style="--pc:' +
    colors[p.id] +
    '">' +
    headline +
    '</div>' +
    (ready
      ? '<div class="abilityRow">' +
        action(
          'power',
          img('bolt') + '<span><small>Jurus</small>' + skillText + '</span>',
          'ability',
          s.name + ' • ' + s.desc,
          !allowed,
        ) +
        action(
          'parity',
          '<span><small>Sisa ' +
            p.odds +
            ' kali</small>' +
            (parity == null ? 'Bebas' : parity ? 'Ganjil' : 'Genap') +
            '</span>',
          'parity ' + (parity == null ? '' : 'selected'),
          'Pilih ganjil atau genap',
          p.odds <= 0 || !!p.target,
        ) +
        '</div>' +
        '<div class="gauge">' +
        Engine.ranges.map(([a, b]) => '<span>' + a + '–' + b + '</span>').join('') +
        '<i></i></div>' +
        action(
          'roll',
          img(Data.die[p.dice].rar === 'UR' ? p.dice : 'dice') + 'Lempar dadu',
          'throw',
          'Lempar dadu',
        ) +
        '<div class="rollTip">' +
        (p.jail
          ? 'Cari dadu kembar untuk bebas'
          : p.target
            ? 'Pasti maju ' + p.target + ' langkah'
            : 'Ketuk atau tahan untuk membidik') +
        '</div>'
      : '<div class="waiting">' +
        diePreview(p.dice) +
        '<span>' +
        (picking && myTurn()
          ? 'Pilih petak bersinar'
          : myTurn()
            ? 'Tentukan pilihanmu'
            : p.bot
              ? 'Lawan sedang bermain…'
              : 'Menunggu pemain…') +
        '</span></div>');
  if (ready) bindRoll();
  $('.boardNote').innerHTML =
    picking && myTurn()
      ? '<strong>' +
        (g.phase === 'flight' ? 'Pilih tujuan perjalanan' : 'Pilih properti untuk festival') +
        '</strong>'
      : '';
}
function choiceBox(title, content, cls = '') {
  shroud.className = '';
  shroud.hidden = false;
  shroud.innerHTML =
    '<section class="panel compact ' +
    cls +
    '"><div class="panelTitle"><h2>' +
    esc(title) +
    '</h2></div><div class="panelBody">' +
    content +
    '</div></section>';
}
function promptChoice() {
  const g = game,
    p = g.p,
    t = g.tile;
  shroud.className = '';
  shroud.innerHTML = '';
  shroud.hidden = true;
  if (!myTurn()) return;
  const whose = localMode === 'friends' ? '<p class="center">' + playerName(g.active) + '</p>' : '';
  switch (g.phase) {
    case 'build':
      choiceBox(
        (t.owner === null ? 'Beli ' : 'Bangun di ') + t.name,
        whose +
          '<div class="funds"><span>Kas tersedia</span><b>' +
          rp(p.cash) +
          '</b></div>' +
          g
            .builds()
            .map((b) =>
              action(
                'build:' + b.lv,
                img(building({ ...t, level: b.lv })) +
                  '<span><strong>' +
                  (b.lv === 3 ? t.lmName : b.title) +
                  '</strong><small>Sewa ' +
                  rp(b.income) +
                  '</small></span><b>' +
                  rp(b.cost) +
                  '</b>',
                'buildOpt',
                '',
                p.cash < b.cost,
              ),
            )
            .join('') +
          btn('skip', 'Lewati', 'full'),
        'buildPanel',
      );
      break;
    case 'take':
      choiceBox(
        'Akuisisi ' + t.name,
        whose +
          '<p>Kamu sudah membayar sewa. Ambil alih properti milik ' +
          playerName(t.owner) +
          '?</p><p>Sisa kas • ' +
          rp(p.cash) +
          '</p><div class="row">' +
          btn('skip', 'Lewati') +
          btn('take', 'Beli ' + rp(g.takeover(t)), 'gold') +
          '</div>',
      );
      break;
    case 'jail':
      choiceBox(
        'Gili Terasing',
        whose +
          '<div class="detail">' +
          img('island') +
          '<p>Sisa ' +
          p.jail +
          ' giliran. Kamu bisa mencoba lemparan kembar untuk lolos.</p></div><div class="row">' +
          btn('jail:roll', 'Coba kembar', 'gold') +
          btn('jail:pay', 'Bayar ' + rp(Data.bail), '', p.cash < Data.bail) +
          (p.free ? btn('jail:free', 'Pakai surat jalan') : '') +
          '</div>',
      );
      break;
    case 'aim':
      choiceBox(
        'Kompas',
        whose +
          '<p class="center">Pilih jumlah langkah untuk lemparan ini.</p><div class="targets">' +
          Array.from({ length: 11 }, (_, i) => {
            const dest = g.tiles[(p.pos + i + 2) % 28];
            return action(
              'target:' + (i + 2),
              '<b>' + (i + 2) + '</b><small>' + labelTile(dest) + '</small>',
              'target',
            );
          }).join('') +
          '</div>',
      );
      break;
    case 'fate': {
      const c = Data.cards.find((x) => x.id === g.fate);
      choiceBox(
        'Kartu Takdir',
        whose +
          '<div class="center"><div class="glory">' +
          img('cards') +
          '</div><h3>' +
          c.title +
          '</h3><p>' +
          c.desc +
          '</p></div>' +
          btn('fate', 'Terapkan', 'gold full'),
      );
      break;
    }
    case 'sell':
      choiceBox(
        'Jual properti',
        whose +
          '<p>Butuh tambahan ' +
          rp(g.debt.amount - p.cash) +
          ' untuk membayar tagihan. Pilih aset yang ingin dijual.</p>' +
          g
            .holdings()
            .map(
              (x) =>
                '<label class="setting"><input type="checkbox" class="sell" value="' +
                x.id +
                '">' +
                x.name +
                '<b>+' +
                rp(g.sellValue(x)) +
                '</b></label>',
            )
            .join('') +
          btn('sell', 'Jual', 'gold full', true),
      );
      shroud.onchange = () => {
        const sum = $$('.sell:checked').reduce((a, x) => a + g.sellValue(g.tiles[+x.value]), 0);
        const button = $('[data-do=sell]');
        button.disabled = sum + p.cash < g.debt.amount;
        button.textContent = 'Jual • ' + rp(sum);
      };
      break;
  }
}
const pace = (ms, bot = false) =>
  P.reduced ? Math.min(ms, 80) : Math.round(ms / (P.speed * (bot ? 1.45 : 1)));
async function waitGame(ms, token) {
  await need(ms);
  while (paused && token === run && !online) await need(80);
  return token === run;
}
function refresh() {
  if (!game || busy) return;
  if (game.phase === 'end') return finishScreen();
  if (!online && localMode === 'solo' && game.players[seat].out) {
    while (game.phase !== 'end') game.act(...game.auto());
    return finishScreen();
  }
  const g = game,
    token = run;
  if (g.phase === 'deal') {
    if (!$('.dealView')) dealUI();
    else {
      $$('.orderCard').forEach((b, i) => (b.disabled = !myTurn() || g.drawn[i] != null));
      $('.dealView p').textContent = myTurn()
        ? localMode === 'friends'
          ? playerName(g.active) + ', pilih satu kartu'
          : 'Nomor 1 jalan lebih dulu'
        : playerName(g.active) + ' sedang memilih…';
    }
  } else {
    drawTiles();
    drawPawns();
    scoreboard();
    controls();
    promptChoice();
  }
  if (g.p.bot && !online) {
    const seq = g.seq;
    waitGame(pace(g.phase === 'deal' ? 370 : g.phase === 'roll' ? 460 : 240), token).then((ok) => {
      if (ok && game.seq === seq && !busy) {
        const [cmd, val] = game.auto();
        sendAction(cmd, val, true);
      }
    });
  }
}
async function sendAction(cmd, val, auto = false) {
  if (!game || busy || (!auto && !myTurn()) || paused) return;
  cancelGauge();
  busy = true;
  if (online) {
    if (online.ranked) await League.move(cmd, val);
    else await rooms.move(cmd, val);
    return;
  }
  const events = game.act(cmd, val);
  if (!events) {
    busy = false;
    refresh();
    return;
  }
  persist();
  await animateActions(events);
}
async function animateActions(events) {
  const token = run;
  busy = true;
  if (events[0]?.type !== 'card') {
    shroud.hidden = true;
    shroud.innerHTML = '';
    shroud.onchange = null;
    shroud.className = '';
    const roll = $('[data-do=roll]');
    if (roll) roll.disabled = true;
    if (events.some((x) => x.type === 'dice')) parity = null;
  }
  for (const e of events) {
    if (!(await waitGame(0, token))) return;
    const p = game.players[e.p],
      bot = p.bot,
      speed = (ms) => pace(ms, bot);
    const stage = $('.cinema');
    if (e.type === 'card') {
      const b = $$('.orderCard')[e.slot];
      if (!b) continue;
      $$('.orderCard').forEach((x) => (x.disabled = true));
      $('.frontCard', b).innerHTML =
        '<span>' + e.rank + '</span>' + avatar(p.hero) + '<strong>' + playerName(p.id) + '</strong>';
      b.classList.add('revealed');
      sound.coin();
      await need(pace(500));
      if (token !== run) return;
      if (game.phase !== 'deal') {
        showOrder();
        sound.win();
        await need(Math.max(600, pace(1600)));
      }
    } else if (e.type === 'dice') {
      await rollFx(e, stage, speed);
    } else if (e.type === 'move') {
      await hop(e, speed, token);
    } else if (e.type === 'power') {
      sound.power();
      stage.innerHTML =
        '<div class="beam"><div class="beamFx">' +
        particles(16) +
        '</div>' +
        img('jump_' + p.hero) +
        '<div><small>JURUS AKTIF</small><h2>' +
        esc(e.title) +
        '</h2><p>' +
        esc(e.detail) +
        '</p></div></div>';
      burst(stage, 28);
      await need(speed(1330));
      stage.innerHTML = '';
    } else if (e.type === 'money') {
      if (e.n > 0) sound.coin();
      else sound.pay();
      const pawn = $('#pawn' + e.p);
      if (pawn) {
        const tag = document.createElement('div');
        tag.className = 'amount ' + (e.n < 0 ? 'minus' : '');
        tag.textContent = (e.n < 0 ? '−' : '+') + short(Math.abs(e.n));
        pawn.append(tag);
        tag.animate(
          [
            { opacity: 0, translate: '0 6px' },
            { opacity: 1, offset: 0.15 },
            { opacity: 1, offset: 0.72 },
            { opacity: 0, translate: '0 -25px' },
          ],
          { duration: speed(870), fill: 'forwards' },
        );
      }
      await need(speed(540));
    } else if (e.type === 'build') {
      drawTiles();
      sound.buy();
      const tile = $('[data-do="tile:' + e.pos + '"]');
      if (tile) {
        tile.classList.add('built');
        burst(tile, 18);
      }
      await need(speed(580));
    } else if (e.type === 'notice') {
      $('.boardNote').innerHTML = '<strong>' + esc(e.text) + '</strong>';
      await need(speed(1080));
    }
  }
  if (token !== run) return;
  busy = false;
  refresh();
}
async function hop(e, speed, token) {
  const pawn = $('#pawn' + e.p);
  if (!pawn) return;
  const jump = $('.jumper', pawn),
    sprite = $('img', jump),
    hero = game.players[e.p].hero;
  if (hero === 'gatotkaca' && !P.reduced) {
    sprite.src = art('crouch');
    if (!(await waitGame(speed(135), token))) return;
  }
  sprite.src = art('jump_' + hero);
  pawn.classList.add('moving');
  const count = e.fly ? 1 : (e.to - e.from + 28) % 28;
  for (let i = 1; i <= count; i++) {
    if (token !== run) return;
    const pos = e.fly ? e.to : (e.from + i) % 28,
      t = game.tiles[pos],
      ms = speed(e.fly ? 770 : 178);
    const src = game.tiles[e.fly ? e.from : (pos + 27) % 28],
      right = t.c > src.c;
    const facesRight = [
      'kancil',
      'buto',
      'garuda',
      'nyai',
      'hanoman',
      'komo',
      'timun',
      'barong',
      'srikandi',
      'pocong',
      'cindelaras',
      'mandalika',
      'cenderawasih',
      'saweri',
    ].includes(hero);
    sprite.style.transform = right !== facesRight && t.c !== src.c ? 'scaleX(-1)' : '';
    if (!P.reduced) {
      const glow = document.createElement('i');
      glow.className = 'wake';
      pawn.append(glow);
      glow.animate(
        [
          { opacity: 0.9, scale: 1 },
          { opacity: 0, scale: 1.7 },
        ],
        { duration: ms * 1.2 },
      ).onfinish = () => glow.remove();
    }
    const tile = $('[data-do="tile:' + pos + '"]');
    tile?.classList.add('step');
    sound.hop();
    const target = { left: (t.c - 0.5) * 12.5 + '%', top: (t.r - 0.42) * 12.5 + '%' };
    pawn.animate([{ left: pawn.style.left, top: pawn.style.top }, target], {
      duration: ms,
      easing: 'linear',
    });
    Object.assign(pawn.style, target);
    jump.animate(
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(' + (e.fly ? '-130%' : '-47%') + ') rotate(8deg)' },
        { transform: 'translateY(0)' },
      ],
      { duration: ms, easing: 'ease-in-out' },
    );
    if (!(await waitGame(ms, token))) return;
    tile?.classList.remove('step');
  }
  sprite.style.transform = '';
  if (hero === 'gatotkaca' && !P.reduced) {
    sprite.src = art('crouch');
    if (!(await waitGame(speed(110), token))) return;
  }
  sprite.src = art(hero);
  pawn.classList.remove('moving');
}
// Geometri bidang atas mengikuti perspektif tiap figur. Mata dadu diisi dari hasil server.
function animalResult(id, n, idx) {
  const [w, h, path, cx, cy, dx, dy, ax, ay, base, shade, pip] = {
    macan: [
      388,
      355,
      'M52 72 Q27 44 88 26 Q120 12 190 8 Q241 5 265 24 L308 62 Q329 84 281 91 L155 115 Q131 119 109 107Z',
      185,
      59,
      54,
      -9,
      26,
      23,
      '#ffcb41',
      '#ed780c',
      '#371708',
    ],
    komodo: [
      384,
      350,
      'M47 55 Q44 40 80 26 L158 9 Q217 2 248 17 L298 50 Q313 69 291 79 L174 108 Q142 117 118 105 L56 70Z',
      171,
      55,
      55,
      -10,
      27,
      21,
      '#14b97b',
      '#036335',
      '#ffce50',
    ],
    singa: [
      391,
      351,
      'M39 59 Q31 42 71 26 L159 10 Q206 0 241 16 L289 44 Q296 56 274 63 L218 68 L178 95 Q159 105 124 98 L56 69Z',
      158,
      52,
      50,
      -10,
      24,
      18,
      '#fffce3',
      '#ffce8f',
      '#c61a13',
    ],
  }[id];
  const dots = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n];
  const mark = 'mark' + idx;
  const mask =
    '<svg viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '"><defs><linearGradient x2="0%" y2="100%" id="' +
    mark +
    '"><stop stop-color="' +
    base +
    '"/><stop offset="100%" stop-color="' +
    shade +
    '"/></linearGradient></defs><path d="' +
    path +
    '" fill="url(#' +
    mark +
    ')" stroke="#f0b54b" stroke-width="3"/>' +
    dots
      .map((v) => {
        const a = (v % 3) - 1,
          b = Math.floor(v / 3) - 1,
          x = cx + dx * a + ax * b,
          y = cy + dy * a + ay * b;
        return (
          '<ellipse cx="' +
          x +
          '" cy="' +
          y +
          '" rx="14" ry="8" fill="' +
          pip +
          '" stroke="#70320f" stroke-width="2"/><ellipse cx="' +
          (x - 3) +
          '" cy="' +
          (y - 3) +
          '" rx="6" ry="2.5" fill="#fffb"/>'
        );
      })
      .join('') +
    '</svg>';
  return '<div class="landedDie" aria-label="' + n + '">' + img(id) + mask + '</div>';
}

async function rollFx(e, stage, speed) {
  const skin = e.skin,
    theme = Data.die[skin];
  const rot = [
    '',
    'rotateY(0deg)',
    'rotateY(-90deg)',
    'rotateX(-90deg)',
    'rotateX(90deg)',
    'rotateY(90deg)',
    'rotateY(180deg)',
  ];
  const palette = {
    macan: ['#ffa330', '#fff090', '#d73e13'],
    komodo: ['#11fcbf', '#d3f875', '#0eb77d'],
    singa: ['#ff4939', '#ffdc78', '#fff7da'],
    jati: ['#e3ae69', '#fff', '#995329'],
    mendung: ['#9be5ff', '#fafbff', '#4f82ec'],
    zamrud: ['#4fffbe', '#08ced7', '#b8ffc7'],
    majapahit: ['#ffbd0c', '#fff383', '#ff9823'],
    pusaka: ['#de71ef', '#9d8aff', '#fff0a4'],
  }[skin];
  stage.innerHTML =
    '<div class="cast ' +
    skin +
    '" style="--glow:' +
    palette[0] +
    '"><div class="trail">' +
    particles(19, 'mote') +
    '</div><div class="diepic">' +
    dieFaces(skin) +
    '</div><div class="diepic">' +
    dieFaces(skin) +
    '</div><div class="sum">' +
    e.steps +
    ' langkah' +
    (e.d1 === e.d2 ? ' · Kembar!' : '') +
    '</div></div>';
  sound.dice();
  const boxes = $$('.cast .cube', stage);
  const special = theme.rar === 'UR';
  if (special)
    boxes.forEach((cube, i) => {
      cube.classList.add('beast3d');
      const sides = Array.from(cube.children),
        n = (i ? e.d2 : e.d1) - 1;
      // Mata yang benar menghadap ke atas sebelum figur mendarat.
      [sides[2].innerHTML, sides[n].innerHTML] = [sides[n].innerHTML, sides[2].innerHTML];
      sides[0].innerHTML = img(skin, 'sigil');
    });
  const duration = speed(special ? 920 : 730);
  boxes.forEach((cube, i) => {
    const direction = i === 1 ? -1 : 1;
    const final = special
      ? 'rotateX(-25deg) rotateY(26deg)'
      : 'rotateX(-10deg) rotateY(' + direction * 13 + 'deg) ' + rot[i ? e.d2 : e.d1];
    cube.animate(
      [
        { transform: 'translate3d(' + direction * 180 + '%,-70%,20px) rotateX(0deg) rotateY(0deg)' },
        {
          transform: 'translate3d(' + direction * 60 + '%,62%,70px) rotateX(264deg) rotateY(-130deg)',
          offset: 0.38,
        },
        { transform: 'translate3d(0,-35%,40px) rotateX(450deg) rotateY(162deg)', offset: 0.68 },
        { transform: 'translate3d(0,0,0) rotateX(720deg) rotateY(360deg) ' + final },
      ],
      { duration, easing: 'ease-out', fill: 'forwards' },
    );
  });
  await need(duration);
  if (!stage.isConnected) return;
  if (e.d1 === e.d2) sound.double();
  else sound.hop();
  if (special)
    boxes.forEach((cube, i) => {
      const value = i ? e.d2 : e.d1;
      cube.parentElement.innerHTML = animalResult(skin, value, i);
    });
  const sum = $('.sum', stage);
  if (special && sum) sum.textContent = e.d1 + ' + ' + e.d2 + ' · ' + sum.textContent;
  if (sum) sum.classList.add('shown');
  burst(stage, 29, palette);
  await need(speed(special ? 1180 : 660));
  stage.innerHTML = '';
}
function bindRoll() {
  const el = $('[data-do=roll]');
  el.onpointerdown = (e) => {
    if (e.button !== 0 || busy || gauge) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    startGauge();
  };
  el.onpointerup = (e) => {
    if (gauge) {
      e.preventDefault();
      releaseGauge();
    }
  };
  el.onpointercancel = cancelGauge;
  el.oncontextmenu = (e) => e.preventDefault();
  el.onclick = (e) => {
    if (e.detail === 0 && !busy && !gauge) sendAction('roll', { zone: -1, oe: parity });
  };
}
function startGauge() {
  if (gauge || busy || !myTurn() || game.phase !== 'roll' || paused) return;
  const time = performance.now();
  gauge = { time, zone: -1, raf: null };
  sound.click();
  const track = $('.gauge'),
    needle = $('i', track);
  function tick(now) {
    if (!gauge) return;
    const pos = 1 - Math.abs((((now - time) / 1050) % 2) - 1);
    gauge.zone = Math.min(4, Math.floor(pos * 5));
    needle.style.left = pos * 100 + '%';
    track.classList.add('inUse');
    $$('span', track).forEach((x, i) => x.classList.toggle('hit', i === gauge.zone));
    gauge.raf = requestAnimationFrame(tick);
  }
  gauge.raf = requestAnimationFrame(tick);
}
function cancelGauge() {
  if (gauge) {
    cancelAnimationFrame(gauge.raf);
    gauge = null;
  }
  $('.gauge')?.classList.remove('inUse');
  $$('.hit').forEach((x) => x.classList.remove('hit'));
}
function releaseGauge() {
  if (!gauge) return;
  const zone = performance.now() - gauge.time < 180 ? -1 : gauge.zone;
  cancelGauge();
  sendAction('roll', { zone, oe: parity });
}
function finishScreen() {
  const { ranking, reason } = game.result,
    rank = ranking.indexOf(seat),
    p = game.players[seat];
  if (!game.paid) {
    game.paid = true;
    if (!online) P.resume = null;
    Progress.add(P, {
      played: 1,
      builds: p.builds,
      rolls: p.rolls,
      skills: p.skills || 0,
      laps: p.lap,
      dragons: p.dragons || 0,
      wins: rank === 0 ? 1 : 0,
    });
    P.played++;
    P.builds += p.builds;
    P.xp += rank === 0 ? 250 : 100;
    if (rank === 0) {
      P.wins++;
      sound.win();
    } else sound.lose();
    P.coins += prizeCoin[rank];
    P.gems += prizeGem[rank];
    save();
  }
  shroud.className = '';
  shroud.hidden = false;
  shroud.innerHTML =
    '<section class="panel compact result"><div class="panelBody"><div class="center">' +
    img(game.players[ranking[0]].hero === 'gatotkaca' ? 'winhero' : 'jump_' + game.players[ranking[0]].hero) +
    '<h2>' +
    (rank === 0 && localMode !== 'friends' ? 'Kamu juara!' : playerName(ranking[0]) + ' menang!') +
    '</h2><p>' +
    reason +
    '</p></div>' +
    ranking
      .map(
        (id, i) =>
          '<div class="standing"><b>' +
          (i + 1) +
          '</b>' +
          avatar(game.players[id].hero) +
          '<strong>' +
          playerName(id) +
          '</strong><span>' +
          (game.players[id].out ? 'Bangkrut' : rp(game.score(game.players[id]))) +
          '</span></div>',
      )
      .join('') +
    (online?.ranked
      ? '<p class="rankResult">Ranked · ' + (online.delta > 0 ? '+' : '') + online.delta + ' poin liga</p>'
      : '') +
    '<div class="row rewards">Hadiahmu ' +
    reward(prizeCoin[rank], prizeGem[rank]) +
    '</div><div class="row">' +
    btn('leave', 'Ke lobi') +
    (!online ? btn('rematch', 'Main lagi', 'gold') : '') +
    '</div></div></section>';
  if (rank === 0) burst($('.result'), 45);
}
