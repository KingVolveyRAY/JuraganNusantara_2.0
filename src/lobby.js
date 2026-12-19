'use strict';
const today = () => Progress.period('day').id;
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
    reward = Progress.periods.some((period) => Progress.status(P, period).ready);
  home.style.setProperty('--scene', 'url("' + art('lobby') + '")');
  home.innerHTML =
    '<div class="scenery"></div><div class="ambient">' +
    particles(56) +
    particles(8, 'petal') +
    '</div>' +
    header() +
    img('logo', 'logo', 'Juragan Nusantara') +
    '<nav class="bank leftBank">' +
    menuButton('league', 'cup', 'Ranked') +
    menuButton('chars', 'deer', 'Karakter') +
    menuButton('dice', 'macan', 'Dadu') +
    menuButton('pendants', 'pendant', 'Jimat') +
    '</nav>' +
    '<nav class="bank rightBank">' +
    menuButton('league:board', 'petiemas', 'Peringkat') +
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
        [Data.characters.filter((h) => P.ownedChars[h.id]).length + '/' + Data.characters.length, 'Karakter'],
      ]
        .map(([n, txt]) => '<div><b>' + n + '</b>' + txt + '</div>')
        .join('') +
      '</div><button class="btn gold full" type="submit">Simpan nama</button></form>' +
      btn(
        'sync:open',
        League.linked() ? 'Sinkronisasi · Terhubung' : 'Sinkronisasi progres',
        'full syncButton',
      ),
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
function mixPanel(playing = false) {
  const rows = [
    ['lobbyVolume', 'Lobi', 'Layar Khatulistiwa'],
    ['matchVolume', 'Laga', 'Jejak Pendekar'],
    ['effectVolume', 'Efek suara', 'Dadu, langkah dan jurus'],
  ];
  return (
    '<div class="mixPanel">' +
    rows
      .slice(playing ? 1 : 0)
      .map(
        ([key, label, detail]) =>
          '<label class="mixRow"><span>' +
          label +
          '<small>' +
          detail +
          '</small></span><input data-audio="' +
          key +
          '" type="range" min="0" max="100" value="' +
          P[key] +
          '" aria-label="Volume ' +
          label +
          '"><output>' +
          P[key] +
          '%</output></label>',
      )
      .join('') +
    '</div>'
  );
}
function prefs() {
  pop(
    'prefs',
    'Pengaturan',
    ['music', 'fx', 'reduced']
      .map((k, i) =>
        action(
          'toggle:' + k,
          ['Musik', 'Efek suara', 'Kurangi animasi'][i] +
            '<span class="switch ' +
            (P[k] ? 'on' : '') +
            '"></span>',
          'setting',
        ),
      )
      .join('') +
      mixPanel() +
      '<div class="setting">Kecepatan ' +
      seg([1, 2, 4], P.speed, 'speed', (x) => x + '×') +
      '</div>' +
      '<div class="row">' +
      btn('help', icon('help') + ' Cara main', 'gold') +
      (document.fullscreenEnabled ? btn('expand', icon('expand') + ' Layar penuh') : '') +
      '</div>' +
      btn('sync:open', 'Sinkronisasi profil', 'full syncButton') +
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
    [
      'cup',
      'Liga Nusantara',
      'Aktifkan sinkronisasi dari Profil dan simpan kode pribadimu. Pilih Ranked untuk duel lima ronde melawan pemain lain. Hasil pertandingan masuk ke papan nasional.',
    ],
    [
      'petiemas',
      'Misi dan peti',
      'Buka peti setelah 3, 6 dan 9 misi harian atau mingguan selesai. Misi bulanan memberi hadiah lebih besar. Klaim sebelum pukul 00.00 WIB di akhir periode.',
    ],
    [
      'gacha',
      'Koleksi eksklusif',
      'UR hanya bisa didapat dari gacha. Pilih Karakter, Jimat, Dadu atau Peta untuk mengejar UR tertentu. Karakter, jimat dan peta EX hanya muncul di gacha musiman. Musim berganti setiap awal bulan.',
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
    'Galeri peta',
    '<div class="catalogTop"><b>' +
      Object.keys(P.ownedMaps).length +
      ' / ' +
      Data.maps.length +
      ' peta</b>' +
      wallet() +
      '</div>' +
      '<div class="mapList">' +
      Data.maps
        .map((m) =>
          action(
            'map:' + m.id,
            img(m.art) +
              '<div>' +
              badge(m.rar) +
              '<h3>' +
              m.name +
              '</h3><p>' +
              m.desc +
              '</p><strong>' +
              (P.activeTheme === m.id
                ? 'Sedang dipakai'
                : P.ownedMaps[m.id]
                  ? 'Pakai peta'
                  : m.rar === 'UR'
                    ? 'Hanya di Gacha Peta'
                    : m.rar === 'EX'
                      ? 'Eksklusif · ' +
                        (Data.season().idx === m.season ? 'Gacha musim ini' : 'Musim berikutnya')
                      : fmt(m.buyCoins) + ' koin / ' + m.buyGems + ' berlian') +
              '</strong></div>',
            'mapEntry ' + (m.id === P.activeTheme ? 'active' : ''),
          ),
        )
        .join('') +
      '</div>',
    'wide',
  );
}
function chooseMap(id, cur) {
  const m = mapInfo(id);
  if (!P.ownedMaps[m.id]) {
    if (m.rar === 'UR') return summon('maps');
    if (m.rar === 'EX') {
      if (m.season === Data.season().idx) return summon('season');
      return toast('Peta ini kembali di musim berikutnya.');
    }
    if (!cur)
      return pop(
        'buyMap',
        m.name,
        img(m.art, 'mapDetail') +
          '<p>' +
          m.desc +
          '</p>' +
          wallet() +
          '<p>Buka permanen dengan salah satu mata uang.</p><div class="row prices">' +
          ['coins', 'gems']
            .map((c) =>
              btn('buyMap:' + m.id + ':' + c, img(c) + fmt(c === 'coins' ? m.buyCoins : m.buyGems), 'gold'),
            )
            .join('') +
          '</div>' +
          btn('maps', 'Batal', 'full'),
        'compact account',
      );
    if (!Progress.buyMap(P, id, cur)) return poor(cur);
    sound.landmark();
    toast('Peta terbuka · ' + m.name);
  }
  P.activeTheme = m.id;
  save();
  closePanel();
  renderHome();
}
function mode() {
  const local = !['online', 'ranked'].includes(P.mode);
  pop(
    'mode',
    'Mode permainan',
    seg(
      ['solo', 'friends', 'online', 'ranked'],
      P.mode,
      'modeSet',
      (x) => ({ solo: 'Bot', friends: 'Lokal', online: 'Online', ranked: 'Ranked' })[x],
    ) +
      '<p>' +
      {
        ranked:
          'Duel nasional lima ronde dengan perlengkapan setara. Hasil menentukan poin dan posisi di papan peringkat.',
        solo: 'Hadapi lawan komputer dengan karakter dan strategi berbeda.',
        friends: 'Bermain bergantian di satu perangkat. Ketuk karakter teman untuk menggantinya.',
        online: 'Buat ruang atau masukkan kode dari teman di server yang sama. Ruang mendukung 2–4 pemain.',
      }[P.mode] +
      '</p>' +
      (local ? '<div class="setting">Total pemain' + seg([2, 3, 4], P.count, 'count') + '</div>' : '') +
      (P.mode === 'ranked'
        ? ''
        : '<div class="setting">Ronde' + seg([5, 12, 25], P.limit, 'limit') + '</div>') +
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
      btn(
        'saveMode',
        local ? 'Selesai' : P.mode === 'ranked' ? 'Buka liga' : 'Buka ruang online',
        'gold full',
      ),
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
let periodKey = 'day';
const endTime = (date) =>
  date.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short' }) +
  ' · 00.00 WIB';
function missionList(key = 'day') {
  if (!Progress.periods.includes(key)) return;
  const pos = periodKey === key && panel.dataset.page === 'missions' ? $('.panelBody').scrollTop : 0;
  periodKey = key;
  const { goals, boxes, completed } = Progress.status(P, key);
  const names = ['petiperunggu', 'petiperak', 'petiemas'];
  pop(
    'missions',
    'Misi Juragan',
    '<div class="questTabs">' +
      seg(Progress.periods, key, 'quest', (k) => Progress.titles[Progress.periods.indexOf(k)]) +
      '</div>' +
      '<div class="questHead"><b>' +
      completed +
      ' / 9 selesai</b><small>Reset ' +
      endTime(Progress.period(key).end) +
      '</small></div>' +
      (boxes.length
        ? '<div class="chests">' +
          boxes
            .map((box, i) =>
              action(
                'chest:' + i,
                img(names[i]) +
                  '<b>' +
                  (box.claimed ? 'Sudah dibuka' : box.done ? 'Buka peti' : box.target + ' misi') +
                  '</b>' +
                  reward(...box.reward),
                'chest ' + (box.done && !box.claimed ? 'ready' : ''),
                'Peti ' + box.target + ' misi',
                box.claimed || !box.done,
              ),
            )
            .join('') +
          '</div>'
        : '') +
      goals
        .map(
          (job, i) =>
            '<div class="mission task"><div><h3>' +
            job.title +
            '</h3><progress max="' +
            job.target +
            '" value="' +
            job.count +
            '"></progress>' +
            reward(...job.reward) +
            '</div>' +
            btn(
              'claim:' + i,
              job.claimed ? 'Diambil' : job.done ? 'Ambil' : job.count + ' / ' + job.target,
              'gold',
              job.claimed || !job.done,
            ) +
            '</div>',
        )
        .join('') +
      '<p class="hint">Statistik pertandingan dihitung setelah laga selesai.</p>',
    'questPanel',
  );
  $('.panelBody').scrollTop = pos;
}
function takeQuest(n, kind) {
  const prize = Progress.claim(P, periodKey, kind, n);
  if (!prize) return missionList(periodKey);
  save();
  sound.win();
  renderHome();
  missionList(periodKey);
  if (kind === 'boxes') {
    pop(
      'openChest',
      'Peti terbuka',
      '<div class="center glory">' +
        img(['petiperunggu', 'petiperak', 'petiemas'][n]) +
        reward(...prize) +
        '</div>' +
        btn('quest:' + periodKey, 'Kembali ke misi', 'gold full'),
      'compact',
    );
    sound.landmark();
  } else toast('+' + fmt(prize[0]) + ' koin dan +' + prize[1] + ' berlian');
  burst($('.panel'));
}
function claimGift() {
  if (P.gift === today()) return;
  P.gift = today();
  P.coins += 1500;
  P.gems += 30;
  Progress.add(P, { visits: 1 });
  save();
  renderHome();
  sound.win();
  closePanel();
  toast('+1.500 koin dan +30 berlian');
  burst($('.stand'));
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
    if (o.rar === 'EX')
      foot = btn(
        'drawType:season',
        o.season === Data.season().idx ? 'Gacha musiman' : 'Musim berikutnya',
        'gold full',
        o.season !== Data.season().idx,
      );
    else if (o.rar === 'UR')
      foot = btn('drawType:' + type, img('gacha') + ' Gacha ' + Data.pools[type].name, 'gold full');
    else if (hero || dice)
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
      btn(
        'drawType:' + type,
        img('gacha') + ' Gacha' + (dice ? ' · ' + P.ownedDice.length + '/' + Data.dice.length : ''),
        'small',
      ) +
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
  if (panel.dataset.page !== 'collection' || !['chars', 'dice'].includes(selectedShop)) return;
  if (!Progress.buy(P, selectedShop, selectedItem, cur)) return poor(cur);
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
  const pool = Data.pools[type],
    season = type === 'season',
    event = Data.season(),
    odds = season ? Data.specialRates : Data.rates;
  const pity = season ? (P.pity?.key === event.key ? P.pity.count : 0) : P.urPity?.[type] || 0;
  const arts = season ? [event.hero, event.charm] : pool.art;
  pop(
    'draw',
    season ? event.name : 'Gacha ' + pool.name,
    '<div class="catalogTop summonTop">' +
      seg(Object.keys(Data.pools), type, 'drawType', (x) => Data.pools[x].name) +
      wallet() +
      '</div>' +
      '<div class="banner" style="--bg:url(&quot;' +
      art(season ? event.map.art : 'night') +
      '&quot;)">' +
      particles(25) +
      img(arts[0], 'ally') +
      img(arts[1], 'ally right') +
      img('gacha', 'treasure') +
      '</div>' +
      (season
        ? '<div class="seasonPrize"><b>' +
          badge('EX') +
          ' ' +
          Data.hero[event.hero].name +
          ' · ' +
          Data.charm[event.charm].name +
          ' · ' +
          event.map.name +
          '</b><small>Berakhir ' +
          endTime(event.ends) +
          ' · EX dijamin dalam ' +
          (30 - pity) +
          ' tarikan</small><progress value="' +
          pity +
          '" max="30"></progress></div>'
        : '<div class="seasonPrize"><b>' +
          badge('UR') +
          ' ' +
          (type === 'maps' && P.ownedMaps.malam
            ? 'Teluk Naga sudah dimiliki'
            : 'Dijamin dalam ' + (Data.urLimit - pity) + ' tarikan') +
          '</b><small>' +
          pool.prizes +
          '</small><progress value="' +
          pity +
          '" max="' +
          Data.urLimit +
          '"></progress></div>') +
      '<div class="row moneySelect"><span>Bayar dengan</span>' +
      seg(['coins', 'gems'], currency, 'currency', (x) => (x === 'coins' ? 'Koin' : 'Berlian')) +
      '</div>' +
      '<div class="packs">' +
      [1, 5, 10]
        .map((n) =>
          action(
            'pull:' + n,
            '<small>' +
              { 1: 'Satu tarikan', 5: 'Min. 1 SR+', 10: 'Min. 1 SSR+' }[n] +
              '</small><strong>Gacha ×' +
              n +
              '</strong><span>' +
              (season ? 'EX ' + odds[n][4] : 'UR ' + odds[n][3]) +
              '%</span><div>' +
              img(currency) +
              fmt(Data.price(type, currency, n)) +
              '</div>',
            'pack x' + n + (P[currency] < Data.price(type, currency, n) ? ' shortFunds' : ''),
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
            odds[n].map((v, i) => Data.levels[i] + ' ' + v + '%').join(' · ') +
            '</p>',
        )
        .join('') +
      '<p>Peluang per tarikan sebelum jaminan. Jika belum tercapai, hasil terakhir dinaikkan ke SR untuk ×5 atau SSR untuk ×10. ' +
      (season
        ? 'Hasil EX diundi merata antara tiga hadiah di atas. Tarikan ke-30 tanpa EX pasti memberikan EX. Penghitung dimulai lagi saat mendapat EX atau musim berganti pada awal bulan WIB. Hasil biasa memiliki peluang sama untuk jenis karakter atau jimat. '
        : 'Setiap kategori reguler memiliki penghitung sendiri. Jika belum mendapat UR, tarikan ke-40 dijamin UR. Penghitung kembali ke nol saat mendapat UR dan tetap tersimpan saat musim berganti. ') +
      (type === 'dice'
        ? 'Dadu UR dipilih merata dari yang belum dimiliki sampai ketiganya lengkap. Duplikat dadu SR, SSR dan UR menghasilkan 600, 900 dan 1.800 koin. '
        : '') +
      (season || type === 'maps' ? 'Duplikat peta SR menghasilkan 750 koin, UR atau EX 2.500 koin. ' : '') +
      'Peluang setara untuk setiap item yang tersedia dalam jenis dan tingkat yang sama. Duplikat karakter atau jimat meningkatkan level hingga 3, lalu memberi 500 atau 300 koin.</p></details>',
    'gachaPanel',
  );
  if (season) panel.dataset.season = event.key;
}
function pull(n) {
  if (drawing || panel.dataset.page !== 'draw') return;
  if (drawType === 'season' && panel.dataset.season !== Data.season().key) {
    summon('season');
    return toast('Musim berganti. Lihat hadiah baru sebelum menarik.');
  }
  const results = Data.draw(P, drawType, currency, n);
  if (!results.length)
    return toast(
      'Kurang ' +
        fmt(Data.price(drawType, currency, n) - P[currency]) +
        (currency === 'coins' ? ' koin' : ' berlian') +
        '. Main lagi atau ambil hadiah misi.',
    );
  P.draws += n;
  Progress.add(P, { draws: n });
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
  P.lastPull = null;
  save();
  const items = results
    .map((r, i) => {
      const kind = r.kind || drawType,
        chars = kind === 'chars';
      const item = chars
        ? Data.hero[r.id]
        : kind === 'dice'
          ? Data.die[r.id]
          : kind === 'maps'
            ? mapInfo(r.id)
            : Data.charm[r.id];
      return action(
        'prize:' + kind + ':' + r.id,
        '<div class="prizeArt">' +
          (kind === 'dice'
            ? diePreview(item.id)
            : kind === 'maps'
              ? img(item.art, 'mapPrize')
              : chars
                ? img(item.id)
                : picItem(item.id)) +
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
