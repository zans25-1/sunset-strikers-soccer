// Synthesized sound for Sunset Strikers, made with the Web Audio API.
// No audio files are shipped: every sound is built from oscillators and
// filtered noise, so the game loads nothing over the network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._cheerNodes = null;
  }

  // Created lazily on the first user gesture, so browsers allow playback.
  ensure() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  _tone(freq, seconds, type, gainValue, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  _noise(seconds, gainValue, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start(t0);
  }

  // A short thump when a foot meets the ball.
  kick(hard = false) {
    this._tone(hard ? 130 : 95, 0.09, 'sine', hard ? 0.5 : 0.3);
    this._noise(0.06, hard ? 0.25 : 0.12, 900);
  }

  // The referee's whistle: one blast for kickoff, two for full time.
  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      this._tone(2350, 0.32, 'square', 0.08, i * 0.45);
      this._tone(2480, 0.32, 'square', 0.05, i * 0.45);
    }
  }

  // A rising crowd roar that fades over a few seconds.
  cheer() {
    this._noise(2.6, 0.5, 1100);
    this._noise(2.2, 0.3, 2400);
    this._tone(660, 0.5, 'triangle', 0.06);
    this._tone(880, 0.5, 'triangle', 0.05, 0.12);
  }

  // A low murmur while the match runs, so the stands feel alive.
  startCrowdBed() {
    if (!this.ctx || this._cheerNodes) return;
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.045;
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start();
    this._cheerNodes = { source, gain };
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this._cheerNodes) this._cheerNodes.gain.gain.value = this.muted ? 0 : 0.045;
    return this.muted;
  }
}
