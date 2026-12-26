import type { DronePreset } from "./drone-sim-config";

export interface SpatialAudioContext {
  lat: number;
  lng: number;
  aglMeters: number;
  altMsl: number;
  speedKmh: number;
  nightFactor: number; // 0 = day, 1 = night
}

/**
 * Full Spatial Environmental Audio Synthesizer (100% Web Audio API — Zero External MP3 Files)
 * 1. Dynamic 4-rotor harmonic motor & propeller synth (scales with throttle, airspeed & drone preset)
 * 2. Aerodynamic mountain wind rush (scales with airspeed & altitude)
 * 3. Location & time-aware Spatial Ambience with AGL attenuation:
 *    - River water murmur (Ngarai Sianok / Batang Sianok & Danau Maninjau)
 *    - Tropical highland forest bird chirps (Morning / Daytime)
 *    - Night crickets chorus (Nighttime)
 *    - Soft Pasar Pakan Sinayan & Nagari village murmur (Daytime near settlements)
 * 4. ESC startup chime, cockpit confirmation beeps & ground touch thud SFX
 */
export class DroneAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private envGain: GainNode | null = null;

  // Rotor synth nodes
  private rotorGain: GainNode | null = null;
  private rotorFilter: BiquadFilterNode | null = null;
  private oscMain: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscBladeBeat: OscillatorNode | null = null;

  // Wind rush nodes
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;

  // Spatial river water nodes
  private riverGain: GainNode | null = null;
  private riverFilter: BiquadFilterNode | null = null;
  private riverSource: AudioBufferSourceNode | null = null;

  // Spatial night cricket chorus nodes
  private cricketGain: GainNode | null = null;
  private cricketOsc: OscillatorNode | null = null;
  private cricketLfo: OscillatorNode | null = null;
  private cricketLfoGain: GainNode | null = null;

  // Spatial Nagari / Pasar Pakan Sinayan warm ambient murmur nodes
  private villageGain: GainNode | null = null;
  private villageFilter: BiquadFilterNode | null = null;
  private villageSource: AudioBufferSourceNode | null = null;

  private muted = false;
  private envEnabled = true;
  private initialized = false;
  private nextBirdTime = 0;

  public init(): void {
    if (typeof window === "undefined") return;
    if (this.initialized && this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : 0.36;
    masterGain.connect(ctx.destination);

    const envGain = ctx.createGain();
    envGain.gain.value = this.envEnabled ? 1.0 : 0.0;
    envGain.connect(masterGain);

    // 1. 4-Rotor Harmonic Synth Chain
    const rotorFilter = ctx.createBiquadFilter();
    rotorFilter.type = "lowpass";
    rotorFilter.frequency.value = 420;
    rotorFilter.Q.value = 2.2;

    const rotorGain = ctx.createGain();
    rotorGain.gain.value = 0.0001;

    const oscMain = ctx.createOscillator();
    oscMain.type = "sawtooth";
    oscMain.frequency.value = 110;

    const oscHarmonic = ctx.createOscillator();
    oscHarmonic.type = "triangle";
    oscHarmonic.frequency.value = 221.5;

    const oscSub = ctx.createOscillator();
    oscSub.type = "sine";
    oscSub.frequency.value = 55;

    // Slight detuned 4-prop phase beating for authentic quadcopter shimmer
    const oscBladeBeat = ctx.createOscillator();
    oscBladeBeat.type = "triangle";
    oscBladeBeat.frequency.value = 113.4;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.45;
    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.48;
    const beatGain = ctx.createGain();
    beatGain.gain.value = 0.32;

    oscMain.connect(rotorFilter);
    oscHarmonic.connect(harmGain);
    harmGain.connect(rotorFilter);
    oscSub.connect(subGain);
    subGain.connect(rotorFilter);
    oscBladeBeat.connect(beatGain);
    beatGain.connect(rotorFilter);

    rotorFilter.connect(rotorGain);
    rotorGain.connect(masterGain);

    oscMain.start();
    oscHarmonic.start();
    oscSub.start();
    oscBladeBeat.start();

    // Shared 2-second pink/brown noise buffer for wind, river & village wash
    const bufferSize = ctx.sampleRate * 2;
    const pinkBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const pinkData = pinkBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      pinkData[i] = (lastOut + 0.045 * white) / 1.045;
      lastOut = pinkData[i];
      pinkData[i] *= 2.8;
    }

    // Sparkling water noise buffer (higher frequency babble modulation)
    const waterBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const waterData = waterBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / ctx.sampleRate;
      const bubble = 0.55 + 0.45 * Math.sin(t * 17.0) * Math.cos(t * 9.3);
      waterData[i] = (Math.random() * 2 - 1) * bubble * 0.65;
    }

    // 2. Mountain Wind Rush
    const windSource = ctx.createBufferSource();
    windSource.buffer = pinkBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 380;
    windFilter.Q.value = 0.72;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.0001;

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    windSource.start();

    // 3. Spatial River Water Murmur (Ngarai Sianok / Danau Maninjau)
    const riverSource = ctx.createBufferSource();
    riverSource.buffer = waterBuffer;
    riverSource.loop = true;

    const riverFilter = ctx.createBiquadFilter();
    riverFilter.type = "bandpass";
    riverFilter.frequency.value = 1150;
    riverFilter.Q.value = 1.1;

    const riverGain = ctx.createGain();
    riverGain.gain.value = 0.0001;

    riverSource.connect(riverFilter);
    riverFilter.connect(riverGain);
    riverGain.connect(envGain);
    riverSource.start();

    // 4. Spatial Night Crickets Chorus (4.25 kHz rhythmic harmonic trill)
    const cricketOsc = ctx.createOscillator();
    cricketOsc.type = "sine";
    cricketOsc.frequency.value = 4250;

    const cricketPulseGain = ctx.createGain();
    cricketPulseGain.gain.value = 0.5;

    const cricketLfo = ctx.createOscillator();
    cricketLfo.type = "square";
    cricketLfo.frequency.value = 5.6;

    const cricketLfoGain = ctx.createGain();
    cricketLfoGain.gain.value = 0.48;

    const cricketGain = ctx.createGain();
    cricketGain.gain.value = 0.0001;

    cricketLfo.connect(cricketLfoGain);
    cricketLfoGain.connect(cricketPulseGain.gain);
    cricketOsc.connect(cricketPulseGain);
    cricketPulseGain.connect(cricketGain);
    cricketGain.connect(envGain);

    cricketOsc.start();
    cricketLfo.start();

    // 5. Spatial Pasar Pakan Sinayan / Nagari Village Soft Murmur
    const villageSource = ctx.createBufferSource();
    villageSource.buffer = pinkBuffer;
    villageSource.loop = true;

    const villageFilter = ctx.createBiquadFilter();
    villageFilter.type = "bandpass";
    villageFilter.frequency.value = 520;
    villageFilter.Q.value = 1.8;

    const villageGain = ctx.createGain();
    villageGain.gain.value = 0.0001;

    villageSource.connect(villageFilter);
    villageFilter.connect(villageGain);
    villageGain.connect(envGain);
    villageSource.start();

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.envGain = envGain;
    this.rotorGain = rotorGain;
    this.rotorFilter = rotorFilter;
    this.oscMain = oscMain;
    this.oscHarmonic = oscHarmonic;
    this.oscSub = oscSub;
    this.oscBladeBeat = oscBladeBeat;
    this.windGain = windGain;
    this.windFilter = windFilter;
    this.windSource = windSource;
    this.riverGain = riverGain;
    this.riverFilter = riverFilter;
    this.riverSource = riverSource;
    this.cricketGain = cricketGain;
    this.cricketOsc = cricketOsc;
    this.cricketLfo = cricketLfo;
    this.cricketLfoGain = cricketLfoGain;
    this.villageGain = villageGain;
    this.villageFilter = villageFilter;
    this.villageSource = villageSource;
    this.initialized = true;
    this.nextBirdTime = ctx.currentTime + 1.5;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.36,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public setEnvironmentEnabled(enabled: boolean): void {
    this.envEnabled = enabled;
    if (this.ctx && this.envGain) {
      this.envGain.gain.setTargetAtTime(
        enabled ? 1.0 : 0.0,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isEnvironmentEnabled(): boolean {
    return this.envEnabled;
  }

  private triggerForestBirdChirp(volume: number): void {
    if (!this.ctx || !this.envGain || this.muted || !this.envEnabled || volume < 0.015) return;
    const t = this.ctx.currentTime;
    const base = 2400 + Math.random() * 1400;
    const notes = Math.random() > 0.45 ? 3 : 2;
    for (let i = 0; i < notes; i++) {
      const start = t + i * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(
        base * (1.18 + Math.random() * 0.24),
        start + 0.045
      );
      osc.frequency.exponentialRampToValueAtTime(base * 0.92, start + 0.095);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume * 0.14, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.098);

      osc.connect(gain);
      gain.connect(this.envGain);
      osc.start(start);
      osc.stop(start + 0.105);
    }
  }

  public updateFlight(
    preset: DronePreset,
    throttlePower: number,
    spatial: SpatialAudioContext,
    active: boolean
  ): void {
    if (!this.initialized || !this.ctx || !this.rotorGain || !this.rotorFilter) return;
    if (
      !this.oscMain ||
      !this.oscHarmonic ||
      !this.oscSub ||
      !this.oscBladeBeat ||
      !this.windGain ||
      !this.windFilter ||
      !this.riverGain ||
      !this.cricketGain ||
      !this.villageGain
    ) {
      return;
    }

    const t = this.ctx.currentTime;
    if (!active) {
      this.rotorGain.gain.setTargetAtTime(0.0001, t, 0.12);
      this.windGain.gain.setTargetAtTime(0.0001, t, 0.12);
      this.riverGain.gain.setTargetAtTime(0.0001, t, 0.15);
      this.cricketGain.gain.setTargetAtTime(0.0001, t, 0.15);
      this.villageGain.gain.setTargetAtTime(0.0001, t, 0.15);
      return;
    }

    // 1. Dynamic 4-Rotor Synth
    const power = Math.min(1, Math.max(0.1, throttlePower));
    const speedNorm = Math.min(1, spatial.speedKmh / Math.max(30, preset.maxSpeedKmh));
    const freq =
      preset.baseFreqHz +
      (preset.maxFreqHz - preset.baseFreqHz) * (power * 0.78 + speedNorm * 0.22);

    const harmRatio =
      preset.audioTone === "scream"
        ? 2.98
        : preset.audioTone === "smooth"
        ? 1.99
        : 2.02;
    const cutoff =
      preset.audioTone === "scream"
        ? 980 + power * 2200
        : preset.audioTone === "smooth"
        ? 310 + power * 520
        : 450 + power * 920;
    const rotorVol =
      (preset.audioTone === "smooth" ? 0.12 : preset.audioTone === "scream" ? 0.15 : 0.14) *
      (0.45 + power * 0.65);

    this.oscMain.frequency.setTargetAtTime(freq, t, 0.05);
    this.oscHarmonic.frequency.setTargetAtTime(freq * harmRatio, t, 0.05);
    this.oscSub.frequency.setTargetAtTime(freq * 0.5, t, 0.06);
    this.oscBladeBeat.frequency.setTargetAtTime(freq * 1.032, t, 0.05);
    this.rotorFilter.frequency.setTargetAtTime(cutoff, t, 0.06);
    this.rotorGain.gain.setTargetAtTime(rotorVol, t, 0.06);

    // 2. Aerodynamic Mountain Wind
    const altFactor = Math.min(1, Math.max(0, (spatial.altMsl - 850) / 1400));
    const aglFactor = Math.min(1, Math.max(0, spatial.aglMeters / 220));
    const windLevel = Math.min(0.44, speedNorm * 0.34 + aglFactor * 0.08 + altFactor * 0.08);
    const windCutoff = 260 + speedNorm * 950 + altFactor * 300;
    this.windGain.gain.setTargetAtTime(Math.max(0.005, windLevel), t, 0.1);
    this.windFilter.frequency.setTargetAtTime(windCutoff, t, 0.1);

    // 3. Spatial Attenuation by AGL & Geographic Proximity
    const lowAltAtten = Math.max(0, 1 - spatial.aglMeters / 135);
    const nearNgaraiDist = Math.hypot((spatial.lat - -0.3095) * 111320, (spatial.lng - 100.365) * 111320);
    const nearManinjau = spatial.lng < 100.24 && spatial.altMsl < 760 ? 1 : 0;
    const riverProx = Math.max(nearManinjau, Math.max(0, 1 - nearNgaraiDist / 950));
    const riverLevel = Math.min(0.24, riverProx * lowAltAtten * 0.24);
    this.riverGain.gain.setTargetAtTime(Math.max(0.0001, riverLevel), t, 0.2);

    // Night crickets chorus
    const cricketAtten = Math.max(0, 1 - spatial.aglMeters / 180) * Math.max(0, (spatial.nightFactor - 0.35) / 0.65);
    const cricketLevel = Math.min(0.075, cricketAtten * 0.075);
    this.cricketGain.gain.setTargetAtTime(Math.max(0.0001, cricketLevel), t, 0.25);

    // Pasar Pakan Sinayan (-0.3155, 100.3585) & Nagari settlements warm murmur during daytime
    const nearPasarDist = Math.hypot((spatial.lat - -0.3155) * 111320, (spatial.lng - 100.3585) * 111320);
    const nearNagariDist = Math.hypot((spatial.lat - -0.3138) * 111320, (spatial.lng - 100.3595) * 111320);
    const villageProx = Math.max(
      Math.max(0, 1 - nearPasarDist / 620),
      Math.max(0, 1 - nearNagariDist / 850) * 0.7
    );
    const dayFactor = Math.max(0, 1 - spatial.nightFactor * 1.4);
    const villageLevel = Math.min(0.14, villageProx * lowAltAtten * dayFactor * 0.14);
    this.villageGain.gain.setTargetAtTime(Math.max(0.0001, villageLevel), t, 0.22);

    // Morning & Daytime Forest Bird Calls (organic spatial timer)
    if (
      this.envEnabled &&
      dayFactor > 0.3 &&
      spatial.aglMeters < 170 &&
      t >= this.nextBirdTime
    ) {
      const birdAtten = Math.max(0, 1 - spatial.aglMeters / 170) * dayFactor;
      this.triggerForestBirdChirp(birdAtten);
      this.nextBirdTime = t + 2.2 + Math.random() * 4.5;
    }
  }

  public playStartup(): void {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t + idx * 0.085);
      gain.gain.setValueAtTime(0.001, t + idx * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.18, t + idx * 0.085 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.085 + 0.09);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + idx * 0.085);
      osc.stop(t + idx * 0.085 + 0.1);
    });
  }

  public playBeep(variant: "confirm" | "camera" | "mark" = "confirm"): void {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs =
      variant === "mark" ? [880, 1174.66] : variant === "camera" ? [740] : [620];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t + idx * 0.07);
      g.gain.setValueAtTime(0.001, t + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.15, t + idx * 0.07 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.07 + 0.075);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.085);
    });
  }

  public playThud(intensity = 0.6): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.14);

    const vol = Math.min(0.42, 0.16 + intensity * 0.28);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public dispose(): void {
    try {
      this.oscMain?.stop();
      this.oscHarmonic?.stop();
      this.oscSub?.stop();
      this.oscBladeBeat?.stop();
      this.windSource?.stop();
      this.riverSource?.stop();
      this.cricketOsc?.stop();
      this.cricketLfo?.stop();
      this.villageSource?.stop();
      this.ctx?.close();
    } catch {}
    this.ctx = null;
    this.initialized = false;
  }
}
