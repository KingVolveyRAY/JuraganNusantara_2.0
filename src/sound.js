// Satu pemutar untuk kedua lagu. Jalur musik dan efek memiliki gain terpisah.
const sound = (() => {
  const urls = { lobby: window.JN_TRACK || 'assets/layar.mp3', match: window.JN_MATCH || 'assets/jejak.mp3' };
  const speech = document.createElement('audio');
  function speak(id) {
    if (!effectsOn || !levels.fx || paused || document.hidden || !Object.hasOwn(Data.hero, id)) return;
    speech.src = window.JN_VOICES?.[id] || 'assets/voices/' + id + '.mp3';
    speech.volume = effectBus ? 1 : effectLevel();
    duck(1.4);
    speech.play().catch(() => {});
  }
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
    ducked = false,
    talking = false;
  const levels = { lobby: 0.24, match: 0.18, fx: 0.85 };

  // Perubahan gain halus, termasuk pada Safari yang mengatur volume elemen media lewat perangkat.
  function adjust(bus, value, smoothing) {
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(value, ctx.currentTime, smoothing);
  }
  const effectLevel = () => (effectsOn ? levels.fx * (talking ? 0.6 : 1) : 0);
  function mix(smoothing = 0.045) {
    const level =
      !musicOn || changing || paused || document.hidden
        ? 0
        : levels[loaded] * (ducked ? 0.32 : 1) * (talking ? 0.36 : 1);
    if (musicBus) adjust(musicBus, level, smoothing);
    else track.volume = level;
  }
  function update() {
    if (!effectsOn || paused || document.hidden || !levels.fx) speech.pause();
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
      effectBus.gain.value = effectLevel();
      effectBus.connect(ctx.destination);
      if (location.protocol !== 'file:' || window.PACK) {
        try {
          ctx.createMediaElementSource(speech).connect(effectBus);
        } catch {}
      }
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
    speech.pause();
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

  function play(node, when, duration, level, pan = 0) {
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.linearRampToValueAtTime(level, when + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    node.connect(envelope);
    if (pan && ctx.createStereoPanner) {
      const output = ctx.createStereoPanner();
      output.pan.value = pan;
      envelope.connect(output).connect(effectBus);
    } else envelope.connect(effectBus);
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

  // Dua benda dengan resonansi badan kayu, benturan tepi, dan desis pendek.
  function contact(when, pan, f, force) {
    const noiseHit = ctx.createBufferSource(),
      tone = ctx.createBiquadFilter();
    noiseHit.buffer = noise;
    tone.type = 'bandpass';
    tone.frequency.setValueAtTime(f * 12, when);
    tone.frequency.exponentialRampToValueAtTime(f * 4, when + 0.054);
    tone.Q.value = 1.4;
    noiseHit.connect(tone);
    play(tone, when, 0.073, 0.38 * force, pan);
    noiseHit.start(when);
    noiseHit.stop(when + 0.095);
    for (const [partial, gain, decay] of [
      [1, 0.16, 0.146],
      [2.48, 0.076, 0.083],
      [4.17, 0.046, 0.055],
    ]) {
      const body = ctx.createOscillator();
      body.frequency.setValueAtTime(f * partial * 1.11, when);
      body.frequency.exponentialRampToValueAtTime(f * partial * 0.94, when + decay);
      play(body, when, decay, force * gain, pan);
      body.start(when);
      body.stop(when + decay + 0.01);
    }
  }
  function throwDice(pitch = 196, ms = 760) {
    const start = ctx.currentTime,
      dur = ms / 1000;
    if (ms < 140) return;
    const wind = ctx.createBufferSource(),
      sweep = ctx.createBiquadFilter();
    wind.buffer = noise;
    wind.loop = true;
    sweep.type = 'bandpass';
    sweep.frequency.setValueAtTime(pitch, start);
    sweep.frequency.exponentialRampToValueAtTime(pitch * 10, start + dur * 0.27);
    sweep.frequency.exponentialRampToValueAtTime(220, start + dur * 0.6);
    wind.connect(sweep);
    play(sweep, start, dur * 0.68, 0.18);
    wind.start(start);
    wind.stop(start + dur * 0.7);
    for (const [offset, intensity] of [
      [0.04, 0.37],
      [0.119, 0.27],
      [0.36, 0.96],
      [0.68, 0.73],
      [0.875, 0.52],
    ]) {
      contact(start + dur * offset, -0.42, pitch * (0.92 + Math.random() * 0.13), intensity);
      contact(start + dur * (offset + 0.046), 0.42, pitch * 1.24, intensity * 0.8);
    }
  }
  function landDice(pitch = 196, rar = 'R') {
    contact(ctx.currentTime, -0.25, 126, 0.95);
    contact(ctx.currentTime + 0.039, 0.25, 156, 0.71);
    note(pitch * 2, 0.46, 0.119, 0.025);
    note(pitch * 4.04, 0.22, 0.043, 0.05);
    if (rar === 'UR' || rar === 'EX')
      phrase(rar === 'EX' ? [587, 740, 988, 1175] : [440, 587, 880], 0.052, 0.31, 0.094);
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
    dice: [0.7, throwDice],
    land: [0.48, landDice],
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
      (...args) => {
        if (!effectsOn || !levels.fx || !ctx) return;
        duck(duration);
        run(...args);
      },
    ]),
  );
  return {
    ...effects,
    speak,
    start,
    setScene,
    conversation(enabled) {
      talking = enabled;
      mix(0.06);
      if (effectBus) adjust(effectBus, effectLevel(), 0.045);
    },
    settings(p) {
      musicOn = p.music && !p.quiet;
      effectsOn = p.fx && !p.quiet;
      levels.lobby = p.lobbyVolume / 100;
      levels.match = p.matchVolume / 100;
      levels.fx = p.effectVolume / 100;
      if (effectBus) adjust(effectBus, effectLevel(), 0.012);
      if (!effectsOn || !levels.fx) {
        clearTimeout(release);
        ducked = false;
        duckUntil = 0;
      }
      update();
    },
  };
})();
