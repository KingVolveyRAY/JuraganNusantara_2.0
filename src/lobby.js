'use strict';
const today = () => new Date().toLocaleDateString('sv-SE');
const missions = [
  ['first', 'Petualangan pertama', 'Selesaikan satu pertandingan.', 'played', 1, 1800, 35],
  ['cities', 'Juragan properti', 'Bangun atau rebut 5 properti.', 'builds', 5, 1500, 25],
  ['gacha', 'Pemburu pusaka', 'Tarik gacha 10 kali.', 'draws', 10, 1200, 20],
  ['win', 'Juara Nusantara', 'Menangkan satu pertandingan.', 'wins', 1, 2600, 50],
  ['fleet', 'Saudagar ulung', 'Mainkan 5 pertandingan.', 'played', 5, 3800, 85],
];
function menuButton(id, pic, label, notify = false) {
  return action(
    id,
    img(pic) + '<span>' + label + '</span>' + (notify ? '<i class="alert"></i>' : ''),
    'menuBtn ' + id,
  );
}
function plate() {
  return (
    '<svg class="crest" viewBox="0 0 400 96" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="outer" x2="0" y2="1"><stop stop-color="#fff9a1"/><stop offset=".45" stop-color="#ffd45d"/><stop offset=".55" stop-color="#b9580b"/><stop offset="1" stop-color="#ffcb4b"/></linearGradient><linearGradient id="core" x2="0" y2="1"><stop stop-color="#fff461"/><stop offset=".18" stop-color="#ffce24"/><stop offset=".55" stop-color="#ffa50d"/><stop offset="1" stop-color="#ee6503"/></linearGradient>' +
    '<path id="panelPath" d="M9 45Q26 33 33 15Q46 6 72 6L328 6Q354 6 367 15Q374 33 391 45Q374 57 367 75Q354 84 328 84L72 84Q46 84 33 75Q26 57 9 45Z"/>' +
    '<g id="leaf"><path d="M29 44Q15 31 3 12Q30 18 39 28Q18 19 20 25ZM28 50Q9 58 4 75Q31 69 39 57Q17 70 21 62Z" fill="url(#outer)" stroke="#994013" stroke-width="2"/><path d="M24 30L39 45 24 60 9 45Z" fill="#bf6419" stroke="#fffab3" stroke-width="2"/><path d="M24 35L34 45 24 55 14 45Z" fill="#14cccb" stroke="#11455d" stroke-width="2"/><path d="M24 37L31 44H17Z" fill="#baffff"/></g></defs>' +
    '<use href="#panelPath" y="5" fill="#973311" stroke="#512112" stroke-width="8"/><use href="#panelPath" fill="url(#core)" stroke="#8c3506" stroke-width="8"/><use href="#panelPath" fill="none" stroke="url(#outer)" stroke-width="5"/>' +
    '<path d="M41 25Q55 14 78 14H322Q345 14 359 25" stroke="#fff8ae" stroke-width="3" opacity=".96" fill="none"/><path d="M40 60Q53 70 82 70H318Q347 70 360 60L352 73Q343 79 318 79H82Q57 79 48 73Z" fill="#ec5c05"/>' +
    '<use href="#leaf"/><use href="#leaf" transform="translate(400 0) scale(-1 1)"/></svg>'
  );
}
function header() {
  return (
    '<header class="hud">' +
    action(
      'profile',
      avatar('komo') +
        '<span class="identity"><strong>' +
        esc(P.playerName) +
        icon('pen') +
        '</strong><small>Lv. ' +
        (1 + Math.floor(P.xp / 500)) +
        ' <i><em style="width:' +
        Math.max(4, (P.xp % 500) / 5) +
        '%"></em></i></small></span>',
      'profile',
      'Profil pemain',
    ) +
    '<div class="spacer"></div>' +
    wallet(true) +
    '<button id="muteBtn" aria-label="Suara" title="Suara" class="circle" data-do="mute">' +
    icon(P.quiet ? 'mute' : 'sound') +
    '</button>' +
    circle('prefs', 'gear', 'Pengaturan') +
    '</header>'
  );
}
function chosen() {
  const h = Data.hero[P.selectedChar];
  return (
    '<div class="ringShadow"></div>' +
    action(
      'hero:' + h.id,
      img(h.id, 'figure', h.name) + '<div class="heroFx">' + particles(17) + '</div>',
      'stand ' + h.id,
      'Detail ' + h.name,
    ) +
    '<div class="name"><button data-do="hero:' +
    h.id +
    '">' +
    badge(h.rar) +
    '<strong>' +
    h.name +
    '</strong>' +
    icon('info') +
    '</button></div>'
  );
}
function renderHome() {
  const m = mapInfo(),
    reward = missions.some(([id, , , prop, n]) => P[prop] >= n && !P.claimed.includes(id));
  home.style.setProperty('--scene', 'url("' + art('lobby') + '")');
  home.innerHTML =
    '<div class="scenery"></div><div class="ambient">' +
    particles(56) +
    particles(8, 'petal') +
    '</div>' +
    header() +
    img('logo', 'logo', 'Juragan Nusantara') +
    '<nav class="bank leftBank">' +
    menuButton('chars', 'deer', 'Karakter') +
    menuButton('dice', 'dice', 'Dadu') +
    menuButton('pendants', 'pendant', 'Jimat') +
    '</nav>' +
    '<nav class="bank rightBank">' +
    menuButton('daily', 'gift', 'Hadiah', P.gift !== today()) +
    menuButton('missions', 'quest', 'Misi', reward) +
    menuButton('draw', 'gacha', 'Gacha') +
    '</nav>' +
    '<div class="hero">' +
    chosen() +
    '</div>' +
    circle('prev', 'left', 'Karakter sebelumnya', 'cycle prev') +
    circle('next', 'right', 'Karakter berikutnya', 'cycle next') +
    '<div class="launch">' +
    action(
      'start',
      plate() + '<span>' + icon('play') + (P.resume ? 'LANJUTKAN' : 'MULAI MAIN') + '</span>',
      'primary',
    ) +
    '</div>' +
    action(
      'maps',
      img(m.art, 'mapPic') + '<span><small>PETA</small><b>' + m.name + '</b></span>' + icon('right'),
      'option optMap',
    ) +
    action(
      'mode',
      '<i>' +
        icon('people') +
        '</i><span><small>MODE</small><b>' +
        modes[P.mode] +
        '</b></span>' +
        icon('right'),
      'option optMode',
    );
  if (P.resume) home.insertAdjacentHTML('beforeend', action('new', 'Main baru', 'newGame'));
}
function cycleHero(dir) {
  const ids = Data.characters.map((x) => x.id).filter((id) => P.ownedChars[id]);
  P.selectedChar = ids[(ids.indexOf(P.selectedChar) + dir + ids.length) % ids.length];
  save();
  $('.hero', home).innerHTML = chosen();
}
function profile() {
  pop(
    'profile',
    'Profil Juragan',
    '<div class="center profilePic">' +
      avatar('komo') +
      '<p>Level ' +
      (1 + Math.floor(P.xp / 500)) +
      ' · ' +
      (P.xp % 500) +
      ' / 500 XP</p></div><form id="nickname"><label>Nama pemain<input class="text" id="nicknameInput" maxlength="16" required autocomplete="off" value="' +
      esc(P.playerName) +
      '"></label><div class="stats">' +
      [
        [P.played, 'Laga'],
        [P.wins, 'Menang'],
        [Data.characters.filter((h) => P.ownedChars[h.id]).length + '/19', 'Karakter'],
      ]
        .map(([n, txt]) => '<div><b>' + n + '</b>' + txt + '</div>')
        .join('') +
      '</div><button class="btn gold full" type="submit">Simpan nama</button></form>',
    'compact',
  );
  $('#nickname').onsubmit = (e) => {
    e.preventDefault();
    P.playerName = $('#nicknameInput').value.trim() || 'Juragan';
    save();
    renderHome();
    closePanel();
    toast('Nama disimpan');
  };
}
function prefs() {
  pop(
    'prefs',
    'Pengaturan',
    ['music', 'fx', 'reduced']
      .map((k, i) =>
        action(
          'toggle:' + k,
          ['Musik gamelan', 'Efek suara', 'Kurangi animasi'][i] +
            '<span class="switch ' +
            (P[k] ? 'on' : '') +
            '"></span>',
          'setting',
        ),
      )
      .join('') +
      '<div class="setting">Kecepatan ' +
      seg([1, 2, 4], P.speed, 'speed', (x) => x + '×') +
      '</div>' +
      '<div class="row">' +
      btn('help', icon('help') + ' Cara main', 'gold') +
      (document.fullscreenEnabled ? btn('expand', icon('expand') + ' Layar penuh') : '') +
      '</div>' +
      (mobileApp ? mobileApp.settings() : '') +
      '<p class="hint">Progres tersimpan di perangkat ini.</p>',
    'compact',
  );
}
function rules() {
  const info = [
    [
      'cup',
      'Cara menang',
      'Raih nilai aset tertinggi saat ronde berakhir. Aset adalah uang tunai dan nilai properti. Jika seri, kas lalu nomor giliran menentukan pemenang.',
    ],
    [
      'island',
      'Kemenangan langsung',
      'Beli ketiga wisata, lengkapi tiga kelompok warna, kuasai semua properti di satu sisi, atau buat semua lawan bangkrut.',
    ],
    [
      'cards',
      'Urutan dan dadu',
      'Pilih kartu tertutup. Nomor 1 jalan dulu. Ketuk Lempar atau tahan untuk membidik rentang angka. Ganjil dan Genap bisa dipakai tiga kali. Kembar memberi giliran lagi. Tiga kali kembar berturut-turut mengirimmu ke Gili.',
    ],
    [
      'villa',
      'Investasi',
      'Beli kapling, vila, atau hotel. Mampir lagi untuk meningkatkan hingga landmark yang kebal akuisisi. Lengkapi warna untuk menggandakan sewa. Kas kurang? Jual properti seharga 75% nilainya.',
    ],
    [
      'bolt',
      'Kemampuan',
      'Kemampuan bawaan bekerja otomatis. Gunakan jurus aktif sebelum melempar. Jurus siap lagi setelah tiga giliran, kecuali Terbang yang hanya sekali. Tiap bintang tambahan memberi modal 50 ribu.',
    ],
    [
      'ship',
      'Petak khusus',
      'Pelabuhan memberimu pilihan tujuan di giliran berikutnya. Di Gili, bayar tebusan, pakai surat jalan atau tunggu kembar hingga tiga giliran. Festival melipatgandakan sewa, maksimal 8×.',
    ],
    [
      'dragon',
      'Naga laut',
      'Saat naga muncul, ketuk sebelum melempar dadu untuk mengambil bonus. Ketuk petak mana pun untuk melihat harga dan pemiliknya.',
    ],
  ];
  pop(
    'help',
    'Cara main',
    info
      .map(
        ([pic, h, desc]) =>
          '<div class="detail">' + img(pic) + '<div><h3>' + h + '</h3><p>' + desc + '</p></div></div>',
      )
      .join('') + btn('close', 'Mengerti', 'gold full'),
  );
}
function seg(values, selected, id, label = (x) => x) {
  return (
    '<div class="seg">' +
    values.map((x) => action(id + ':' + x, label(x), x === selected ? 'active' : '')).join('') +
    '</div>'
  );
}
function maps() {
  pop(
    'maps',
    'Pilih peta',
    '<div class="mapList">' +
      Data.maps
        .map((m) =>
          action(
            'map:' + m.id,
            img(m.art) +
              '<div><h3>' +
              m.name +
              '</h3><p>' +
              m.desc +
              '</p></div>' +
              (m.id === P.activeTheme ? icon('check') : ''),
            'mapEntry ' + (m.id === P.activeTheme ? 'active' : ''),
          ),
        )
        .join('') +
      '</div>',
    'wide',
  );
}
function mode() {
  const local = P.mode !== 'online';
  pop(
    'mode',
    'Mode permainan',
    seg(['solo', 'friends', 'online'], P.mode, 'modeSet', (x) => modes[x]) +
      '<p>' +
      {
        solo: 'Hadapi lawan komputer dengan karakter dan strategi berbeda.',
        friends: 'Bermain bergantian di satu perangkat. Ketuk karakter teman untuk menggantinya.',
        online: 'Buat ruang atau masukkan kode dari teman di server yang sama. Ruang mendukung 2–4 pemain.',
      }[P.mode] +
      '</p>' +
      (local ? '<div class="setting">Total pemain' + seg([2, 3, 4], P.count, 'count') + '</div>' : '') +
      '<div class="setting">Ronde' +
      seg([5, 12, 25], P.limit, 'limit') +
      '</div>' +
      (P.mode === 'friends'
        ? '<div class="friends">' +
          P.friends
            .slice(0, P.count - 1)
            .map((id, i) =>
              action(
                'friend:' + i,
                avatar(id) + 'Pemain ' + (i + 2) + '<small>' + Data.hero[id].name + '</small>',
              ),
            )
            .join('') +
          '</div>'
        : '') +
      btn('saveMode', local ? 'Selesai' : 'Buka ruang online', 'gold full'),
    'compact',
  );
}
function reward(coins, gems) {
  return '<span class="loot">' + img('coins') + fmt(coins) + img('gems') + fmt(gems) + '</span>';
}
function daily() {
  const done = P.gift === today();
  pop(
    'daily',
    'Hadiah harian',
    '<div class="center"><div class="glory">' +
      img('gift') +
      '</div><h3>' +
      (done ? 'Sampai besok, Juragan!' : 'Bekal petualangan hari ini') +
      '</h3>' +
      reward(1500, 30) +
      '<p>Satu hadiah setiap hari di perangkat ini.</p></div>' +
      btn('gift', done ? 'Sudah diambil' : 'Ambil hadiah', 'gold full', done),
    'compact',
  );
}
function missionList() {
  pop(
    'missions',
    'Misi Juragan',
    missions
      .map(([id, h, desc, key, n, c, g]) => {
        const got = P.claimed.includes(id),
          a = Math.min(n, P[key]);
        return (
          '<div class="mission"><div><h3>' +
          h +
          '</h3><p>' +
          desc +
          '</p>' +
          reward(c, g) +
          '</div>' +
          btn('claim:' + id, got ? 'Diambil' : a >= n ? 'Ambil' : a + ' / ' + n, 'gold', got || a < n) +
          '</div>'
        );
      })
      .join(''),
  );
}
function claimGift(id) {
  let c = 1500,
    g = 30;
  if (!id) {
    if (P.gift === today()) return;
    P.gift = today();
  } else {
    const m = missions.find((x) => x[0] === id);
    if (!m || P.claimed.includes(id) || P[m[3]] < m[4]) return;
    c = m[5];
    g = m[6];
    P.claimed.push(id);
  }
  P.coins += c;
  P.gems += g;
  save();
  renderHome();
  sound.win();
  if (id) missionList();
  else closePanel();
  toast('+' + fmt(c) + ' koin dan +' + g + ' berlian');
  burst(id ? $('.panel') : $('.stand'));
}
let selectedShop = 'chars',
  selectedItem,
  drawType = 'chars',
  currency = 'coins',
  drawing = null,
  skipTimer = 0;
