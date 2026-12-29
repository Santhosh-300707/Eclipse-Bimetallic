/**
 * Procedural Web Audio API manager for UMBRA-PENUMBRA.
 * Provides ambient observatory music, interaction SFX, volume/mute controls,
 * and graceful fallback when audio is unavailable or blocked by autoplay rules.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.ambientOscs = [];
    this.available = false;
    this.ambientRunning = false;

    this.volume = 0.7;
    this.muted = false;
    this.sfxEnabled = true;
    this.musicEnabled = true;
  }

  /**
   * Lazily initializes AudioContext on first user gesture.
   */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.available;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        this.available = false;
        return false;
      }

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.08;
      this.ambientGain.connect(this.masterGain);

      this.available = true;
      if (this.musicEnabled) {
        this.startAmbient();
      }
      return true;
    } catch {
      this.available = false;
      return false;
    }
  }

  applySettings({ sfx = true, music = true, volume = 0.7, muted = false } = {}) {
    this.sfxEnabled = Boolean(sfx);
    this.musicEnabled = Boolean(music);
    this.volume = Math.max(0, Math.min(1, Number(volume)));
    this.muted = Boolean(muted);

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }

    if (this.musicEnabled && !this.muted) {
      if (this.ctx) this.startAmbient();
    } else {
      this.stopAmbient();
    }
  }

  startAmbient() {
    if (!this.available || !this.ctx || this.ambientRunning || !this.musicEnabled) return;

    try {
      // Deep navy/purple space chord drone (A2, E3, B3)
      const freqs = [110, 164.81, 246.94];
      this.ambientOscs = freqs.map((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 420 + idx * 120;

        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.value = freq;
        osc.connect(filter);
        filter.connect(this.ambientGain);
        osc.start();
        return osc;
      });
      this.ambientRunning = true;
    } catch {
      this.ambientRunning = false;
    }
  }

  stopAmbient() {
    if (!this.ambientRunning) return;
    for (const osc of this.ambientOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillators
      }
    }
    this.ambientOscs = [];
    this.ambientRunning = false;
  }

  _playTone(freq, duration = 0.12, type = "sine", gainVal = 0.12, endFreq = null) {
    if (!this.sfxEnabled || this.muted) return;
    if (!this.unlock() || !this.ctx || !this.masterGain) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Fail gracefully if audio cannot play
    }
  }

  playClick() {
    this._playTone(520, 0.06, "triangle", 0.08, 640);
  }

  playInteract() {
    this._playTone(360, 0.14, "sine", 0.11, 540);
  }

  playFail() {
    this._playTone(190, 0.22, "sawtooth", 0.08, 120);
  }

  playLatchActivate() {
    this._playTone(440, 0.16, "triangle", 0.12, 660);
    setTimeout(() => this._playTone(660, 0.24, "sine", 0.14, 880), 90);
  }

  playLevelComplete() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      setTimeout(() => this._playTone(n, 0.28, "triangle", 0.12), i * 110);
    });
  }
}
