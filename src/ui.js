'use strict';
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (x) =>
  String(x).replace(
    /[<>&"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const fmt = (n) => n.toLocaleString('id-ID');
const rp = Engine.rp;
const short = (n) =>
  n >= 1e6 ? String(+(n / 1e6).toFixed(2)).replace('.', ',') + ' jt' : Math.round(n / 1000) + ' rb';
const art = (name) => {
  if (
    /^jump_(jabar|sawit|kayu|kerja|situs|jendral|sekretaris|genderuwo|wewe|tuyul|banaspati|kuyang|athena|hades|poseidon|zeus|pahit|hijau|kebo|katak|bidara|sri|blorong|antaboga)$/.test(
      name,
    )
  )
    name = name.slice(5);
  return window.PACK?.[name] || new URL('assets/' + name + '.webp', document.baseURI).href;
};
const img = (name, cls = '', alt = '') =>
  '<img draggable="false" class="' + cls + '" alt="' + esc(alt) + '" src="' + art(name) + '">';
const need = (ms) => new Promise((ok) => setTimeout(ok, ms));
const panel = $('#overlay'),
  home = $('#home'),
  board = $('#match'),
  loading = $('#loading'),
  shroud = $('#shroud');
const icons = {
  chat: '<path d="M8 18H6a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-5l-6 4z"/><path d="M7 10.5h.1m4.9 0h.1m4.9 0h.1"/>',
  send: '<path d="M3 3l19 9-19 9 3-9zM6 12h15"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4"/>',
  micOff:
    '<path d="m2 2 20 20M9 5a3 3 0 0 1 6 0v6m-6-2v2a3 3 0 0 0 3 3M5 10v1a7 7 0 0 0 11 6m3-4v-3M12 18v4"/>',
  listen:
    '<path d="M3 15v-4a9 9 0 0 1 18 0v4"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/>',
  hangup: '<path d="M2 15c0-8 20-8 20 0l-4 2-2-4H8l-2 4z"/>',
  right: '<path d="m8 4 8 8-8 8"/>',
  left: '<path d="m16 4-8 8 8 8"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  pen: '<path d="m14 5 5 5M4 15l-1 6 6-1L21 8c2-2-3-7-5-5Z"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4 3c-1 0-1 1-1 2m0 3h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 8h.01M12 12v5"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  check: '<path d="m4 12 5 6L21 5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v1"/>',
  sound:
    '<path fill="currentColor" stroke="none" d="M1 7h5l7-6v22l-7-6H1Z"/><path d="M16 8q3 4 0 8m3-12q7 8 0 16"/>',
  mute: '<path fill="currentColor" stroke="none" d="M1 7h5l7-6v22l-7-6H1Z"/><path d="m17 9 5 6m0-6-5 6"/>',
  gear: '<path fill="currentColor" fill-rule="evenodd" stroke="none" d="M9.5 1h5l.7 2.6 2.1 1.2 2.7-.7 2.5 4.2-2 2v3.4l2 2-2.5 4.2-2.7-.7-2.1 1.2-.7 2.6h-5l-.7-2.6-2.1-1.2-2.7.7-2.5-4.2 2-2v-3.4l-2-2L4 4.1l2.7.7 2.1-1.2ZM8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2c0-7 14-7 14 0v2Zm14-17c5 0 5 8 0 8m2 2q5 1 4 7"/>',
  home: '<path d="M2 10 12 2l10 8m-17 0v11h5v-6h4v6h5V10"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.1m4 4h.1m4 4h.1"/>',
  play: '<path d="M6 3.8v16.4q0 2 2 1l13-8q1.8-1.2 0-2.4l-13-8q-2-1-2 1Z" fill="currentColor" stroke="none"/>',
  pause: '<path stroke-width="5" d="M7 5v14M17 5v14"/>',
  star: '<path d="m12 1 3.3 6.9L23 9l-5.6 5.4 1.4 7.6-6.8-3.6L5.2 22l1.4-7.6L1 9l7.7-1.1Z" stroke="none" fill="currentColor"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  expand: '<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
};
const icon = (key) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
  icons[key] +
  '</svg>';
const action = (name, html, cls = '', title = '', disabled = false) =>
  '<button type="button" data-do="' +
  esc(name) +
  '" class="' +
  cls +
  '" ' +
  (title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : '') +
  (disabled ? ' disabled' : '') +
  '>' +
  html +
  '</button>';
const circle = (name, symbol, label, cls = '') => action(name, icon(symbol), 'circle ' + cls, label);
const btn = (name, html, cls = '', disabled = false) => action(name, html, 'btn ' + cls, '', disabled);
const picItem = (id) => img(id === 'barong' ? 'mask' : id);
const badge = (rar) => '<span class="rar ' + rar + '">' + rar + '</span>';
const avatar = (id, cls = '') => '<span class="avatar av-' + id + ' ' + cls + '">' + img(id) + '</span>';
const stars = (n) =>
  '<span class="stars" aria-label="' +
  n +
  ' bintang">' +
  [1, 2, 3].map((x) => '<i class="' + (n >= x ? 'lit' : '') + '">' + icon('star') + '</i>').join('') +
  '</span>';
const pop = (id, name, body, options = '') => {
  panel.hidden = false;
  panel.dataset.page = id;
  panel.innerHTML =
    '<section role="dialog" aria-label="' +
    esc(name) +
    '" aria-modal="true" class="panel ' +
    options +
    '"><div class="panelTitle"><h2>' +
    name +
    '</h2>' +
    circle('close', 'close', 'Tutup', 'close') +
    '</div><div class="panelBody">' +
    body +
    '</div></section>';
};
function closePanel() {
  panel.hidden = true;
  panel.innerHTML = '';
  panel.dataset.page = '';
}
function toast(text, ms = 2400) {
  clearTimeout(toast.timer);
  const el = $('#message');
  el.textContent = text;
  el.hidden = false;
  toast.timer = setTimeout(() => (el.hidden = true), ms);
}
const Storage = {
  read(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  },
  write(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      toast('Penyimpanan diblokir. Progres hanya bertahan di sesi ini.');
      return false;
    }
  },
};
const saveKey = 'juragan-nusantara-3',
  legacy = Storage.read('juragan_nusantara_pusaka_v2') || {},
  prev = Storage.read(saveKey);
const defaultState = {
  playerName: 'Juragan',
  coins: 3000,
  gems: 40,
  wins: 0,
  played: 0,
  builds: 0,
  draws: 0,
  xp: 0,
  claimed: [],
  gift: '',
  selectedChar: 'gatotkaca',
  selectedDice: 'jati',
  ownedMaps: { pagi: 1 },
  activeTheme: 'pagi',
  count: 3,
  mode: 'solo',
  ownedChars: { gatotkaca: 1, kancil: 1, nyai: 1, komo: 1 },
  ownedDice: ['jati', 'mendung'],
  pendants: {},
  equippedPendants: [],
  music: true,
  lobbyVolume: 24,
  matchVolume: 18,
  effectVolume: 85,
  fx: true,
  speed: 1,
  quiet: false,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  resume: null,
  friends: ['kancil', 'nyai', 'komo', 'gatotkaca', 'kancil'],
};
const P = { ...defaultState, ...(prev || legacy) };
P.friends = defaultState.friends.map((id, i) => (Data.hero[P.friends?.[i]] ? P.friends[i] : id));
for (const key of ['lobbyVolume', 'matchVolume', 'effectVolume'])
  if (!Number.isInteger(P[key]) || P[key] < 0 || P[key] > 100) P[key] = defaultState[key];
P.ownedChars = { ...defaultState.ownedChars, ...P.ownedChars };
P.ownedDice = [...new Set([...defaultState.ownedDice, ...P.ownedDice])];
if (!prev && legacy.ownedChars) {
  P.coins += 10500;
  P.gems += 210;
}
if (!Data.hero[P.selectedChar] || !P.ownedChars[P.selectedChar]) P.selectedChar = 'gatotkaca';
if (!Data.die[P.selectedDice]) P.selectedDice = 'jati';
if (!P.ownedMaps[P.activeTheme]) P.activeTheme = 'pagi';
let afterSave = () => {};
const save = () => {
  Storage.write(saveKey, P);
  afterSave();
};

const mapInfo = (id = P.activeTheme) => Data.maps.find((m) => m.id === id) || Data.maps[0];
const modes = { solo: 'Lawan Bot', friends: 'Main Lokal', online: 'Ruang Online', ranked: 'Ranked' };
function soundPrefs() {
  document.body.classList.toggle('reduced', P.reduced);
  sound.settings(P);
  if ($('#muteBtn')) $('#muteBtn').innerHTML = icon(P.quiet ? 'mute' : 'sound');
}
function walletAmount(n) {
  if (n < 1000000) return fmt(n);
  if (n >= 1000000000) return '1 M';
  return fmt(Math.floor(n / 100000) / 10) + ' jt';
}
function wallet(plus = false) {
  return (
    '<div class="wallet">' +
    ['coins', 'gems']
      .map((c) =>
        action(
          'earn',
          img(c) + '<span>' + walletAmount(P[c]) + '</span>' + (plus ? '<b>' + icon('plus') + '</b>' : ''),
          'balance',
          'Dapatkan ' + (c === 'coins' ? 'koin' : 'berlian') + ' · Saldo ' + fmt(P[c]),
        ),
      )
      .join('') +
    '</div>'
  );
}
function particles(n, cls = 'spark') {
  return Array.from(
    { length: n },
    () =>
      '<i class="' +
      cls +
      '" style="--x:' +
      Math.random() * 98 +
      '%;--y:' +
      Math.random() * 93 +
      '%;--s:' +
      (3 + Math.random() * 7) +
      'px;--t:' +
      (2 + Math.random() * 4) +
      's;--d:' +
      -Math.random() * 6 +
      's;--a:' +
      Math.round(Math.random() * 360) +
      'deg"></i>',
  ).join('');
}
function burst(el, n = 24, colors = ['#ffdb58', '#fff9bc', '#fff']) {
  if (P.reduced || !el) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'),
      theta = (i / n) * Math.PI * 2,
      l = (0.38 + Math.random() * 0.62) * Math.min(innerWidth * 0.36, 235);
    p.className = 'fleck';
    p.style.background = colors[i % colors.length];
    el.append(p);
    const anim = p.animate(
      [
        { transform: 'scale(.1)', opacity: 0 },
        { offset: 0.15, opacity: 1 },
        {
          transform:
            'translate(' +
            Math.cos(theta) * l +
            'px,' +
            (Math.sin(theta) * l + 55) +
            'px) rotate(' +
            Math.random() * 650 +
            'deg) scale(.55)',
          opacity: 0,
        },
      ],
      { duration: 550 + Math.random() * 580, easing: 'cubic-bezier(.07,.62,.48,1)' },
    );
    anim.onfinish = () => p.remove();
  }
}
function dieFaces(id, value = 1) {
  const d = Data.die[id],
    dots = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const faces = [
    'rotateY(0deg)',
    'rotateY(90deg)',
    'rotateX(90deg)',
    'rotateX(-90deg)',
    'rotateY(-90deg)',
    'rotateY(180deg)',
  ];
  return (
    '<div class="cube ' +
    id +
    '" style="--face:' +
    d.baseHex +
    ';--pip:' +
    d.pipHex +
    ';--edge:' +
    d.rimHex +
    '">' +
    faces
      .map(
        (r, i) =>
          '<div class="side" style="transform:' +
          r +
          ' translateZ(calc(var(--die)*.495))">' +
          Array.from(
            { length: 9 },
            (_, j) => '<i class="' + (dots[i + 1].includes(j) ? 'pip' : '') + '"></i>',
          ).join('') +
          '</div>',
      )
      .join('') +
    '</div>'
  );
}
const diePreview = (id) =>
  ['UR', 'EX'].includes(Data.die[id].rar)
    ? img(id, 'animalDie', Data.die[id].name)
    : '<div class="diepic">' + dieFaces(id) + '</div>';