function collection(type, focus) {
  selectedShop = type;
  const hero = type === 'chars',
    dice = type === 'dice',
    all = hero ? Data.characters : dice ? Data.dice : Data.pendants;
  selectedItem = focus || (hero ? P.selectedChar : dice ? P.selectedDice : P.equippedPendants[0] || 'payung');
  const owned = (id) => (hero ? P.ownedChars[id] : dice ? +P.ownedDice.includes(id) : P.pendants[id]);
  const active = (id) =>
    hero ? id === P.selectedChar : dice ? id === P.selectedDice : P.equippedPendants.includes(id);
  const image = (id) => (dice ? diePreview(id) : hero ? img(id) : picItem(id));
  const o = all.find((x) => x.id === selectedItem),
    level = owned(o.id) || 0,
    isSel = active(o.id);
  let foot = '';
  if (!level) {
    if (hero || dice)
      foot =
        '<div class="row prices">' +
        ['coins', 'gems']
          .map((c) => btn('buy:' + c, img(c) + fmt(o[c === 'coins' ? 'buyCoins' : 'buyGems']), 'gold'))
          .join('') +
        '</div>';
    else foot = btn('drawType:pendants', 'Gacha jimat', 'gold full');
  } else if (!hero && !dice) {
    foot = btn('equip', isSel ? 'Lepas jimat' : 'Pasang jimat', 'full ' + (isSel ? '' : 'gold'));
  } else foot = btn('equip', isSel ? icon('check') + ' Dipakai' : 'Pakai', 'gold full', isSel);
  const s = hero ? Engine.skill(o.id) : null;
  const old = panel.dataset.page === 'collection' ? $('.catalog')?.scrollTop || 0 : 0;
  pop(
    'collection',
    hero ? 'Karakter' : dice ? 'Dadu' : 'Jimat',
    '<div class="catalogTop">' +
      (dice
        ? '<b>' + P.ownedDice.length + ' / 5 dadu</b>'
        : btn('drawType:' + type, img('gacha') + ' Gacha', 'small')) +
      wallet() +
      '</div>' +
      '<div class="shop"><div class="catalog ' +
      type +
      '">' +
      all
        .map((x) =>
          action(
            'select:' + x.id,
            '<div class="catalogArt">' +
              image(x.id) +
              '</div><div class="label">' +
              x.name +
              '</div>' +
              badge(x.rar) +
              (active(x.id)
                ? '<i class="worn">' + icon('check') + '</i>'
                : !owned(x.id)
                  ? '<i class="locked">' + icon('lock') + '</i>'
                  : ''),
            'item ' + (selectedItem === x.id ? 'selected ' : '') + x.rar,
            x.name,
          ),
        )
        .join('') +
      '</div>' +
      '<div class="inspect"><div class="showArt ' +
      type +
      '">' +
      image(o.id) +
      '</div><h3>' +
      badge(o.rar) +
      ' ' +
      o.name +
      '</h3>' +
      (hero
        ? '<small>' +
          o.region +
          '</small>' +
          (level ? stars(level) : '') +
          '<p><b>' +
          o.skill +
          '</b> • ' +
          o.perk +
          '</p><p><b>' +
          s.name +
          '</b> • ' +
          s.desc +
          '</p>'
        : dice
          ? '<p>' + o.perk + '</p>'
          : '<small>' +
            (level ? 'Lv. ' + level : 'Belum dimiliki') +
            ' · Terpasang ' +
            P.equippedPendants.length +
            '/3</small><p>' +
            o.desc(Math.max(level, 1)) +
            '</p>') +
      '<div class="foot">' +
      foot +
      '</div></div></div>',
    'wide shopPanel',
  );
  $('.catalog').scrollTop = old;
  if (!old && focus) $('.catalog .selected')?.scrollIntoView({ block: 'nearest' });
}
function purchase(cur) {
  const hero = selectedShop === 'chars',
    o = (hero ? Data.hero : Data.die)[selectedItem],
    cost = cur === 'coins' ? o.buyCoins : o.buyGems;
  if (!o || !cost || (hero ? P.ownedChars[o.id] : P.ownedDice.includes(o.id))) return;
  if (P[cur] < cost) return poor(cur);
  P[cur] -= cost;
  if (hero) P.ownedChars[o.id] = 1;
  else P.ownedDice.push(o.id);
  equip();
  sound.landmark();
}
function equip() {
  const id = selectedItem;
  if (selectedShop === 'chars' && P.ownedChars[id]) P.selectedChar = id;
  else if (selectedShop === 'dice' && P.ownedDice.includes(id)) P.selectedDice = id;
  else if (selectedShop === 'pendants' && P.pendants[id]) {
    if (P.equippedPendants.includes(id)) P.equippedPendants = P.equippedPendants.filter((x) => x !== id);
    else if (P.equippedPendants.length >= 3) return toast('Lepas satu jimat dulu. Maksimal tiga jimat.');
    else P.equippedPendants.push(id);
    save();
    collection('pendants', id);
    return;
  } else return;
  save();
  renderHome();
  closePanel();
  toast((Data.hero[id] || Data.die[id]).name + ' siap dimainkan!');
}
function poor(cur) {
  sound.pay();
  toast((cur === 'coins' ? 'Koin' : 'Berlian') + ' belum cukup. Coba ambil hadiah atau selesaikan misi.');
}
function summon(type = drawType) {
  drawType = type;
  const chars = type === 'chars';
  pop(
    'draw',
    'Gacha Pusaka',
    '<div class="catalogTop">' +
      seg(['chars', 'pendants'], type, 'drawType', (x) => (x === 'chars' ? 'Karakter' : 'Jimat')) +
      wallet() +
      '</div>' +
      '<div class="banner" style="--bg:url(&quot;' +
      art('night') +
      '&quot;)">' +
      particles(25) +
      img(chars ? 'barong' : 'cincin_garuda', 'ally') +
      img(chars ? 'hanoman' : 'mask', 'ally right') +
      img('gacha', 'treasure') +
      '</div>' +
      '<div class="row moneySelect"><span>Bayar dengan</span>' +
      seg(['coins', 'gems'], currency, 'currency', (x) => (x === 'coins' ? 'Koin' : 'Berlian')) +
      '</div>' +
      '<div class="packs">' +
      [1, 5, 10]
        .map((n) =>
          action(
            'pull:' + n,
            '<small>' +
              { 1: 'Satu tarikan', 5: 'Min. 1 SR+', 10: 'Min. 1 SSR' }[n] +
              '</small><strong>Gacha ×' +
              n +
              '</strong><span>SSR ' +
              Data.rates[n][2] +
              '%</span><div>' +
              img(currency) +
              fmt(Data.price(type, currency, n)) +
              '</div>',
            'pack x' + n,
          ),
        )
        .join('') +
      '</div>' +
      '<details class="odds"><summary>Peluang dan aturan duplikat</summary>' +
      [1, 5, 10]
        .map(
          (n) =>
            '<p>×' +
            n +
            ' &nbsp; ' +
            Data.rates[n].map((v, i) => ['R', 'SR', 'SSR'][i] + ' ' + v + '%').join(' · ') +
            '</p>',
        )
        .join('') +
      '<p>Peluang berlaku per tarikan. Jika jaminan belum tercapai, hasil terakhir menjadi SR atau lebih tinggi untuk ×5 dan SSR untuk ×10. Setiap item dalam tingkat yang sama punya peluang setara. Duplikat menaikkan tingkat sampai 3, lalu ditukar dengan ' +
      (chars ? '500' : '300') +
      ' koin. Semua mata uang diperoleh di game.</p></details>',
    'gachaPanel',
  );
}
function pull(n) {
  if (drawing || panel.dataset.page !== 'draw') return;
  const results = Data.draw(P, drawType, currency, n);
  if (!results.length) return poor(currency);
  P.draws += n;
  P.lastPull = { type: drawType, results };
  save();
  renderHome();
  drawing = results;
  panel.dataset.page = 'opening';
  panel.innerHTML =
    '<div class="openFx" style="--bg:url(&quot;' +
    art('night') +
    '&quot;)"><div class="light"></div>' +
    particles(80) +
    '<div class="magic">' +
    img('gacha') +
    '</div><h2>Membuka pusaka…</h2>' +
    btn('skipGacha', 'Lewati ' + icon('right'), 'skipGacha') +
    '</div>';
  sound.power();
  burst($('.magic'), 38);
  skipTimer = setTimeout(() => showPull(false), P.reduced ? 320 : 2400);
}
function showPull(skip) {
  if (!drawing) return;
  clearTimeout(skipTimer);
  const results = drawing;
  drawing = null;
  const chars = drawType === 'chars';
  P.lastPull = null;
  save();
  const items = results
    .map((r, i) => {
      const item = chars ? Data.hero[r.id] : Data.charm[r.id];
      return action(
        'prize:' + r.id,
        '<div class="prizeArt">' +
          (chars ? img(item.id) : picItem(item.id)) +
          '</div>' +
          badge(r.rar) +
          '<b>' +
          item.name +
          '</b><small>' +
          (r.refund
            ? '+' + r.refund + ' koin'
            : r.isNew
              ? 'Baru!'
              : (chars ? 'Bintang ' : 'Lv. ') + r.level) +
          '</small>',
        'prize ' + item.rar,
      );
    })
    .join('');
  pop(
    'prizes',
    'Hasil gacha',
    '<div class="prizes n' +
      results.length +
      ' ' +
      (skip ? 'noDelay' : '') +
      '">' +
      items +
      '</div><div class="row">' +
      btn('drawType:' + drawType, 'Kembali ke gacha') +
      btn('close', 'Selesai', 'gold') +
      '</div>',
    'wide',
  );
  $$('.prize').forEach((el, i) => (el.style.animationDelay = (skip ? 0 : i * 0.13) + 's'));
  sound.landmark();
  if (!skip) burst($('.panel'), 26);
}
