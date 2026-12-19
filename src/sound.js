// Satu pemutar untuk kedua lagu. Jalur musik dan efek memiliki gain terpisah.
const sound = (() => {
  const urls = { lobby: window.JN_TRACK || 'assets/layar.mp3', match: window.JN_MATCH || 'assets/jejak.mp3' };
  const track = new Audio();
  track.loop = true;
  track.preload = 'none';
  track.src = urls.lobby;
  let ctx,
    musicBus,
    effectBus,
    noise,
    started = false,
    paused = false;
  let scene = 'lobby',
    loaded = 'lobby',
    changing = false,
    swap,
    release,
    duckUntil = 0;
  let musicOn = false,
    effectsOn = true,
    ducked = false;
  const levels = { lobby: 0.24, match: 0.18, fx: 0.85 };

  // Perubahan gain halus, termasuk pada Safari yang mengatur volume elemen media lewat perangkat.
  function adjust(bus, value, smoothing) {
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(value, ctx.currentTime, smoothing);
  }
  function mix(smoothing = 0.045) {
    const level =
      !musicOn || changing || paused || document.hidden ? 0 : levels[loaded] * (ducked ? 0.32 : 1);
    if (musicBus) adjust(musicBus, level, smoothing);
    else track.volume = level;
  }
  function update() {
    mix();
    if (!started || !musicOn || paused || document.hidden || !levels[loaded]) {
      track.pause();
      return;
    }
    if (track.paused && !changing) track.play().catch(() => {});
  }
  function start() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!ctx && Context) {
      ctx = new Context();
      effectBus = ctx.createGain();
      effectBus.gain.value = effectsOn ? levels.fx : 0;
      effectBus.connect(ctx.destination);
      // Aset di file:// dapat ditolak saat masuk ke Web Audio karena batas asal berkas.
      if (location.protocol !== 'file:' || window.PACK) {
        try {
          const source = ctx.createMediaElementSource(track);
          musicBus = ctx.createGain();
          musicBus.gain.value = 0;
          source.connect(musicBus).connect(ctx.destination);
          track.volume = 1;
        } catch {
          musicBus = null;
        }
      }
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.15), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx?.state === 'suspended' || ctx?.state === 'interrupted') ctx.resume().catch(() => {});
    started = true;
    update();
  }
  function setScene(next) {
    if (scene === next) return;
    scene = next;
    clearTimeout(swap);
    if (next === loaded) {
      changing = false;
      update();
      return;
    }
    changing = true;
    mix(0.035);
    const change = () => {
      track.pause();
      loaded = scene;
      track.src = urls[loaded];
      changing = false;
      update();
    };
    if (track.paused) change();
    else swap = setTimeout(change, 205);
  }
  // Efek beruntun menahan musik di bawah suara permainan sampai efek terakhir selesai.
  function duck(seconds) {
    if (!effectsOn || !levels.fx || !ctx || !musicOn) return;
    const until = performance.now() + seconds * 1000;
    if (until <= duckUntil) return;
    duckUntil = until;
    clearTimeout(release);
    ducked = true;
    mix(0.009);
    release = setTimeout(() => {
      ducked = false;
      mix(0.115);
    }, seconds * 1000);
  }
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', () => {
    paused = true;
    update();
  });
  window.addEventListener('pageshow', () => {
    paused = false;
    update();
  });

  function play(node, when, duration, level) {
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.linearRampToValueAtTime(level, when + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    node.connect(envelope).connect(effectBus);
  }
  function note(f, duration = 0.15, level = 0.18, delay = 0, kind = 'sine') {
    const when = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = kind;
    osc.frequency.setValueAtTime(f, when);
    play(osc, when, duration, level);
    osc.start(when);
    osc.stop(when + duration + 0.01);
  }
  function clack(f, delay) {
    const when = ctx.currentTime + delay;
    const click = ctx.createBufferSource();
    click.buffer = noise;
    const resonator = ctx.createBiquadFilter();
    resonator.type = 'bandpass';
    resonator.frequency.value = f;
    resonator.Q.value = 1.3;
    click.connect(resonator);
    play(resonator, when, 0.078, 0.36);
    click.start(when);
    click.stop(when + 0.09);
    note(f / 4, 0.09, 0.122, delay, 'triangle');
  }
  // Motif D, E, F#, A dan B mengikuti kedua lagu.
  function phrase(values, gap = 0.072, duration = 0.27, level = 0.16) {
    values.forEach((f, i) => {
      note(f, duration, level, i * gap);
      note(f * 2, duration * 0.57, level * 0.24, i * gap);
    });
  }
  const patterns = {
    click: [0.105, () => note(880, 0.094, 0.136)],
    hop: [0.13, () => note(440, 0.14, 0.137, 0, 'triangle')],
    dice: [
      0.38,
      () => [1760, 2349, 1480, 1976, 2637].forEach((n, i) => clack(n, [0, 0.043, 0.116, 0.2, 0.275][i])),
    ],
    buy: [0.34, () => phrase([587, 740, 880])],
    landmark: [
      0.76,
      () => {
        phrase([440, 587, 740, 880, 1175], 0.089, 0.41);
        note(146.83, 0.72, 0.155);
      },
    ],
    coin: [0.24, () => phrase([988, 1319], 0.064, 0.19, 0.153)],
    pay: [0.31, () => phrase([370, 294], 0.09, 0.24)],
    double: [0.53, () => phrase([740, 880, 1175], 0.087, 0.44)],
    power: [
      0.64,
      () => {
        note(220, 0.5, 0.15);
        phrase([587, 740, 880, 1175, 1480], 0.078, 0.38);
      },
    ],
    jail: [
      0.42,
      () => {
        clack(1175, 0);
        phrase([220, 147], 0.17, 0.3);
      },
    ],
    win: [1.08, () => phrase([587, 740, 880, 1175, 880, 1480, 1175], 0.105, 0.53)],
    lose: [0.8, () => phrase([494, 440, 330, 294], 0.15, 0.38)],
  };
  const effects = Object.fromEntries(
    Object.entries(patterns).map(([k, [duration, run]]) => [
      k,
      () => {
        if (!effectsOn || !levels.fx || !ctx) return;
        duck(duration);
        run();
      },
    ]),
  );
  return {
    ...effects,
    start,
    setScene,
    settings(p) {
      musicOn = p.music && !p.quiet;
      effectsOn = p.fx && !p.quiet;
      levels.lobby = p.lobbyVolume / 100;
      levels.match = p.matchVolume / 100;
      levels.fx = p.effectVolume / 100;
      if (effectBus) adjust(effectBus, effectsOn ? levels.fx : 0, 0.012);
      if (!effectsOn || !levels.fx) {
        clearTimeout(release);
        ducked = false;
        duckUntil = 0;
      }
      update();
    },
  };
})();