let loadToken = 0;
async function intro(map = null) {
  const token = ++loadToken,
    m = map ? mapInfo(map) : null;
  loading.style.setProperty('--scene', 'url("' + art(m ? m.art : 'lobby') + '")');
  loading.hidden = false;
  loading.innerHTML =
    '<div class="intro"><div class="mascot">' +
    img('jump_komo', 'leaping') +
    img('komo', 'landed') +
    diePreview('majapahit') +
    '</div>' +
    (m ? '<h1>' + m.name + '</h1>' : img('logo', 'bootlogo', 'Juragan Nusantara')) +
    '<div class="track"><i></i></div><strong>' +
    (m ? 'Menyiapkan kartu giliran…' : 'Komo menyiapkan papan…') +
    '</strong></div>';
  const assets = (
    m
      ? [m.art, 'ship', 'dragon', 'cards']
      : [
          'lobby',
          'logo',
          P.selectedChar,
          'komo',
          'jump_komo',
          'deer',
          'gacha',
          'macan',
          'cup',
          'petiemas',
          'pendant',
          'quest',
          'gift',
        ]
  ).map((x) => {
    const i = new Image();
    i.src = art(x);
    return i.decode().catch(() => {});
  });
  await Promise.all([
    Promise.race([Promise.all(assets), need(4500)]),
    need(P.reduced ? 220 : m ? 1450 : 1580),
  ]);
  if (loadToken === token) {
    await loading.animate([{ opacity: 1 }, { opacity: 0 }], { duration: P.reduced ? 1 : 260 }).finished;
    if (loadToken === token) {
      loading.hidden = true;
      loading.innerHTML = '';
    }
  }
}
