// Layar Khatulistiwa. Trek penuh yang dirender dari partitur music/layar.py.
const sound = (() => {
  let audioCtx = null,
    bgmOn = false,
    sfxOn = true,
    started = false;
  const track = new Audio();
  track.loop = true;
  track.preload = 'none';
  track.volume = 0.43;
  track.src = window.JN_TRACK || 'assets/layar.mp3';
  function update() {
    if (!started || !bgmOn || document.hidden) {
      track.pause();
      return;
    }
    if (track.paused) track.play().catch(() => {});
  }
  function start() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext))
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx?.state === 'suspended') audioCtx.resume().catch(() => {});
    started = true;
    update();
  }
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', () => track.pause());
  window.addEventListener('pageshow', update);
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
      tone(87, 0.84, 'sine', 0.065);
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
    start,
    settings(music, fx) {
      bgmOn = music;
      sfxOn = fx;
      update();
    },
  };
})();
