// TAILWIND POST — generated sound, no audio files. A soft propeller hum
// whose pitch follows the throttle, wind noise in the ribbons, and small
// chimes for parcels, scrapes and the touchdown. M mutes.
export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
    this.windGain = null;
  }

  unlock() {
    if (this.ctx || typeof AudioContext === "undefined") return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = 82;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0;
    osc.connect(filter).connect(this.engineGain).connect(ctx.destination);
    osc.start();
    this.engine = osc;

    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 900;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    noise.connect(band).connect(this.windGain).connect(ctx.destination);
    noise.start();
  }

  update(world, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const on = flying && !this.muted;
    this.engine.frequency.setTargetAtTime(64 + world.throttle * 74 + world.speed * 0.22, t, 0.12);
    this.engineGain.gain.setTargetAtTime(on ? 0.028 + world.throttle * 0.03 : 0, t, 0.15);
    const windLevel = world.wind === "storm" ? 0.16 : world.wind === "calm" ? 0.02 : 0.075;
    this.windGain.gain.setTargetAtTime(on ? windLevel : 0, t, 0.2);
  }

  tone(freq, seconds, type = "sine", gain = 0.09, when = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const start = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  parcel() { this.tone(880, 0.16); this.tone(1318, 0.22, "sine", 0.08, 0.11); }
  scrape() { this.tone(140, 0.25, "square", 0.05); }
  storm() { this.tone(96, 0.3, "sawtooth", 0.045); }
  landed() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, "triangle", 0.09, i * 0.13)); }
  crashed() { this.tone(220, 0.5, "triangle", 0.1); this.tone(147, 0.7, "triangle", 0.09, 0.18); }
}
