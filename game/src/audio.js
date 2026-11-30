// Synthesised sound, one job: every effect is an oscillator or noise burst.
// No audio files, no network. Silent until the first click/key (browsers
// require a gesture); shot mode never initialises audio at all.
export function createAudio() {
  const audio = { ctx: null, muted: false, master: null };
  audio.ensure = function () {
    if (audio.ctx || audio.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.35;
      audio.master.connect(audio.ctx.destination);
    } catch { audio.ctx = null; }
  };
  function tone(freq, dur, type, vol, slideTo) {
    if (!audio.ctx || audio.muted) return;
    const t = audio.ctx.currentTime;
    const o = audio.ctx.createOscillator();
    const g = audio.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(audio.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, filterFreq) {
    if (!audio.ctx || audio.muted) return;
    const t = audio.ctx.currentTime;
    const len = Math.floor(audio.ctx.sampleRate * dur);
    const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.ctx.createBufferSource();
    src.buffer = buf;
    const f = audio.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = audio.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(audio.master);
    src.start(t);
  }
  audio.chop = () => { noise(0.09, 0.5, 900); tone(140, 0.08, 'triangle', 0.25, 70); };
  audio.mine = () => { tone(900, 0.05, 'square', 0.12, 500); noise(0.05, 0.25, 2400); };
  audio.pickup = () => { tone(620, 0.09, 'sine', 0.22, 940); };
  audio.eat = () => { tone(300, 0.07, 'triangle', 0.25, 180); tone(240, 0.07, 'triangle', 0.2, 150); };
  audio.craft = () => { tone(520, 0.1, 'triangle', 0.25); setTimeout(() => tone(780, 0.14, 'triangle', 0.25), 90); };
  audio.place = () => { noise(0.12, 0.4, 500); tone(180, 0.1, 'triangle', 0.3, 90); };
  audio.hurt = () => { tone(220, 0.25, 'sawtooth', 0.3, 60); noise(0.15, 0.3, 700); };
  audio.swing = () => { noise(0.12, 0.2, 1800); };
  audio.hit = () => { tone(180, 0.1, 'square', 0.25, 90); noise(0.08, 0.3, 1000); };
  audio.growl = () => { tone(90, 0.7, 'sawtooth', 0.22, 55); tone(63, 0.7, 'sawtooth', 0.18, 48); };
  audio.wolfDie = () => { tone(320, 0.4, 'sawtooth', 0.2, 50); };
  audio.dawn = () => { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.2), i * 130)); };
  audio.dusk = () => { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.16), i * 130)); };
  audio.fire = () => { noise(0.05, 0.06, 600); };
  audio.denied = () => { tone(160, 0.15, 'square', 0.15, 120); };
  return audio;
}
