'use strict';
const League = (() => {
  const slot = 'juragan-profile-v1',
    available = !window.PACK && /^https?:$/.test(location.protocol);
  const pilots = ['gatotkaca', 'nyai', 'kancil', 'komo'];
  const tier = (n) =>
    n >= 1400
      ? 'Mahapatih'
      : n >= 1200
        ? 'Adipati'
        : n >= 1100
          ? 'Senapati'
          : n >= 1000
            ? 'Kesatria'
            : 'Perintis';
  let account = Storage.read(slot),
    remote,
    conflict = false,
    upload,
    delayed,
    selected = pilots.includes(P.selectedChar) ? P.selectedChar : 'gatotkaca';
  let searchToken = 0,
    searchTimer,
    watchTimer,
    matched,
    turnTimer,
    inFlight = false;
  // Izin hanya berlaku di sesi yang telah diperiksa server.
  let canTest = false;
  const adminLink = () =>
    canTest ? btn('league:admin', img('mahkota') + ' Panel Admin', 'full adminLink') : '';
  const adminEntry = () => (available && account ? '<div id="adminEntry">' + adminLink() + '</div>' : '');
  function permissions(row) {
    canTest = row.canTest === true;
    const slot = $('#adminEntry');
    if (slot) slot.innerHTML = adminLink();
  }
  const store = () => Storage.write(slot, account);
  const packed = () => JSON.stringify(Progress.clean(P));
  let saved = packed();
  async function api(action, data = {}, key = account?.key) {
    if (!available) throw Error('Gunakan versi web untuk terhubung ke liga.');
    const resp = await fetch('/api/league', {
      method: 'POST',
      body: JSON.stringify({ key, action, ...data }),
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(18000),
    });
    if (!resp.headers.get('content-type')?.includes('json')) throw Error('Layanan liga belum tersedia.');
    const row = await resp.json();
    if (!resp.ok || row.error) throw Error(row.error || 'Koneksi liga gagal.');
    if (key && key === account?.key && typeof row.canTest === 'boolean') permissions(row);
    return row;
  }
  function error(e) {
    toast(
      e.name === 'TypeError' || e.name === 'TimeoutError'
        ? 'Belum terhubung. Coba lagi saat internet stabil.'
        : e.message,
      3600,
    );
  }
  function dirty() {
    const actual = packed();
    if (!account || actual === saved) return;
    saved = actual;
    account.dirty = true;
    store();
    clearTimeout(delayed);
    delayed = setTimeout(() => push().catch(() => {}), 650);
  }
  async function push() {
    if (!account || !account.dirty || conflict) return;
    if (upload) {
      await upload;
      return push();
    }
    const local = account,
      body = packed();
    upload = api('save', { revision: local.revision, profile: JSON.parse(body) })
      .then((row) => {
        if (account !== local) return;
        if (row.conflict) {
          conflict = true;
          toast('Ada dua versi progres. Buka Profil → Sinkronisasi.');
          return;
        }
        account.revision = row.revision;
        account.dirty = body !== packed();
        store();
      })
      .finally(() => {
        upload = null;
      });
    return upload;
  }
  function adopt(row, key) {
    const restore = account?.key !== key;
    if (!row.profile.pass) delete P.pass;
    Object.assign(P, Progress.clean(row.profile));
    permissions(row);
    if (restore) {
      P.resume = null;
      P.lastPull = null;
      P.friends = [...defaultState.friends];
    }
    account = { key, revision: row.revision, dirty: false };
    conflict = false;
    remote = null;
    saved = packed();
    store();
    Storage.write(saveKey, P);
    renderHome();
  }
  async function reconcile() {
    if (!account || !available || !navigator.onLine) return;
    await push();
    if (game || (!panel.hidden && !['profile', 'sync'].includes(panel.dataset.page))) return;
    if (account.dirty || conflict) return;
    const local = account,
      row = await api('load');
    if (local === account && row.revision > account.revision && !account.dirty && !game && panel.hidden) {
      adopt(row, local.key);
      toast('Progres dari perangkat lain dimuat.');
    }
  }
  function start() {
    afterSave = dirty;
    reconcile().catch(() => {});
    addEventListener('online', () => reconcile().catch(() => {}));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) reconcile().catch(() => {});
    });
  }
  function sync() {
    const offline = '<p>Buka situs Juragan Nusantara untuk menyinkronkan progres dan bermain ranked.</p>';
    const info =
      '<p>Sinkronkan nama, koleksi, saldo, XP, misi dan progres musim lewat Neon. Pertandingan lokal tetap di perangkat ini.</p>';
    const existing = account
      ? '<h3>' +
        esc(P.playerName) +
        '</h3><p>' +
        (conflict
          ? 'Ada perubahan di kedua perangkat.'
          : account.dirty
            ? 'Perubahan lokal menunggu pengiriman.'
            : 'Tersinkron · versi ' + account.revision) +
        '</p>' +
        btn('sync:now', 'Sinkronkan sekarang', 'gold full') +
        btn('sync:code', 'Lihat kode pribadi', 'full') +
        btn('league:hub', 'Liga Nusantara', 'full')
      : btn('sync:create', 'Aktifkan sinkronisasi', 'gold full');
    pop(
      'sync',
      'Sinkronisasi',
      available
        ? info +
            existing +
            adminEntry() +
            btn('sync:input', 'Hubungkan kode lain', 'full') +
            '<p class="hint">Simpan kode secara pribadi. Siapa pun yang memegangnya bisa membuka profilmu.</p>'
        : offline,
      'compact account',
    );
  }
  function secret() {
    pop(
      'sync',
      'Kode pribadi',
      '<p>Gunakan kode ini di perangkat lain melalui Profil → Sinkronisasi. Jangan bagikan kepada pemain lain. Jika data peramban hilang, kode ini diperlukan untuk memulihkan progres.</p><input id="myCode" class="text" readonly value="' +
        esc(account.key) +
        '">' +
        btn('sync:copy', 'Salin kode', 'gold full') +
        btn('sync:open', 'Kembali', 'full'),
      'compact account',
    );
  }
  function preview(row, key) {
    remote = { row, key };
    const own = account?.key === key;
    pop(
      'sync',
      'Pilih progres',
      '<p>Versi perangkat ini</p><h3>' +
        esc(P.playerName) +
        ' · ' +
        fmt(P.coins) +
        ' koin · ' +
        fmt(P.gems) +
        ' berlian</h3><p>Versi Neon</p><h3>' +
        esc(row.name) +
        ' · ' +
        fmt(row.profile.coins) +
        ' koin · ' +
        fmt(row.profile.gems) +
        ' berlian</h3><p>Memuat progres Neon akan mengganti koleksi dan saldo di perangkat ini.' +
        (own
          ? ' Mengirim progres lokal akan mengganti versi Neon.'
          : ' Simpan kode profil lama sebelum beralih. Laga lokal yang tersimpan akan dihapus.') +
        '</p>' +
        btn('sync:receive', 'Muat versi Neon', 'gold full') +
        (own ? btn('sync:send', 'Kirim versi perangkat ini', 'full') : '') +
        btn('sync:open', 'Batal', 'full'),
      'compact account',
    );
  }
  async function syncAction(a) {
    if (a === 'open') return sync();
    if (a === 'create' && !account) {
      const sending = packed();
      const row = await api('register', { profile: JSON.parse(sending) });
      if (account) return;
      account = { key: row.key, revision: row.revision, dirty: false };
      permissions(row);
      saved = sending;
      store();
      dirty();
      renderHome();
      if (panel.dataset.page === 'sync') return secret();
      return;
    }
    if (a === 'code') return secret();
    if (a === 'copy') {
      try {
        await navigator.clipboard.writeText(account.key);
        toast('Kode disalin. Simpan di tempat aman.');
      } catch {
        $('#myCode')?.select();
        toast('Pilih Salin pada kode yang disorot.');
      }
      return;
    }
    if (a === 'input')
      return pop(
        'sync',
        'Hubungkan profil',
        '<p>Masukkan kode pribadi dari perangkat asal.</p><input id="syncInput" class="text" type="password" placeholder="JN-…" maxlength="45" autocomplete="off">' +
          btn('sync:check', 'Periksa kode', 'gold full') +
          btn('sync:open', 'Batal', 'full'),
        'compact account',
      );
    if (a === 'check') {
      const key = $('#syncInput').value.trim();
      const row = await api('load', {}, key);
      return preview(row, key);
    }
    if (a === 'receive' && remote) {
      await upload;
      adopt(remote.row, remote.key);
      sync();
      toast('Progres berhasil dimuat.');
      return;
    }
    if (a === 'send' && remote && remote.key === account.key) {
      account.revision = remote.row.revision;
      account.dirty = true;
      conflict = false;
      store();
      remote = null;
    }
    if (a === 'now' || a === 'send') {
      await push();
      const local = account,
        row = await api('load');
      if (local !== account) return;
      if (row.revision !== account.revision || conflict) return preview(row, account.key);
      sync();
      toast('Progres sudah tersinkron.');
      return;
    }
  }
  async function hub() {
    if (!available) return sync();
    pop('hub', 'Liga Nusantara', '<p class="center">Membuka liga…</p>', 'compact');
    let me;
    if (account) {
      await push();
      me = await api('load');
      if (panel.dataset.page !== 'hub') return;
      if (conflict || me.revision !== account.revision) return preview(me, account.key);
    }
    const rating = me
      ? '<div class="rankHero">' +
        img('cup') +
        '<div><small>' +
        tier(me.rating) +
        '</small><h3>' +
        fmt(me.rating) +
        ' poin</h3><span>' +
        me.wins +
        ' menang · ' +
        me.games +
        ' laga</span></div></div>'
      : '';
    const draft = pilots
      .map((id) =>
        action(
          'pilot:' + id,
          avatar(id) + '<span>' + esc(Data.hero[id].name) + '</span>',
          id === selected ? 'picked' : '',
          Data.hero[id].name,
        ),
      )
      .join('');
    pop(
      'hub',
      'Liga Nusantara',
      rating +
        (me?.last
          ? '<p class="hint">Laga terakhir · ' + (me.last.delta > 0 ? '+' : '') + me.last.delta + ' poin</p>'
          : '') +
        '<p>Duel ranked 1 lawan 1. Semua memakai jagoan bintang satu dan dadu Jati tanpa jimat. Batas 75 detik per aksi. Menyerah atau kehabisan waktu berarti kalah.</p>' +
        (me && !me.active ? '<div class="draft">' + draft + '</div>' : '') +
        (me
          ? btn(
              me.active ? 'league:rejoin' : 'league:queue',
              me.active ? 'Kembali ke duel' : 'Cari lawan',
              'gold full',
            )
          : btn('sync:open', 'Hubungkan profil untuk ranked', 'gold full')) +
        btn('league:board', 'Peringkat nasional', 'full') +
        '<p class="hint">Nama profil, jagoan liga, jumlah laga, kemenangan dan poin akan tampil di papan nasional.</p>',
      'compact account',
    );
  }
  function pilot(id) {
    if (!pilots.includes(id)) return;
    selected = id;
    $$('.draft button').forEach((b) => b.classList.toggle('picked', b.dataset.do === 'pilot:' + id));
  }
  async function boardTable() {
    const { rows } = await api('board');
    const row = (r) =>
      '<div class="standing leagueRow ' +
      (r.mine ? 'mine' : '') +
      '"><b>#' +
      r.position +
      '</b>' +
      avatar(r.hero) +
      '<strong>' +
      esc(r.name) +
      (r.mine ? ' · Kamu' : '') +
      '<small>' +
      r.wins +
      ' menang · ' +
      r.games +
      ' laga</small></strong><span>' +
      fmt(r.rating) +
      '</span></div>';
    const mine = rows.find((r) => r.mine);
    pop(
      'leaderboard',
      'Peringkat nasional',
      '<div class="rankHero">' +
        img('cup') +
        '<div><h3>Liga Nusantara</h3><span>50 besar · poin Elo</span></div></div>' +
        (mine
          ? '<p>Posisimu</p>' + row(mine)
          : '<p class="center">Selesaikan duel ranked pertama untuk masuk peringkat.</p>') +
        (rows.length
          ? '<p>Papan nasional</p>' +
            rows
              .filter((r) => Number(r.position) <= 50)
              .map(row)
              .join('')
          : '<p class="hint">Belum ada duel yang selesai. Jadilah yang pertama!</p>') +
        btn('league:hub', 'Buka ranked', 'gold full'),
      'compact account',
    );
  }
  async function search() {
    const token = ++searchToken;
    pop(
      'searching',
      'Mencari lawan',
      '<div class="center glory">' +
        img('cup') +
        '</div><h3 class="center">' +
        esc(Data.hero[selected].name) +
        '</h3><p class="center">Menunggu pemain lain dari seluruh Indonesia. Jangan tutup game.</p>' +
        btn('league:cancel', 'Batalkan', 'full'),
      'compact',
    );
    async function find() {
      try {
        const row = await api('queue', { hero: selected });
        if (token !== searchToken) return;
        if (row.active) return await join(row.active);
        searchTimer = setTimeout(find, 2850);
      } catch (e) {
        if (token === searchToken) {
          closePanel();
          error(e);
        }
      }
    }
    await find();
  }
  async function cancel() {
    searchToken++;
    clearTimeout(searchTimer);
    closePanel();
    try {
      const { active } = await api('cancel');
      if (active) await join(active);
    } catch (e) {
      error(e);
    }
  }
  function stop() {
    if (matched) Talk.stop();
    matched = null;
    clearTimeout(watchTimer);
    clearInterval(turnTimer);
    inFlight = false;
    $('#turnClock')?.remove();
  }
  function clock(net, seconds) {
    net.until = Date.now() + seconds * 1000;
    const show = () => {
      const label = $('#turnClock');
      const text = 'Ranked · ' + Math.max(0, Math.ceil((net.until - Date.now()) / 1000)) + ' dtk';
      if (label) label.textContent = text;
      const hud = $('.arena span');
      if (hud) hud.textContent = text;
    };
    if (!$('#turnClock')) $('#app').insertAdjacentHTML('beforeend', '<div id="turnClock"></div>');
    clearInterval(turnTimer);
    show();
    turnTimer = setInterval(show, 500);
  }
  function watch(net) {
    clearTimeout(watchTimer);
    if (matched === net && game?.phase !== 'end')
      watchTimer = setTimeout(() => step('watch'), Talk.delay(myTurn() ? 2400 : 1100));
  }
  async function join(id) {
    const row = await api('watch', { match: id, seq: -1, since: -1 });
    if (game) return;
    stop();
    const net = (matched = { ranked: true, match: id, seat: row.seat, delta: row.delta });
    if (row.frame.state.phase !== 'end') Talk.attach((data) => api('talk', { match: id, ...data }), row.talk);
    await enterGame(Engine.Game.restore(row.frame.state), 'ranked', net);
    if (matched !== net || game.phase === 'end') return;
    clock(net, row.remaining);
    watch(net);
  }
  async function step(action, params = {}) {
    const net = matched;
    if (!net) return;
    if (inFlight) {
      const seq = game.seq;
      if (action !== 'watch')
        setTimeout(() => {
          if (net === matched && game.seq === seq) step(action, params);
        }, 120);
      return;
    }
    inFlight = true;
    clearTimeout(watchTimer);
    try {
      const row = await api(action, { match: net.match, seq: game.seq, ...Talk.cursor(), ...params });
      if (net !== matched) return;
      Talk.receive(row.talk);
      clock(net, row.remaining);
      const f = row.frame;
      if (!f || f.state.seq <= game.seq) {
        if (action !== 'watch') {
          busy = false;
          refresh();
        }
        return;
      }
      game = Engine.Game.restore(f.state);
      net.delta = row.delta;
      if (game.phase === 'end') {
        Talk.stop();
        clearInterval(turnTimer);
        $('#turnClock')?.remove();
        paused = false;
        closePanel();
      }
      if (f.reset || !f.events.length) {
        busy = false;
        shroud.hidden = true;
        shroud.innerHTML = '';
        refresh();
      } else await animateActions(f.events);
    } catch (e) {
      if (net === matched) {
        error(e);
        if (action !== 'watch') {
          busy = false;
          refresh();
        }
      }
    } finally {
      if (net === matched) {
        inFlight = false;
        watch(net);
      }
    }
  }
  function redeemPanel() {
    pop(
      'redeem',
      'Kode Redeem',
      '<div class="center"><div class="glory">' +
        img('gift') +
        '</div>' +
        (!available
          ? '<p>Buka game versi web untuk menukar kode hadiah.</p>'
          : !account
            ? '<p>Aktifkan sinkronisasi agar hadiah tersimpan di akunmu. Setiap kode berlaku satu kali per akun.</p>' +
              btn('sync:open', 'Buka sinkronisasi', 'gold full')
            : '<p>Masukkan kode hadiah. Tiap kode hanya bisa ditukar sekali per akun.</p><fieldset id="claimBox"><input id="redeemCode" class="text" maxlength="32" autocomplete="off" aria-label="Kode hadiah" placeholder="KODE HADIAH">' +
              btn('league:claimCode', 'Tukar hadiah', 'gold full') +
              '</fieldset>') +
        '</div>',
      'compact account',
    );
  }
  function redeemed(gift) {
    const id = gift.dice || gift.hero;
    const item = gift.dice ? Data.die[id] : Data.hero[id];
    pop(
      'redeemed',
      'Hadiah diterima',
      '<div class="center"><div class="glory">' +
        img(id) +
        '</div><h3>' +
        badge(item.rar) +
        ' ' +
        item.name +
        '</h3>' +
        reward(gift.coins || 0, gift.gems || 0) +
        btn('prize:' + (gift.dice ? 'dice' : 'chars') + ':' + id, 'Lihat di koleksi', 'gold full') +
        '</div>',
      'compact account',
    );
  }
  async function accountReward(a) {
    const claim = a === 'claimCode';
    if (game || !account || (!claim && !canTest) || !available) return;
    if (!navigator.onLine) return toast('Hubungkan internet untuk melanjutkan.');
    if (a === 'admin') return AdminPanel.render();
    const tools = $(claim ? '#claimBox' : '#testTools');
    if (!tools || tools.disabled) return;
    const request = claim
      ? { code: $('#redeemCode').value.trim() }
      : AdminPanel.request(a.slice('admin-'.length));
    if (!request) return;
    const current = account;
    tools.disabled = true;
    try {
      await push();
      if (account !== current || !tools.isConnected || (current.dirty && !conflict)) return;
      const before = packed(),
        revision = current.revision;
      const row = conflict
        ? { conflict: true }
        : await api(claim ? 'redeem' : 'admin', { revision, ...request });
      if (account !== current) return;
      if (row.conflict || current.revision !== revision || before !== packed() || game) {
        conflict = true;
        if (tools.isConnected) {
          const latest = await api('load');
          if (account === current && tools.isConnected) preview(latest, current.key);
        } else toast('Buka Sinkronisasi untuk memeriksa perubahan profil.');
        return;
      }
      adopt(row, current.key);
      if (claim) {
        sound.coin();
        return tools.isConnected ? redeemed(row.gift) : toast('Hadiah ditambahkan ke koleksi.');
      }
      if (tools.isConnected) {
        const top = $('.panelBody', panel).scrollTop;
        AdminPanel.render();
        $('.panelBody', panel).scrollTop = top;
      }
      sound.coin();
      toast(AdminPanel.message(request));
    } finally {
      tools.disabled = false;
    }
  }
  let acting = false;
  async function dispatch(a) {
    if (acting) return;
    acting = true;
    try {
      if (a === 'redeem') return redeemPanel();
      if (a === 'claimCode' || a === 'admin' || a.startsWith('admin-')) return await accountReward(a);
      if (a === 'hub') return await hub();
      if (a === 'board') return await boardTable();
      if (a === 'queue') return await search();
      if (a === 'rejoin') {
        const me = await api('load');
        if (me.active) return await join(me.active);
        return await hub();
      }
      if (a === 'cancel') return await cancel();
      if (a === 'forfeit')
        return pop(
          'forfeit',
          'Menyerah?',
          '<p>Lawan menang dan poin ligamu akan berkurang.</p>' +
            btn('league:concede', 'Ya, menyerah', 'bad full') +
            btn('close', 'Lanjutkan', 'gold full'),
          'compact account',
        );
      if (a === 'concede') {
        dismiss();
        return await step('concede');
      }
      await syncAction(a);
    } catch (e) {
      if (panel.dataset.page === 'hub') closePanel();
      error(e);
    } finally {
      acting = false;
    }
  }
  return {
    action: dispatch,
    start,
    pilot,
    move: (cmd, val) => step('move', { cmd, val }),
    cancel,
    stop,
    linked: () => !!account,
    adminEntry,
  };
})();
