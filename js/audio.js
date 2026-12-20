const AUDIO_PREFS_KEY = "galactic_invaders_audio_prefs_v1";

// Musical scale & progression: Am - F - C - G (uplifting cosmic synthwave, 128 BPM)
const PROGRESSION = [
  { root: 110.0, chord: [220.0, 261.63, 329.63, 440.0], arp: [440.0, 523.25, 659.25, 523.25] }, // Am
  { root: 87.31, chord: [174.61, 220.0, 261.63, 349.23], arp: [349.23, 440.0, 523.25, 440.0] }, // F
  { root: 130.81, chord: [261.63, 329.63, 392.0, 523.25], arp: [523.25, 659.25, 783.99, 659.25] }, // C
  { root: 98.0, chord: [196.0, 246.94, 293.66, 392.0], arp: [392.0, 493.88, 587.33, 493.88] }, // G
];

// 32-step melodic lead (16th/8th feel across 4 bars, null = rest)
const LEAD_A = [
  659.25, null, 783.99, null, 880.0, null, 783.99, 659.25,
  523.25, null, 587.33, null, 659.25, null, null, null,
  523.25, null, 659.25, null, 783.99, null, 659.25, 523.25,
  587.33, null, 493.88, null, 392.0, null, null, null,
];

const LEAD_B = [
  880.0, null, 783.99, null, 659.25, null, 783.99, 880.0,
  1046.5, null, 880.0, null, 783.99, null, null, null,
  783.99, null, 659.25, null, 523.25, null, 587.33, 659.25,
  587.33, null, 659.25, null, 783.99, null, null, null,
];

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.musicVolume = 0.45;
    this.noiseBuffer = null;

    this.sfxGain = null;
    this.musicGain = null;
    this.delayNode = null;

    this.musicTimer = null;
    this.musicStep = 0;
    this.nextNoteTime = 0;
    this.bossMode = false;

    this._loadPrefs();
  }

  _loadPrefs() {
    try {
      const raw = localStorage.getItem(AUDIO_PREFS_KEY);
      if (!raw) return;
      const prefs = JSON.parse(raw);
      if (typeof prefs.muted === "boolean") this.muted = prefs.muted;
      if (typeof prefs.musicEnabled === "boolean") this.musicEnabled = prefs.musicEnabled;
      if (typeof prefs.musicVolume === "number") {
        this.musicVolume = Math.max(0, Math.min(1, prefs.musicVolume));
      }
    } catch {
      // Ignore storage errors
    }
  }

  _savePrefs() {
    try {
      localStorage.setItem(
        AUDIO_PREFS_KEY,
        JSON.stringify({
          muted: this.muted,
          musicEnabled: this.musicEnabled,
          musicVolume: this.musicVolume,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : 1;
      this.sfxGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this._effectiveMusicGain();
      this.musicGain.connect(this.ctx.destination);

      // Subtle space echo for lead & arps
      this.delayNode = this.ctx.createDelay(0.5);
      this.delayNode.delayTime.value = 0.23;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.28;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = "lowpass";
      delayFilter.frequency.value = 2400;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(fb);
      fb.connect(this.delayNode);
      delayFilter.connect(this.musicGain);
    }

    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    if (this.musicEnabled && !this.musicTimer) {
      this.startMusic();
    }
  }

  _effectiveMusicGain() {
    if (this.muted || !this.musicEnabled) return 0;
    return this.musicVolume * 0.55;
  }

  _syncGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this._effectiveMusicGain(), now, 0.04);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    this._syncGains();
    this._savePrefs();
    return this.muted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.unlock();
      this.startMusic();
    }
    this._syncGains();
    this._savePrefs();
    return this.musicEnabled;
  }

  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, Number(val)));
    if (this.musicVolume > 0 && !this.musicEnabled) {
      this.musicEnabled = true;
      this.unlock();
    }
    this._syncGains();
    this._savePrefs();
  }

  setBossMusic(active) {
    this.bossMode = Boolean(active);
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.musicTimer = setInterval(() => this._scheduleMusic(), 40);
  }

  _scheduleMusic() {
    if (!this.ctx || this.ctx.state !== "running") return;
    if (!this.musicEnabled || this.muted || this.musicVolume <= 0.001) {
      // Keep playhead aligned cleanly while silent
      this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.05);
      return;
    }

    const bpm = this.bossMode ? 138 : 126;
    const stepDur = 60 / bpm / 2; // 8th-note steps

    while (this.nextNoteTime < this.ctx.currentTime + 0.16) {
      this._playMusicStep(this.musicStep, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.musicStep = (this.musicStep + 1) % 64;
    }
  }

  _playMusicStep(step, t, stepDur) {
    const bar = Math.floor(step / 8) % 4;
    const prog = PROGRESSION[bar];
    const inBar = step % 8;

    // 1. Warm rolling synthwave bass (octave pulse on 8th notes)
    const bassFreq = inBar % 2 === 0 ? prog.root : prog.root * 2;
    this._musicBass(bassFreq, t, stepDur * 0.88);

    // 2. Soft cosmic pad chord on start of each bar
    if (inBar === 0) {
      for (const freq of prog.chord) {
        this._musicPad(freq, t, stepDur * 7.6);
      }
    }

    // 3. Shimmering arpeggio
    const arpFreq = prog.arp[step % prog.arp.length] * (this.bossMode && step % 8 >= 4 ? 1.5 : 1);
    this._musicArp(arpFreq, t, stepDur * 0.72);

    // 4. Catchy retro lead melody (alternating phrase A and B)
    const phrase = step < 32 ? LEAD_A : LEAD_B;
    const leadFreq = phrase[step % 32];
    if (leadFreq) {
      const nextStepIsRest = phrase[(step + 1) % 32] === null;
      const dur = nextStepIsRest ? stepDur * 1.7 : stepDur * 0.9;
      this._musicLead(leadFreq, t, dur);
    }

    // 5. Crisp retro drums (kick on 0 & 4, snare on 2 & 6 or 4, soft hi-hat offbeats)
    if (inBar === 0 || inBar === 4 || (this.bossMode && inBar === 6)) {
      this._musicKick(t);
    }
    if (inBar === 2 || inBar === 6) {
      this._musicSnare(t);
    }
    if (inBar % 2 === 1) {
      this._musicHat(t);
    }
  }

  _musicBass(freq, t, dur) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, t);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(190, t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _musicPad(freq, t, dur) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.032, t + 0.18);
    gain.gain.setValueAtTime(0.028, t + dur * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  _musicArp(freq, t, dur) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.055, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(gain);
    gain.connect(this.musicGain);
    if (this.delayNode) gain.connect(this.delayNode);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _musicLead(freq, t, dur) {
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    osc2.type = "square";
    osc2.frequency.setValueAtTime(freq * 1.003, t);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2600, t);
    filter.frequency.exponentialRampToValueAtTime(1200, t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.065, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (this.delayNode) gain.connect(this.delayNode);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
  }

  _musicKick(t) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(128, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.12);

    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  _musicSnare(t) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1700, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(t);
    src.stop(t + 0.11);
  }

  _musicHat(t) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(6500, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.026, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(t);
    src.stop(t + 0.05);
  }

  _createNoiseBuffer() {
    const length = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _tone(type, startFreq, endFreq, duration, volume = 0.12, delay = 0) {
    if (this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, filterFreq, volume = 0.15, delay = 0) {
    if (this.muted || !this.ctx || !this.noiseBuffer || !this.sfxGain) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  shoot(heavy = false) {
    if (heavy) {
      this._tone("sawtooth", 560, 140, 0.11, 0.07);
      this._tone("square", 320, 95, 0.12, 0.05);
    } else {
      this._tone("square", 980, 260, 0.085, 0.055);
    }
  }

  enemyHit() {
    this._tone("triangle", 420, 180, 0.06, 0.06);
  }

  explosion(large = false) {
    if (large) {
      this._noise(0.5, 950, 0.22);
      this._tone("sawtooth", 140, 32, 0.48, 0.18);
      this._tone("square", 240, 48, 0.35, 0.12, 0.06);
    } else {
      this._noise(0.22, 1300, 0.13);
      this._tone("sawtooth", 210, 45, 0.2, 0.1);
    }
  }

  powerUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this._tone("triangle", n, n * 1.03, 0.09, 0.11, idx * 0.055));
  }

  shieldBlock() {
    this._tone("sine", 620, 960, 0.12, 0.12);
    this._tone("triangle", 340, 680, 0.14, 0.08, 0.02);
  }

  playerHit() {
    this._noise(0.35, 800, 0.22);
    this._tone("sawtooth", 300, 52, 0.34, 0.18);
  }

  bossWarning() {
    for (let i = 0; i < 3; i++) {
      this._tone("sawtooth", 220, 440, 0.18, 0.11, i * 0.24);
      this._tone("sawtooth", 440, 180, 0.18, 0.1, i * 0.24 + 0.12);
    }
  }

  waveClear() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => this._tone("square", n, n, 0.12, 0.075, idx * 0.08));
  }

  gameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => this._tone("sawtooth", n, n * 0.94, 0.22, 0.1, idx * 0.16));
  }
}

export const sound = new SoundEngine();
