// Lantern Tide — all sound is synthesised with WebAudio; no audio files.
// A soft plucked-string loop under gentle water noise, plus one-shot effects.

export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; this.musicTimer = 0; this.step = 0; }

  ensureStarted() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaterNoise();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  noiseBurst(dur, vol, filterFreq, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.max(1, (dur * this.ctx.sampleRate) | 0);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(t);
  }

  startWaterNoise() {
    const len = 2 * this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    this.waterGain = this.ctx.createGain(); this.waterGain.gain.value = 0.05;
    const lfo = this.ctx.createOscillator(), lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.13; lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain); lfoGain.connect(this.waterGain.gain);
    src.connect(filter); filter.connect(this.waterGain); this.waterGain.connect(this.master);
    src.start(); lfo.start();
  }

  // Called every frame; plays a sparse pentatonic pluck pattern.
  updateMusic(dt, mood) {
    if (!this.ctx || this.muted) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = mood === 'reel' ? 0.34 : 0.62;
    const scale = [262, 294, 330, 392, 440, 523, 587];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 2];
    const note = scale[pattern[this.step % pattern.length] % scale.length];
    this.step++;
    if (this.step % 4 !== 0) this.tone(note, 0.9, 'triangle', 0.045);
    if (this.step % 8 === 0) this.tone(note / 2, 1.6, 'sine', 0.05);
  }

  castWhoosh()  { this.noiseBurst(0.35, 0.12, 900); }
  splash(big)   { this.noiseBurst(big ? 0.5 : 0.28, big ? 0.3 : 0.16, 700); this.tone(180, 0.18, 'sine', 0.06, 90); }
  nibble()      { this.tone(880, 0.09, 'sine', 0.08); }
  biteAlarm()   { this.tone(1175, 0.14, 'square', 0.07); this.tone(1175, 0.14, 'square', 0.07, null, 0.16); }
  hookSet()     { this.tone(520, 0.2, 'triangle', 0.16, 880); this.noiseBurst(0.2, 0.14, 1200); }
  reelClick()   { this.noiseBurst(0.03, 0.05, 2400); }
  lineStrain()  { this.tone(140, 0.25, 'sawtooth', 0.035, 190); }
  lineSnap()    { this.tone(900, 0.3, 'square', 0.1, 120); this.noiseBurst(0.2, 0.15, 1800); }
  escaped()     { this.tone(392, 0.35, 'triangle', 0.12, 262); }
  coin()        { this.tone(1319, 0.12, 'square', 0.06); this.tone(1760, 0.22, 'square', 0.06, null, 0.09); }
  buy()         { this.coin(); this.tone(880, 0.18, 'triangle', 0.1, null, 0.05); }
  denied()      { this.tone(196, 0.22, 'square', 0.07); }
  fanfare(rarity) {
    const base = [523, 587, 659, 784, 1047];
    const notes = rarity >= 3 ? base.concat([1319, 1568]) : base.slice(0, 3 + rarity);
    notes.forEach((n, i) => this.tone(n, 0.5, 'triangle', 0.13, null, i * 0.11));
    if (rarity >= 2) this.noiseBurst(0.6, 0.06, 5000, 0.2);
  }
  gull()        { this.tone(1400, 0.28, 'sine', 0.025, 950); }
}
