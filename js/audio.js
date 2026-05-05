(function () {
  "use strict";

  const root = window.DoomRoulette = window.DoomRoulette || {};
  const U = root.Utils;

  class AudioSystem {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.ambientGain = null;
      this.started = false;
      this.lastHeartbeat = 0;
    }

    ensure() {
      if (this.ctx) return;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.62;
      this.master.connect(this.ctx.destination);
    }

    resume() {
      this.ensure();
      if (this.ctx && this.ctx.state !== "running") {
        this.ctx.resume();
      }
      if (!this.started) {
        this.started = true;
        this.startAmbient();
      }
    }

    startAmbient() {
      if (!this.ctx || this.ambientGain) return;
      const now = this.ctx.currentTime;
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.035;
      this.ambientGain.connect(this.master);

      const bass = this.ctx.createOscillator();
      bass.type = "sawtooth";
      bass.frequency.setValueAtTime(42, now);
      bass.detune.setValueAtTime(-8, now);
      const bassFilter = this.ctx.createBiquadFilter();
      bassFilter.type = "lowpass";
      bassFilter.frequency.value = 140;
      bass.connect(bassFilter);
      bassFilter.connect(this.ambientGain);
      bass.start();

      const fifth = this.ctx.createOscillator();
      fifth.type = "triangle";
      fifth.frequency.setValueAtTime(63, now);
      const fifthGain = this.ctx.createGain();
      fifthGain.gain.value = 0.25;
      fifth.connect(fifthGain);
      fifthGain.connect(this.ambientGain);
      fifth.start();

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.13;
      lfoGain.gain.value = 0.018;
      lfo.connect(lfoGain);
      lfoGain.connect(this.ambientGain.gain);
      lfo.start();
    }

    makePanner(x, y, listener) {
      if (!this.ctx) return null;
      const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      const gain = this.ctx.createGain();
      const lx = listener ? listener.x : 6.5;
      const ly = listener ? listener.y : 9.2;
      const dir = listener ? listener.dir : -Math.PI / 2;
      const dx = x - lx;
      const dy = y - ly;
      const dist = Math.max(0.5, Math.hypot(dx, dy));
      const rel = U.angleWrap(Math.atan2(dy, dx) - dir);
      const volume = U.clamp(1 / (0.45 + dist * 0.25), 0.18, 1.25);
      gain.gain.value = volume;
      if (pan) {
        pan.pan.value = U.clamp(Math.sin(rel), -1, 1);
        gain.connect(pan);
        pan.connect(this.master);
      } else {
        gain.connect(this.master);
      }
      return gain;
    }

    noise(duration, filterType, frequency, gainValue, x, y, listener) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const buffer = this.ctx.createBuffer(1, Math.max(1, Math.floor(this.ctx.sampleRate * duration)), this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        const fade = 1 - i / data.length;
        data[i] = (Math.random() * 2 - 1) * fade;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType || "bandpass";
      filter.frequency.value = frequency || 900;
      filter.Q.value = 0.8;
      const envelope = this.ctx.createGain();
      envelope.gain.setValueAtTime(gainValue || 0.5, now);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
      src.connect(filter);
      filter.connect(envelope);
      envelope.connect(this.makePanner(x || 6.5, y || 6.0, listener));
      src.start(now);
      src.stop(now + duration);
    }

    tone(freq, duration, type, gainValue, x, y, listener, slideTo) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainValue || 0.25, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.makePanner(x || 6.5, y || 6.0, listener));
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    play(name, x, y, listener) {
      this.resume();
      if (!this.ctx) return;
      switch (name) {
        case "blast":
          this.noise(0.42, "lowpass", 1200, 1.8, x, y, listener);
          this.noise(0.12, "highpass", 1800, 0.7, x, y, listener);
          this.tone(58, 0.2, "sawtooth", 0.6, x, y, listener, 32);
          break;
        case "blank":
          this.tone(530, 0.05, "square", 0.18, x, y, listener, 420);
          this.noise(0.08, "highpass", 2600, 0.13, x, y, listener);
          break;
        case "eject":
          this.tone(950, 0.07, "triangle", 0.22, x, y, listener, 430);
          this.tone(1700, 0.04, "square", 0.08, x, y, listener);
          break;
        case "load":
          this.tone(180, 0.06, "square", 0.16, x, y, listener);
          this.tone(420, 0.05, "triangle", 0.1, x, y, listener);
          break;
        case "saw":
          this.noise(0.32, "bandpass", 1800, 0.42, x, y, listener);
          this.tone(140, 0.3, "sawtooth", 0.14, x, y, listener, 110);
          break;
        case "cuffs":
          this.tone(1800, 0.04, "square", 0.18, x, y, listener);
          this.tone(840, 0.08, "square", 0.12, x, y, listener);
          break;
        case "phone":
          this.tone(930, 0.06, "square", 0.13, x, y, listener);
          window.setTimeout(() => this.tone(1240, 0.06, "square", 0.1, x, y, listener), 90);
          break;
        case "heal":
          this.tone(220, 0.12, "triangle", 0.16, x, y, listener, 330);
          this.tone(440, 0.18, "triangle", 0.1, x, y, listener, 660);
          break;
        case "hurt":
          this.noise(0.2, "lowpass", 700, 0.55, x, y, listener);
          this.tone(96, 0.24, "sawtooth", 0.28, x, y, listener, 46);
          break;
        case "item":
          this.tone(320, 0.08, "square", 0.1, x, y, listener, 520);
          break;
        case "chapter":
          this.tone(49, 1.2, "sawtooth", 0.23, x, y, listener, 38);
          this.tone(147, 0.8, "triangle", 0.08, x, y, listener, 98);
          break;
        default:
          this.tone(260, 0.08, "square", 0.1, x, y, listener);
      }
    }

    heartbeat(intensity) {
      this.resume();
      if (!this.ctx) return;
      const now = performance.now();
      if (now - this.lastHeartbeat < 460) return;
      this.lastHeartbeat = now;
      const gain = 0.12 + U.clamp(intensity || 0, 0, 1) * 0.22;
      this.tone(70, 0.09, "sine", gain, 6.5, 9.1, { x: 6.5, y: 9.1, dir: -Math.PI / 2 }, 52);
      window.setTimeout(() => this.tone(62, 0.08, "sine", gain * 0.8, 6.5, 9.1, { x: 6.5, y: 9.1, dir: -Math.PI / 2 }, 48), 170);
    }
  }

  root.AudioSystem = AudioSystem;
})();
