'use strict';
const Talk = (() => {
  const layer = $('#talkLayer');
  let room = null,
    timer,
    returnFocus;
  const visible = () => !layer.hidden;
  const cursor = () => ({
    since: room?.refreshAt <= Date.now() ? -1 : (room?.view?.v ?? -1),
    call: room?.voice.call || undefined,
  });
  const delay = (normal) => (visible() || room?.voice.active ? Math.min(normal, 1050) : normal);
  const button = (key, label, html, style = '', disabled = false) =>
    '<button type="button" data-talk="' +
    esc(key) +
    '" aria-label="' +
    esc(label) +
    '" title="' +
    esc(label) +
    '" class="' +
    style +
    '"' +
    (disabled ? ' disabled' : '') +
    '>' +
    html +
    '</button>';
  function dock(full) {
    const v = room?.voice;
    const count = room?.unread || 0;
    const people = room?.view?.people.filter((p) => p.call).length || 0;
    const label = 'Chat & suara' + (count ? ' · ' + count + ' pesan baru' : '');
    const badge = count ? '<b class="talkCount">' + (count > 9 ? '9+' : count) + '</b>' : '';
    const mic = v?.active
      ? button(
          'mic',
          v.track ? 'Matikan mikrofon' : 'Nyalakan mikrofon',
          icon(v.track ? 'mic' : 'micOff'),
          'circle talkMic' + (v.track ? ' on' : ''),
          v.pending && !v.track,
        )
      : '';
    const info = full
      ? '<strong>Chat &amp; suara</strong><span>' + icon('listen') + (people || '') + '</span>'
      : '';
    return (
      button(
        'open',
        label,
        icon('chat') + badge + info,
        (full ? 'lobbyChat' : 'circle chatBubble') + (people ? ' listening' : ''),
      ) + mic
    );
  }
  const launch = (full = false) =>
    '<div class="talkDock' + (full ? ' fullTalk' : '') + '">' + dock(full) + '</div>';
  function updateDock() {
    for (const el of $$('.talkDock')) {
      const html = dock(el.classList.contains('fullTalk'));
      if (html !== el.dataset.last) {
        el.innerHTML = html;
        el.dataset.last = html;
      }
    }
  }
  function setHeight() {
    const box = window.visualViewport;
    if (!visible() || !box) return;
    layer.style.height = box.height + 'px';
    layer.style.top = box.offsetTop + 'px';
  }
  window.visualViewport?.addEventListener('resize', setHeight);
  window.visualViewport?.addEventListener('scroll', setHeight);
  function clock() {
    if (!visible()) return;
    const label = $('#talkHint');
    const n = room.view.people.length;
    const turn = game ? (myTurn() ? 'Giliranmu' : 'Laga berjalan') : 'Ruang tunggu';
    const time =
      online?.ranked && online.until
        ? ' · ' + Math.max(0, Math.ceil((online.until - Date.now()) / 1000)) + ' dtk'
        : '';
    label.textContent = n + ' pemain · ' + turn + time;
    label.classList.toggle('up', !!game && myTurn());
  }
  function open(el) {
    if (!room?.view) return toast('Menghubungkan obrolan…');
    if (visible()) return;
    returnFocus = el;
    cancelGauge();
    room.unread = 0;
    room.readThrough = room.view.v;
    layer.innerHTML =
      '<section class="talkCard" role="dialog" aria-modal="true" aria-label="Obrolan ruang">' +
      '<header><i>' +
      icon('chat') +
      '</i><div><h2>Obrolan ruang</h2><small id="talkHint"></small></div>' +
      button('close', 'Tutup obrolan', icon('close'), 'talkClose') +
      '</header>' +
      '<div id="talkRoster"></div><div id="talkVoice"></div>' +
      '<div id="talkLog" role="log" aria-live="polite" aria-label="Pesan ruang"></div>' +
      '<div class="emoteRow" aria-label="Emote">' +
      ['😂', '👏', '🔥', '😭', '😎', '😱', '🙏', '❤️']
        .map((emoji, i) => button('emote' + i, 'Kirim ' + emoji, emoji))
        .join('') +
      '</div>' +
      '<div class="talkQuick">' +
      ['Halo!', 'Ayo mulai!', 'Keren!', 'GG!'].map((str, i) => button('quick' + i, str, str)).join('') +
      '</div>' +
      '<div id="talkNotice" hidden role="status"></div>' +
      '<form id="talkCompose"><input id="talkInput" autocomplete="off" maxlength="180" enterkeyhint="send" aria-label="Pesan" placeholder="Tulis pesan…" />' +
      '<button type="submit" aria-label="Kirim pesan" title="Kirim pesan">' +
      icon('send') +
      '</button></form></section>';
    for (const area of [home, board, panel, shroud]) area.inert = true;
    layer.hidden = false;
    setHeight();
    const input = $('#talkInput');
    input.value = room.draft;
    input.oninput = () => {
      if (room) room.draft = input.value;
    };
    $('#talkCompose').onsubmit = (e) => {
      e.preventDefault();
      say(input.value, true);
    };
    clock();
    timer = setInterval(() => {
      clock();
      if (!room?.voice.active) return;
      for (const p of room.voice.peers.values()) {
        if (p.status !== 'Terhubung' || p.audio.muted || p.checking) continue;
        const avatar = $('[data-talk="mute-' + p.id + '"]', layer);
        if (!avatar) continue;
        p.checking = true;
        p.pc
          .getStats()
          .then((stats) => {
            avatar.classList.toggle(
              'speaking',
              [...stats.values()].some((x) => x.type === 'inbound-rtp' && x.audioLevel > 0.02),
            );
          })
          .catch(() => {})
          .finally(() => (p.checking = false));
      }
    }, 500);
    draw();
    log(true);
    $('.talkClose').focus({ preventScroll: true });
  }
  function close() {
    if (!visible()) return;
    clearInterval(timer);
    for (const area of [home, board, panel, shroud]) area.inert = false;
    layer.hidden = true;
    layer.innerHTML = '';
    const focus = returnFocus?.isConnected
      ? returnFocus
      : $$('[data-talk="open"]').find((el) => el.offsetWidth);
    focus?.focus({ preventScroll: true });
    returnFocus = null;
  }
  function notice(text) {
    if (!visible()) return toast(text, 3300);
    const row = $('#talkNotice');
    clearTimeout(notice.timer);
    row.textContent = text;
    row.hidden = false;
    notice.timer = setTimeout(() => (row.hidden = true), 4000);
  }
  function nickname(view, id, name) {
    const duplicates = view.people.filter((p) => p.name === name);
    const index = duplicates.findIndex((p) => p.id === id);
    return duplicates.length > 1 && index >= 0 ? name + ' ' + (index + 1) : name;
  }
  function log(scroll = false) {
    if (!visible()) return;
    const { view, muted } = room,
      box = $('#talkLog');
    const bottom = box.scrollHeight - box.scrollTop - box.clientHeight < 52;
    const lines = view.lines.filter((x) => !muted.has(x.from));
    const key = view.people.map((x) => x.id).join(',') + '|' + lines.map((x) => x.n).join(',');
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.innerHTML =
      lines
        .map((x) => {
          const mine = x.from === view.me;
          const at = new Date(x.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
          return (
            '<article class="' +
            (mine ? 'mine' : 'theirs') +
            (x.emote ? ' emote' : '') +
            '">' +
            (mine ? '' : avatar(x.hero)) +
            '<div><small><b>' +
            esc(mine ? 'Kamu' : nickname(view, x.from, x.name)) +
            '</b> ' +
            at +
            '</small><p dir="auto">' +
            esc(x.text) +
            '</p></div></article>'
          );
        })
        .join('') ||
      '<div class="talkEmpty">' +
        img('jump_komo') +
        '<strong>Sapa teman mainmu!</strong><span>Pesan hanya untuk pemain di ruang ini.</span></div>';
    if (scroll || bottom) box.scrollTop = box.scrollHeight;
  }
  function draw() {
    updateDock();
    if (!visible() || !room?.view) return;
    const { view, voice, muted } = room;
    const roster = $('#talkRoster');
    const cards = view.people
      .map((p) => {
        const local = p.id === view.me;
        const quiet = muted.has(p.id);
        const peer = voice.peers.get(p.id);
        const connected = peer?.status === 'Terhubung';
        const text = local ? 'Kamu' : nickname(view, p.id, p.name);
        const state = quiet
          ? 'Dibisukan'
          : local
            ? voice.track
              ? 'Mik aktif'
              : voice.active
                ? 'Mendengar'
                : 'Di ruang'
            : !p.call
              ? 'Di ruang'
              : voice.active && !connected
                ? peer?.status || 'Menyambung'
                : p.mic
                  ? 'Mik aktif'
                  : 'Mendengar';
        const art = avatar(p.hero) + '<b>' + esc(text) + '</b><small>' + state + '</small>';
        const cls = 'talkPlayer' + (quiet ? ' silent' : p.call ? ' joined' : '');
        return local
          ? '<div class="' + cls + '">' + art + '</div>'
          : button(
              'mute-' + p.id,
              (quiet ? 'Pulihkan' : 'Bisukan') + ' suara dan pesan ' + p.name,
              art + '<i>' + icon(quiet ? 'mute' : 'sound') + '</i>',
              cls,
            );
      })
      .join('');
    if (roster.dataset.cards !== cards) {
      roster.innerHTML = cards;
      roster.dataset.cards = cards;
    }
    const blocked = [...voice.peers.values()].some((p) => p.blocked);
    const bar = $('#talkVoice');
    let html;
    if (!voice.available) html = '<small>Suara memerlukan HTTPS dan peramban yang mendukung WebRTC.</small>';
    else if (!voice.active)
      html =
        button(
          'join',
          'Gabung suara',
          icon('listen') + (voice.call ? 'Masuk…' : 'Gabung suara'),
          'joinVoice',
          !!voice.call,
        ) +
        '<small>Mikrofon mati saat masuk. Koneksi langsung bisa memperlihatkan IP ke pemain lain.</small>';
    else
      html =
        button(
          'mic',
          voice.track ? 'Matikan mikrofon' : 'Nyalakan mikrofon',
          icon(voice.track ? 'mic' : 'micOff') +
            (voice.track ? 'Mik aktif' : voice.pending ? 'Menunggu…' : 'Mik mati'),
          'voiceToggle' + (voice.track ? ' on' : ''),
          voice.pending && !voice.track,
        ) +
        (blocked ? button('play', 'Putar suara', icon('sound') + 'Putar', 'playVoice') : '') +
        button('leave', 'Keluar suara', icon('hangup') + 'Keluar suara', 'exitVoice');
    if (bar.dataset.html !== html) {
      bar.innerHTML = html;
      bar.dataset.html = html;
    }
    clock();
  }
  function bubble(line) {
    const el = $$('.score')[line.seat];
    if (!el || !online || game.phase === 'deal' || game.phase === 'end' || document.hidden) return;
    const b = el.getBoundingClientRect();
    $('#emote' + line.seat)?.remove();
    const node = document.createElement('span');
    node.id = 'emote' + line.seat;
    node.className = 'emoteBubble';
    node.textContent = line.text;
    node.setAttribute('aria-label', line.name + ' ' + line.text);
    node.style.left = b.left + b.width / 2 + 'px';
    node.style.top = (b.top > innerHeight / 2 ? b.top - 32 : b.bottom + 30) + 'px';
    document.body.append(node);
    setTimeout(() => node.remove(), 2600);
  }
  function receive(view) {
    if (!room || !view || view.v < (room.view?.v ?? -1)) return;
    const { muted, voice } = room;
    if (visible()) room.readThrough = view.v;
    if (room.view && !visible())
      for (const x of view.lines)
        if (x.emote && x.n > room.view.v && !muted.has(x.from) && view.serverTime - x.at < 6000) bubble(x);
    room.view = view;
    room.refreshAt = view.refreshMs ? Date.now() + view.refreshMs : Infinity;
    if (!visible())
      room.unread = view.lines.filter(
        (line) => line.n > room.readThrough && line.from !== view.me && !muted.has(line.from),
      ).length;
    voice.sync(view);
    log();
    draw();
  }
  function attach(post, view) {
    stop();
    const session = (room = { unread: 0, readThrough: -1, muted: new Set(), draft: '' });
    const send = (session.send = async (data) => {
      const result = await post(data);
      if (room === session) receive(result.talk);
      return result;
    });
    session.voice = new RoomVoice(
      send,
      () => {
        if (room === session) draw();
      },
      (msg) => {
        if (room === session) notice(msg);
      },
      session.muted,
    );
    receive(view);
  }
  function stop() {
    close();
    room?.voice.stop();
    for (const el of $$('.emoteBubble')) el.remove();
    for (const dock of $$('.talkDock')) dock.remove();
    room = null;
  }
  async function say(text, typed, emote = false) {
    const session = room;
    if (session.sending || !text.trim()) return;
    session.sending = true;
    const submit = $('#talkCompose button');
    submit.disabled = true;
    try {
      const reply = await session.send({ op: emote ? 'emote' : 'say', text, call: session.voice.call });
      if (emote && room === session && visible() && online && game.phase !== 'deal') {
        const line = reply.talk?.lines.findLast((x) => x.emote && x.from === reply.talk.me);
        close();
        if (line) bubble(line);
      }
      if (room !== session) return;
      if (typed && room.draft === text) {
        room.draft = '';
        if (visible()) $('#talkInput').value = '';
      }
      if (visible()) $('#talkLog').scrollTop = $('#talkLog').scrollHeight;
    } catch (err) {
      if (room === session) notice(err.message);
    } finally {
      session.sending = false;
      submit.disabled = false;
    }
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-talk]');
    if (!room || !loading.hidden) return;
    if (e.target === layer) return close();
    if (!el || el.disabled) return;
    const key = el.dataset.talk,
      { voice, muted } = room;
    if (key === 'open') return open(el);
    if (key === 'close') return close();
    if (key.startsWith('emote')) return say(el.textContent, false, true);
    if (key.startsWith('quick')) return say(el.textContent, false);
    if (key === 'join') return voice.join();
    if (key === 'leave') return voice.stop(true);
    if (key === 'mic') return voice.mic();
    if (key === 'play') for (const p of voice.peers.values()) voice.play(p);
    if (key.startsWith('mute-')) {
      const id = key.slice(5);
      if (muted.has(id)) muted.delete(id);
      else muted.add(id);
      voice.audioSettings();
      draw();
      log();
      notice(
        muted.has(id) ? 'Suara dan pesan pemain ini dibisukan.' : 'Suara dan pesan pemain ini dipulihkan.',
      );
    }
  });
  function background() {
    if (room?.voice.call) {
      room.voice.stop(true);
      notice('Kamu keluar dari suara karena game tidak aktif.');
    }
  }
  window.addEventListener('offline', background);
  window.addEventListener('pagehide', background);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) background();
  });
  return { attach, receive, launch, cursor, stop, visible, close, delay };
})();
