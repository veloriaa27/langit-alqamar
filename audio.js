/* Procedural Web Audio synthesizer for Langit Al-Qamar */
(() => {
  const STORAGE_KEY = "langit_alqamar_muted";

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.ambientGain = null;
      this.ambientTimer = null;
      this.ambientStep = 0;
      this.orbCombo = 0;
      this.lastOrbTime = 0;

      try {
        this.muted = localStorage.getItem(STORAGE_KEY) === "1";
      } catch {
        this.muted = false;
      }

      // Warm dusk Hijaz-inspired frequencies (D4 base)
      this.scale = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33, 622.25, 739.99];
      this.ambientNotes = [146.83, 220.0, 293.66, 369.99, 440.0, 466.16, 392.0, 369.99];
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);

        this.ambientGain = this.ctx.createGain();
        this.ambientGain.gain.value = 0.16;
        this.ambientGain.connect(this.masterGain);
      }

      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }

      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.startAmbient();
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      try {
        localStorage.setItem(STORAGE_KEY, this.muted ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, now, 0.04);
      }
      if (!this.muted) {
        this.unlock();
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    startAmbient() {
      if (this.ambientTimer || !this.ctx) return;

      const schedulePulse = () => {
        if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
        const now = this.ctx.currentTime;

        // Soft warm drone chord every few pulses
        if (this.ambientStep % 4 === 0) {
          this._playPad(146.83, 4.6, 0.12, now);
          this._playPad(220.0, 4.6, 0.08, now + 0.08);
        }

        // Delicate plucked starlight note
        const idx = (this.ambientStep * 3 + Math.floor(Math.random() * 2)) % this.ambientNotes.length;
        const freq = this.ambientNotes[idx] * (this.ambientStep % 6 === 5 ? 2 : 1);
        this._playHarp(freq, 2.2, 0.075, now + 0.05);

        this.ambientStep++;
      };

      schedulePulse();
      this.ambientTimer = window.setInterval(schedulePulse, 2100);
    }

    _playPad(freq, duration, peak, startTime) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(420, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + duration * 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambientGain);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.1);
    }

    _playHarp(freq, duration, peak, startTime) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startTime);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1600, startTime);
      filter.frequency.exponentialRampToValueAtTime(520, startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peak, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambientGain);

      osc.start(startTime);
      osc2.start(startTime);
      osc.stop(startTime + duration + 0.08);
      osc2.stop(startTime + duration + 0.08);
    }

    playJump(gravityDir = 1) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";

      const base = gravityDir > 0 ? 220 : 340;
      const end = gravityDir > 0 ? 410 : 210;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(end, now + 0.19);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    playGravityFlip(newGravityDir) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const freqs = newGravityDir < 0 ? [369.99, 554.37, 739.99] : [587.33, 440.0, 293.66];

      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.035;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f * 0.92, t);
        osc.frequency.exponentialRampToValueAtTime(f, t + 0.08);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.13 - i * 0.02, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    playOrb() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      if (now - this.lastOrbTime < 2.2) {
        this.orbCombo = Math.min(this.orbCombo + 1, this.scale.length - 1);
      } else {
        this.orbCombo = 2;
      }
      this.lastOrbTime = now;

      const freq = this.scale[this.orbCombo];
      [freq, freq * 1.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.045;
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.18 : 0.09, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.5);
      });
    }

    playCheckpoint() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [293.66, 369.99, 440.0, 587.33];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.075;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.7);
      });
    }

    playLand() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.07);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playHurt() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.32);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(132, now);
      osc2.frequency.exponentialRampToValueAtTime(52, now + 0.34);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 0.34);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.4);
      osc2.stop(now + 0.4);
    }

    playLevelComplete() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [293.66, 369.99, 440.0, 554.37, 587.33, 739.99];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.085;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.95);
      });
    }

    playVictory() {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const notes = [293.66, 369.99, 440.0, 466.16, 554.37, 587.33, 739.99, 880.0];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + i * 0.095;
        osc.type = "triangle";
        osc2.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        osc2.frequency.setValueAtTime(f * 0.5, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc2.start(t);
        osc.stop(t + 1.35);
        osc2.stop(t + 1.35);
      });
    }
  }

  window.QamarAudio = new SoundEngine();
})();
