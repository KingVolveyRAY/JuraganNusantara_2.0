'use strict';
function dismiss() {
  if (drawing) return showPull(true);
  if (panel.dataset.page === 'searching') return League.cancel();
  if (panel.dataset.page === 'room') rooms.leave();
  closePanel();
  paused = false;
}
function newMatch() {
  pop(
    'new',
    'Main baru?',
    '<p>Memulai laga baru akan mengganti pertandingan yang tersimpan. Koleksi dan hadiah tetap aman.</p><div class="row">' +
      btn('close', 'Batal') +
      btn('restart', 'Mulai baru', 'gold') +
      '</div>',
    'compact',
  );
}
function toggleMute() {
  P.quiet = !P.quiet;
  if (!P.quiet && !P.fx && !P.music) P.fx = P.music = true;
  soundPrefs();
  save();
  if (panel.dataset.page === 'pause') pauseMenu();
  toast(P.quiet ? 'Suara dimatikan' : 'Suara dinyalakan', 1300);
}
function speed(n) {
  P.speed = n;
  save();
  if (game) $('.speed').textContent = P.speed + '×';
  if (panel.dataset.page === 'pause') pauseMenu();
  if (panel.dataset.page === 'prefs') prefs();
}
function handle(code) {
  const [a, b] = code.split(':'),
    n = Number(b);
  switch (a) {
    case 'close':
      return dismiss();
    case 'profile':
      return profile();
    case 'mute':
      return toggleMute();
    case 'install':
      return mobileApp?.install();
    case 'prefs':
      return prefs();
    case 'toggle':
      P[b] = !P[b];
      if (b !== 'reduced') P.quiet = false;
      save();
      soundPrefs();
      return prefs();
    case 'speed':
      return speed(n);
    case 'speedNext':
      return speed(P.speed === 4 ? 1 : P.speed * 2);
    case 'expand':
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else document.documentElement.requestFullscreen().catch(() => toast('Layar penuh tidak tersedia.'));
      return;
    case 'help':
      return rules();
    case 'sync':
      return League.action(b);
    case 'league':
      return League.action(b || 'hub');
    case 'pilot':
      return League.pilot(b);
    case 'quest':
      return missionList(b);
    case 'chest':
      return takeQuest(n, 'boxes');
    case 'pass':
      return openPass();
    case 'claimPass':
      return collectPass();
    case 'missions':
    case 'earn':
      return missionList();
    case 'daily':
      return daily();
    case 'gift':
      return claimGift();
    case 'claim':
      return takeQuest(n, 'goals');
    case 'next':
    case 'prev':
      return cycleHero(a === 'next' ? 1 : -1);
    case 'hero':
      return collection('chars', b);
    case 'chars':
    case 'dice':
    case 'pendants':
      return collection(a);
    case 'speak':
      return sound.speak(b);
    case 'select':
      if (selectedShop === 'chars') sound.speak(b);
      return collection(selectedShop, b);
    case 'buy':
      return purchase(b);
    case 'equip':
      return equip();
    case 'draw':
      return summon('chars');
    case 'drawType':
      return summon(b);
    case 'currency':
      currency = b;
      return summon();
    case 'pull':
      return pull(n);
    case 'skipGacha':
      return showPull(true);
    case 'prize':
      return b === 'maps' ? maps() : collection(b, code.split(':')[2]);
    case 'maps':
      return maps();
    case 'map':
      return chooseMap(b);
    case 'buyMap':
      return chooseMap(b, code.split(':')[2]);
    case 'mode':
      return mode();
    case 'modeSet':
      P.mode = b;
      save();
      renderHome();
      return mode();
    case 'count':
      P[a] = n;
      save();
      return mode();
    case 'saveMode':
      closePanel();
      if (P.mode === 'online') return rooms.open();
      if (P.mode === 'ranked') return League.action('hub');
      return P.resume ? newMatch() : startGame(true);
    case 'friend': {
      const ids = Data.characters.filter((h) => P.ownedChars[h.id]).map((h) => h.id);
      P.friends[n] = ids[(ids.indexOf(P.friends[n]) + 1) % ids.length];
      save();
      return mode();
    }
    case 'start':
      return mode();
    case 'resumeLocal':
      return startGame();
    case 'new':
      return newMatch();
    case 'restart':
      P.resume = null;
      save();
      return startGame(true);
    case 'rematch':
      return startGame(true);
    case 'leave':
      return leaveGame();
    case 'pause':
      return pauseMenu();
    case 'surrender':
      return pop(
        'surrender',
        'Hentikan laga?',
        '<p>Progres pertandingan ini akan hilang dan kamu tidak mendapat hadiah.</p><div class="row">' +
          btn('pause', 'Batal') +
          btn('abandon', 'Hentikan', 'bad') +
          '</div>',
        'compact',
      );
    case 'abandon':
      P.resume = null;
      save();
      return leaveGame();
    case 'player':
      return playerInfo(n);
    case 'cam':
      return Table3D.rotate();
    case 'tile':
      return tileInfo(n);
    case 'parity':
      if (!busy) {
        parity = parity === null ? 1 : parity === 1 ? 0 : null;
        controls();
      }
      return;
    case 'skip':
    case 'take':
    case 'power':
    case 'dragon':
    case 'fate':
      return sendAction(a);
    case 'card':
    case 'market':
    case 'target':
    case 'build':
      return sendAction(a, n);
    case 'sell':
      return sendAction(
        'sell',
        $$('.sell:checked').map((x) => +x.value),
      );
    case 'jail':
      return sendAction('jail', b);
    case 'room':
      return rooms.action(b);
  }
}
document.addEventListener('input', (e) => {
  const key = e.target.dataset.audio;
  if (!['lobbyVolume', 'matchVolume', 'effectVolume'].includes(key)) return;
  const v = e.target.valueAsNumber;
  if (!Number.isInteger(v) || v < 0 || v > 100) return;
  P[key] = v;
  e.target.nextElementSibling.textContent = v + '%';
  if (v > 0) {
    const field = key === 'effectVolume' ? 'fx' : 'music';
    P.quiet = false;
    P[field] = true;
    $('[data-do="toggle:' + field + '"] .switch')?.classList.add('on');
    const mute = $('#overlay [data-do=mute]');
    if (mute) mute.innerHTML = icon('sound') + ' Bisukan';
  }
  soundPrefs();
  save();
});
document.addEventListener('change', (e) => {
  if (e.target.dataset.audio === 'effectVolume') sound.dice();
});
document.addEventListener('pointerdown', () => sound.start(), { once: true });
document.addEventListener('keydown', () => sound.start(), { once: true });
document.addEventListener('click', (evt) => {
  if (!loading.hidden) return;
  if (evt.target === panel) return dismiss();
  const el = evt.target.closest('[data-do]');
  if (!el || el.disabled || (!panel.hidden && !panel.contains(el))) return;
  if (el.dataset.do !== 'roll') sound.click();
  handle(el.dataset.do);
});
document.addEventListener('keydown', (e) => {
  if (!loading.hidden || e.repeat) return;
  if (Talk.visible()) {
    if (e.key === 'Escape') Talk.close();
    return;
  }
  if (e.key === 'Escape') {
    if (!panel.hidden) dismiss();
    else if (game && game.phase !== 'end' && game.phase !== 'deal') pauseMenu();
    return;
  }
  if (!panel.hidden) return;
  if (
    e.code === 'Space' &&
    game?.phase === 'roll' &&
    myTurn() &&
    !busy &&
    !e.target.closest('button:not(.throw)')
  ) {
    e.preventDefault();
    startGauge();
  }
  if (!game && ['ArrowLeft', 'ArrowRight'].includes(e.key)) cycleHero(e.key === 'ArrowLeft' ? -1 : 1);
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && gauge) {
    e.preventDefault();
    releaseGauge();
  }
});
window.addEventListener('blur', cancelGauge);
window.addEventListener('pagehide', () => {
  if (typeof rooms !== 'undefined') rooms.disconnect();
});
soundPrefs();
renderHome();
intro().then(() => {
  League.start();
  if (P.lastPull?.results?.length) {
    drawing = P.lastPull.results;
    drawType = P.lastPull.type;
    showPull(true);
  }
});
