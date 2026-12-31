/* ============================================================
   ABECEDARIO SALVAJE · Sonido, ambiente y voz
   Todo el audio es procedural (Web Audio API) + voz del sistema.
   ============================================================ */
(function () {
  'use strict';
  const AV = (window.AV = window.AV || {});

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.ready = false;
      this.sfxOn = true;
      this.voiceOn = true;
      this.master = null;
      this.sfx = null;
      this.windGain = null;
      this.riverGain = null;
      this.riverLevel = 0;
      this.birdTimer = 3 + Math.random() * 4;
      this.musicTimer = 0;
      this.stepFlip = false;
      this.voices = [];
      this._loadVoices();
      if (window.speechSynthesis) {
        try {
          window.speechSynthesis.addEventListener('voiceschanged', () => this._loadVoices());
        } catch (e) { /* algunos navegadores no lo permiten */ }
      }
    }

    _loadVoices() {
      if (!window.speechSynthesis) return;
      try { this.voices = window.speechSynthesis.getVoices() || []; } catch (e) { this.voices = []; }
    }

    init() {
      if (this.ready) { this.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.sfxOn ? 0.9 : 0;
        this.master.connect(this.ctx.destination);
        this.sfx = this.ctx.createGain();
        this.sfx.gain.value = 0.9;
        this.sfx.connect(this.master);
        this.noiseBuffer = this._makeNoise(2.4);
        this._startAmbience();
        this.ready = true;
        this.resume();
      } catch (e) {
        this.ready = false;
      }
    }

    resume() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _makeNoise(seconds) {
      const len = Math.floor(this.ctx.sampleRate * seconds);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        data[i] = white * 0.55 + last * 2.4;
      }
      // Fundido en los extremos para que el bucle no chasquee.
      const fade = 2048;
      for (let i = 0; i < fade; i++) {
        const k = i / fade;
        data[i] *= k;
        data[len - 1 - i] *= k;
      }
      return buf;
    }

    _startAmbience() {
      const ctx = this.ctx;
      // Viento suave entre los árboles.
      const wind = ctx.createBufferSource();
      wind.buffer = this.noiseBuffer;
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 380;
      windFilter.Q.value = 0.4;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.070;
      wind.connect(windFilter).connect(windGain).connect(this.master);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.085;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 150;
      lfo.connect(lfoGain).connect(windFilter.frequency);
      lfo.start();
      wind.start();
      this.windGain = windGain;

      // Murmullo del río (el volumen depende de la cercanía).
      const river = ctx.createBufferSource();
      river.buffer = this.noiseBuffer;
      river.loop = true;
      river.playbackRate.value = 1.35;
      const riverFilter = ctx.createBiquadFilter();
      riverFilter.type = 'bandpass';
      riverFilter.frequency.value = 820;
      riverFilter.Q.value = 0.65;
      const riverGain = ctx.createGain();
      riverGain.gain.value = 0;
      river.connect(riverFilter).connect(riverGain).connect(this.master);
      river.start();
      this.riverGain = riverGain;

      // Melodía ambiental muy tenue (pentatónica) para dar calma.
      const notes = [196.0, 246.94, 293.66, 329.63, 392.0, 440.0];
      const playNote = () => {
        if (!this.sfxOn || document.hidden) return;
        const f = notes[Math.floor(Math.random() * notes.length)];
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.022, t + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
        o.connect(g).connect(this.master);
        o.start(t);
        o.stop(t + 3.3);
        // Armónico suave una octava arriba.
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.type = 'sine';
        o2.frequency.value = f * 2;
        g2.gain.setValueAtTime(0.0001, t + 0.1);
        g2.gain.exponentialRampToValueAtTime(0.008, t + 0.7);
        g2.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
        o2.connect(g2).connect(this.master);
        o2.start(t + 0.1);
        o2.stop(t + 2.7);
      };
      this._playNote = playNote;
    }

    setMuted(muted) {
      this.sfxOn = !muted;
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, t, 0.08);
    }

    setVoice(on) {
      this.voiceOn = !!on;
      if (!on) this.stopVoice();
    }

    /** Nivel 0..1 de cercanía al río para el sonido del agua. */
    updateAmbience(dt, riverProximity, insideRefuge) {
      if (!this.ready) return;
      this.riverLevel = riverProximity;
      if (this.riverGain) {
        const target = insideRefuge ? 0.02 : riverProximity * 0.16;
        this.riverGain.gain.setTargetAtTime(this.sfxOn ? target : 0, this.ctx.currentTime, 0.4);
      }
      if (this.windGain) {
        this.windGain.gain.setTargetAtTime(this.sfxOn ? (insideRefuge ? 0.035 : 0.07) : 0, this.ctx.currentTime, 0.6);
      }
      if (!this.sfxOn || document.hidden) return;
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 5 + Math.random() * 9;
        this._chirp();
      }
      this.musicTimer -= dt;
      if (this.musicTimer <= 0) {
        this.musicTimer = 7 + Math.random() * 8;
        if (this._playNote) this._playNote();
      }
    }

    _chirp() {
      if (!this.ctx) return;
      const base = 2100 + Math.random() * 900;
      const repeats = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < repeats; i++) {
        const t = this.ctx.currentTime + i * (0.12 + Math.random() * 0.04);
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(base * (0.95 + Math.random() * 0.1), t);
        o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.055);
        o.frequency.exponentialRampToValueAtTime(base * 1.05, t + 0.11);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.022, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(g).connect(this.master);
        o.start(t);
        o.stop(t + 0.14);
      }
    }

    // ---------- Efectos ----------
    _tone(freq, when, dur, type, vol, slideTo) {
      if (!this.ready || !this.sfxOn) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + when;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.025, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.sfx);
      o.start(t);
      o.stop(t + dur + 0.03);
    }

    _noise(when, dur, filterType, freq, vol) {
      if (!this.ready || !this.sfxOn) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + when;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = filterType;
      f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(this.sfx);
      src.start(t);
      src.stop(t + dur + 0.04);
    }

    click() { this._tone(680, 0, 0.06, 'triangle', 0.045, 860); }
    open() { this._tone(440, 0, 0.16, 'sine', 0.05, 620); this._tone(660, 0.06, 0.2, 'sine', 0.035, 880); }
    close() { this._tone(520, 0, 0.14, 'sine', 0.04, 360); }

    step(sprinting) {
      if (!this.ready || !this.sfxOn) return;
      this.stepFlip = !this.stepFlip;
      const freq = (sprinting ? 300 : 240) + (this.stepFlip ? 45 : 0) + Math.random() * 25;
      this._noise(0, sprinting ? 0.09 : 0.12, 'lowpass', freq, sprinting ? 0.11 : 0.075);
      if (this.stepFlip) this._noise(0.01, 0.05, 'bandpass', 1800, 0.018);
    }

    collect() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((f, i) => {
        this._tone(f, i * 0.085, 0.5, 'triangle', 0.11);
        this._tone(f * 2, i * 0.085, 0.3, 'sine', 0.03);
      });
      this._noise(0.35, 0.7, 'highpass', 4200, 0.035);
    }

    correct() {
      this._tone(659.25, 0, 0.18, 'triangle', 0.10);
      this._tone(783.99, 0.09, 0.2, 'triangle', 0.10);
      this._tone(1046.5, 0.18, 0.32, 'triangle', 0.11);
    }

    wrong() {
      this._tone(277.18, 0, 0.16, 'sine', 0.08, 246.94);
      this._tone(220, 0.11, 0.22, 'sine', 0.08, 196);
    }

    quizStart() {
      this._tone(392, 0, 0.2, 'sine', 0.07);
      this._tone(523.25, 0.12, 0.24, 'sine', 0.07);
      this._tone(659.25, 0.24, 0.34, 'triangle', 0.06);
    }

    quizComplete() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone(f, i * 0.11, 0.45, 'triangle', 0.11));
    }

    victory() {
      const seq = [392, 523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
      seq.forEach((f, i) => {
        this._tone(f, i * 0.14, 0.65, 'triangle', 0.10);
        this._tone(f * 0.5, i * 0.14, 0.7, 'sine', 0.06);
      });
      this._noise(0.95, 1.6, 'highpass', 4500, 0.03);
    }

    sparkle() { this._tone(1174.66, 0, 0.35, 'sine', 0.05); this._tone(1567.98, 0.07, 0.4, 'sine', 0.04); }
    growl() { this._tone(115, 0, 0.34, 'sawtooth', 0.04, 72); this._noise(0.28, 0.18, 'lowpass', 420, 0.025); }
    hiss() { this._noise(0.3, 0.2, 'highpass', 2600, 0.022); }

    // ---------- Voz ----------
    _pickVoice() {
      if (!this.voices.length) this._loadVoices();
      const es = this.voices.filter((v) => /^es/i.test(v.lang || ''));
      if (!es.length) return null;
      const preferred = ['es-ES', 'es-MX', 'es-US', 'es-419', 'es-AR', 'es-CO'];
      for (const lang of preferred) {
        const v = es.find((x) => (x.lang || '').toLowerCase() === lang.toLowerCase() && /google/i.test(x.name || ''));
        if (v) return v;
      }
      for (const lang of preferred) {
        const v = es.find((x) => (x.lang || '').toLowerCase() === lang.toLowerCase());
        if (v) return v;
      }
      return es[0];
    }

    speak(text, opts) {
      if (!this.voiceOn || !window.speechSynthesis) return false;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        const voice = this._pickVoice();
        if (voice) u.voice = voice;
        u.lang = voice ? voice.lang : 'es-ES';
        u.rate = opts && opts.rate ? opts.rate : 0.93;
        u.pitch = opts && opts.pitch ? opts.pitch : 1.03;
        u.volume = 1;
        if (opts && opts.onEnd) { u.onend = opts.onEnd; u.onerror = opts.onEnd; }
        window.speechSynthesis.speak(u);
        return true;
      } catch (e) {
        return false;
      }
    }

    stopVoice() {
      if (!window.speechSynthesis) return;
      try { window.speechSynthesis.cancel(); } catch (e) { /* nada */ }
    }
  }

  AV.AudioEngine = AudioEngine;
})();