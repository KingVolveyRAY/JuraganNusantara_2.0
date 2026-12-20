'use strict';
// Tiap giliran dikonfirmasi server. Klien menayangkan peristiwa berurutan sebelum mengambil giliran selanjutnya.
const rooms = (() => {
  const slot = 'juragan-room-v1';
  const saved = () => Storage.read(slot);
  const forget = (code) => {
    if (saved()?.code === code) Storage.write(slot, null);
  };
  let room = null,
    timer = 0,
    generation = 0,
    inFlight = false,
    lastLobby = '',
    failures = 0;
  const post = async (data) => {
    const abort = new AbortController(),
      timeout = setTimeout(() => abort.abort(), 15000);
    try {
      const res = await fetch('/api/room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        signal: abort.signal,
        cache: 'no-store',
      });
      if (!res.headers.get('Content-Type')?.includes('json'))
        throw Error('Jalankan server Node.js untuk membuka ruang.');
      const state = await res.json();
      if (state.error) throw Error(state.error);
      return state;
    } finally {
      clearTimeout(timeout);
    }
  };
  function unavailable() {
    pop(
      'offline',
      'Ruang online',
      '<p>Ruang teman memerlukan koneksi internet dan server yang aktif. Periksa jaringan lalu coba lagi.</p><p>Untuk bermain sekarang, pilih salah satu mode di bawah.</p><div class="row">' +
        btn('modeSet:solo', 'Lawan bot', 'gold') +
        btn('modeSet:friends', 'Main lokal') +
        '</div>',
      'compact',
    );
  }
  async function open() {
    if (location.protocol === 'file:' || window.PACK) return unavailable();
    const token = ++generation;
    pop('room', 'Ruang online', '<p class="center">Menghubungi server…</p>', 'compact');
    try {
      const status = await (
        await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(12500) })
      ).json();
      if (token !== generation) return;
      if (status.version !== 3) throw Error();
      pop(
        'room',
        'Ruang online',
        '<p>' +
          mapInfo().name +
          '</p>' +
          btn('room:create', 'Buat ruang', 'gold full') +
          '<div class="setting"><label for="joinCode">Kode dari teman</label><input type="text" style="width:48%;text-transform:uppercase" id="joinCode" class="text" maxlength="6" placeholder="ABC123" autocomplete="off"></div>' +
          btn('room:join', 'Gabung ruang', 'full'),
        'compact',
      );
    } catch {
      if (token === generation) unavailable();
    }
  }
  function lobby(data) {
    const hash = JSON.stringify(data.members) + data.seat;
    if (lastLobby === hash) return;
    lastLobby = hash;
    pop(
      'room',
      'Ruang teman',
      '<div class="center"><p>Bagikan kode ini kepada teman yang membuka game di alamat yang sama.</p><h2 style="margin:auto;letter-spacing:.19em">' +
        data.code +
        '</h2><p>' +
        mapInfo(data.map).name +
        '</p></div>' +
        Talk.launch(true) +
        data.members
          .map(
            (m, i) =>
              '<div class="standing">' +
              avatar(m.hero) +
              '<strong>' +
              esc(m.name) +
              '</strong><small>' +
              (i === data.seat ? 'Kamu' : i === 0 ? 'Pemilik' : 'Tamu') +
              '</small></div>',
          )
          .join('') +
        '<div class="row">' +
        btn('close', 'Keluar') +
        (data.seat === 0
          ? btn('room:start', 'Mulai laga', 'gold', data.members.length < 2)
          : 'Menunggu pemilik…') +
        '</div>',
      'compact',
    );
  }
  function schedule() {
    clearTimeout(timer);
    if (room && game?.phase !== 'end')
      timer = setTimeout(
        () => request('poll'),
        document.hidden ? 8000 : Talk.delay(game ? (myTurn() ? 2400 : 920) : 1400),
      );
  }
  async function request(action, params = {}) {
    if (inFlight && action !== 'move') {
      if (action === 'poll') return;
      if (action === 'start') {
        const id = generation;
        setTimeout(() => {
          if (id === generation && room && !game) request('start');
        }, 230);
      }
      return;
    }
    const token = generation;
    clearTimeout(timer);
    inFlight = true;
    try {
      const response = await post({ ...room, action, seq: game?.seq ?? -1, ...Talk.cursor(), ...params });
      if (token !== generation) return;
      failures = 0;
      if (!room) {
        const session = (room = {
          key: response.key || params.key,
          code: response.code,
          seat: response.seat,
        });
        Talk.attach((data) => post({ ...session, action: 'talk', ...data }), response.talk);
      } else Talk.receive(response.talk);
      room.seat = response.seat;
      if (response.members) {
        lobby(response);
        return;
      }
      const frame = response.frame;
      if (!frame || (game && frame.state.seq <= game.seq)) return;
      const next = Engine.Game.restore(frame.state);
      if (next.phase === 'end') {
        Talk.stop();
        forget(room.code);
      } else if (!game) Storage.write(slot, room);
      if (!game) await enterGame(next, 'online', room);
      else {
        game = next;
        if (frame.reset) {
          busy = false;
          shroud.innerHTML = '';
          refresh();
        } else await animateActions(frame.events);
      }
    } catch (err) {
      if (token !== generation) return;
      if (action === 'resume' && /tidak ditemukan|berakhir/.test(err.message)) {
        forget(params.code);
        mode();
      }
      if (action === 'move') {
        busy = false;
        refresh();
      }
      if (action !== 'poll' || ++failures === 2) toast(err.message || 'Koneksi terganggu');
      if (/tidak ditemukan|berakhir/.test(err.message) && room) {
        if (
          game &&
          !game.players[room.seat].bot &&
          saved()?.key === room.key &&
          /berakhir/.test(err.message)
        ) {
          busy = false;
          leave();
          leaveGame();
          mode();
          return;
        }
        forget(room.code);
        leave();
        if (game) leaveGame();
        else closePanel();
        toast(err.message);
      }
    } finally {
      if (token === generation) {
        inFlight = false;
        schedule();
      }
    }
  }
  function action(key) {
    if (key === 'resume' && saved() && !room && !game) return request('resume', { ...saved(), seq: -1 });
    if (key === 'start') return request('start');
    const code = $('#joinCode')?.value.trim().toUpperCase();
    if (key === 'join' && !/^[A-Z0-9]{6}$/.test(code)) return toast('Masukkan 6 karakter kode ruang.');
    return request(key, { player: human(), map: P.activeTheme, code });
  }
  function disconnect() {
    if (room)
      fetch('/api/room', {
        method: 'POST',
        body: JSON.stringify({ ...room, action: game && game.phase !== 'end' ? 'away' : 'leave' }),
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
      }).catch(() => {});
  }
  function leave() {
    Talk.stop();
    clearTimeout(timer);
    generation++;
    inFlight = false;
    lastLobby = '';
    disconnect();
    room = null;
  }
  return { saved, open, leave, disconnect, action, move: (cmd, val) => request('move', { cmd, val }) };
})();
