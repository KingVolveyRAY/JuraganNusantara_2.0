// Musik slendro dan efek suara dari Juragan Nusantara Edisi Pusaka.
const sound = (() => {
  let audioCtx = null,
    bgmGain = null,
    bgmTimer = null,
    bgmStep = 0;
  let bgmOn = false,
    sfxOn = true;

  function initAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      bgmGain = audioCtx.createGain();
      bgmGain.gain.value = bgmOn ? 0.13 : 0;
      bgmGain.connect(audioCtx.destination);
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  }

  // Authentic Javanese Slendro scale frequencies (~C, D, E, G, A)
  const SLENDRO = [261.6, 298.0, 342.0, 396.0, 452.0, 523.2, 596.0];
  const SARON_PAT = [3, 2, 1, 2, 3, 4, 2, 0, 1, 2, 3, 1, 4, 3, 2, 0];
  const KENONG_PAT = [0, -1, 2, -1, 3, -1, 1, -1];
  const GONG_BEAT = 16;

  function playMetallophone(freq, dur, vol, dest) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const o1 = audioCtx.createOscillator(),
      o2 = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o1.type = 'sine';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 2.75, t); // bronze gamelan shimmer overtone
    const g2 = audioCtx.createGain();
    g2.gain.value = 0.14;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(dest);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }
  function playKendang(heavy) {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(),
      g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 128 : 215, t);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 52 : 95, t + 0.11);
    g.gain.setValueAtTime(heavy ? 0.25 : 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(g);
    g.connect(bgmGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }
  function playGongAgeng() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(),
      lfo = audioCtx.createOscillator(),
      lfoG = audioCtx.createGain(),
      g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(65.4, t); // deep ombak gong
    lfo.frequency.setValueAtTime(2.6, t);
    lfoG.gain.value = 2.2;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.32, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
    osc.connect(g);
    g.connect(bgmGain);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 3.8);
    lfo.stop(t + 3.8);
  }

  function startGamelanBGM() {
    initAudio();
    if (!audioCtx || bgmTimer) return;
    bgmTimer = setInterval(() => {
      if (document.hidden || !bgmOn || !audioCtx || audioCtx.state !== 'running') return;
      const s = bgmStep % SARON_PAT.length;
      const noteIdx = SARON_PAT[s];
      playMetallophone(SLENDRO[noteIdx], 0.65, 0.12, bgmGain);
      if (bgmStep % 2 === 0) {
        const kn = KENONG_PAT[(bgmStep / 2) % KENONG_PAT.length];
        if (kn >= 0) playMetallophone(SLENDRO[kn] * 0.5, 1.3, 0.14, bgmGain);
      }
      if (bgmStep % 4 === 0 || bgmStep % 4 === 2) playKendang(bgmStep % 4 === 0);
      if (bgmStep % GONG_BEAT === 0) playGongAgeng();
      bgmStep++;
    }, 360);
  }

  function tone(freq, dur = 0.09, type = 'triangle', vol = 0.08, delay = 0) {
    if (!sfxOn || !audioCtx) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator(),
      g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  const SFX = {
    click: () => tone(540, 0.05, 'sine', 0.05),
    hop: () => tone(380 + Math.random() * 70, 0.06, 'triangle', 0.07),
    dice: () => {
      tone(240, 0.05, 'square', 0.04, 0);
      tone(320, 0.05, 'square', 0.04, 0.06);
    },
    buy: () => [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'triangle', 0.09, i * 0.05)),
    landmark: () => {
      [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, i * 0.065));
      if (bgmOn) playGongAgeng();
    },
    coin: () => {
      tone(980, 0.08, 'sine', 0.08, 0);
      tone(1320, 0.14, 'sine', 0.08, 0.06);
    },
    pay: () => {
      tone(250, 0.12, 'sawtooth', 0.06, 0);
      tone(185, 0.18, 'sawtooth', 0.06, 0.09);
    },
    double: () => [660, 880, 1174].forEach((f, i) => tone(f, 0.15, 'sine', 0.09, i * 0.06)),
    power: () => [587, 784, 1046, 1318, 1567].forEach((f, i) => tone(f, 0.2, 'triangle', 0.11, i * 0.05)),
    jail: () => {
      tone(180, 0.2, 'square', 0.07, 0);
      tone(120, 0.28, 'square', 0.07, 0.11);
    },
    win: () =>
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
        tone(f, i === 5 ? 0.45 : 0.13, 'triangle', 0.11, i * 0.09),
      ),
    lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.06, i * 0.12)),
  };
  return {
    ...SFX,
    start: startGamelanBGM,
    settings(music, fx) {
      bgmOn = music;
      sfxOn = fx;
      if (bgmGain) bgmGain.gain.value = music ? 0.13 : 0;
    },
  };
})();
