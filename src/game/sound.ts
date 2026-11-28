// Professional Web Audio synthesizer: 4 distinct bike engine profiles (70cc, 125cc, 250cc Heavy, 1000cc Super),
// dynamic wind rush sound, police siren, coin ching, petrol refill, shortcut turbo, crash & victory fanfare.

import { EngineProfile } from './config';

class SoundEngine {
  private ctx: AudioContext | null = null;

  // Engine synth nodes
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private enginePulseLfo: OscillatorNode | null = null;
  private enginePulseGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineProfile: EngineProfile = '70cc';
  private engineRunning = false;

  // Dynamic wind rush layer (gets louder & airier at higher km/h)
  private windSource: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  // Police siren nodes
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenRunning = false;

  // Rain ambience loop nodes (Step 9 Rainy Karachi)
  private rainSource: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainRunning = false;

  // Quieter night ambient volume scale (Step 9 Night Karachi)
  private nightQuietScale = 1.0;

  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getProfileParams(profile: EngineProfile) {
    switch (profile) {
      case '70cc':
        // Halki phat-phat single-cylinder thump
        return {
          osc1Type: 'triangle' as OscillatorType,
          osc2Type: 'sawtooth' as OscillatorType,
          baseFreq: 50,
          maxFreqAdd: 36,
          harmonicRatio: 0.5,
          lfoRateBase: 9.5,
          lfoRateAdd: 11,
          lfoDepth: 0.015,
          filterBase: 190,
          filterAdd: 180,
          volume: 0.044,
        };
      case '125cc':
        // Tez snappy CG-125 bark
        return {
          osc1Type: 'sawtooth' as OscillatorType,
          osc2Type: 'square' as OscillatorType,
          baseFreq: 68,
          maxFreqAdd: 58,
          harmonicRatio: 1.5,
          lfoRateBase: 14,
          lfoRateAdd: 16,
          lfoDepth: 0.012,
          filterBase: 280,
          filterAdd: 340,
          volume: 0.052,
        };
      case 'heavy':
        // Bhari deep 250cc twin-cylinder rumble
        return {
          osc1Type: 'sawtooth' as OscillatorType,
          osc2Type: 'triangle' as OscillatorType,
          baseFreq: 44,
          maxFreqAdd: 48,
          harmonicRatio: 0.505,
          lfoRateBase: 7.5,
          lfoRateAdd: 12,
          lfoDepth: 0.018,
          filterBase: 230,
          filterAdd: 260,
          volume: 0.068,
        };
      case 'super':
        // Sports 1000cc Golden Super Bike — loudest, highest-revving inline-4 scream!
        return {
          osc1Type: 'sawtooth' as OscillatorType,
          osc2Type: 'sawtooth' as OscillatorType,
          baseFreq: 96,
          maxFreqAdd: 130,
          harmonicRatio: 2.01,
          lfoRateBase: 22,
          lfoRateAdd: 24,
          lfoDepth: 0.008,
          filterBase: 460,
          filterAdd: 780,
          volume: 0.082,
        };
    }
  }

  /**
   * Starts the selected bike's unique engine sound + speed-reactive wind rush layer.
   */
  public startEngine(profile: EngineProfile = '70cc') {
    if (this.muted) return;
    if (this.engineRunning && this.engineProfile === profile) return;
    if (this.engineRunning && this.engineProfile !== profile) {
      this.stopEngine();
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    const p = this.getProfileParams(profile);

    try {
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const masterGain = ctx.createGain();

      osc1.type = p.osc1Type;
      osc1.frequency.setValueAtTime(p.baseFreq, now);

      osc2.type = p.osc2Type;
      osc2.frequency.setValueAtTime(p.baseFreq * p.harmonicRatio, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(p.filterBase, now);
      filter.Q.setValueAtTime(profile === 'super' ? 3.2 : 2.1, now);

      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(p.volume, now + 0.2);

      // Rhythmic putter LFO (distinct phat-phat on 70cc, heavy rumble on 250cc, tight hum on 1000cc)
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(p.lfoRateBase, now);
      lfoGain.gain.setValueAtTime(p.lfoDepth, now);
      lfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);

      // Continuous wind airflow noise buffer (scales smoothly with km/h)
      const windLen = ctx.sampleRate * 2;
      const windBuf = ctx.createBuffer(1, windLen, ctx.sampleRate);
      const windData = windBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < windLen; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        windData[i] = lastOut * 2.5;
      }

      const windSource = ctx.createBufferSource();
      windSource.buffer = windBuf;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(320, now);
      windFilter.Q.setValueAtTime(0.65, now);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.002, now);

      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSource.start(now);

      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.enginePulseLfo = lfo;
      this.enginePulseGain = lfoGain;
      this.engineFilter = filter;
      this.engineGain = masterGain;
      this.windSource = windSource;
      this.windFilter = windFilter;
      this.windGain = windGain;
      this.engineProfile = profile;
      this.engineRunning = true;
    } catch {
      this.engineRunning = false;
    }
  }

  /**
   * Dynamically scales bike engine pitch + wind sound intensity as km/h rises (20 -> 120+ km/h).
   */
  public updateEngine(kmh: number, isAirborne: boolean, isBoosting = false) {
    if (this.muted) {
      if (this.engineRunning) this.stopEngine();
      return;
    }
    if (!this.engineRunning || !this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineFilter) {
      return;
    }

    const now = this.ctx.currentTime;
    const p = this.getProfileParams(this.engineProfile);
    const speedRatio = Math.max(0, Math.min(1.35, (kmh - 20) / 100));
    const airBonus = isAirborne ? 14 : 0;
    const boostBonus = isBoosting ? 24 : 0;

    const targetFreq = p.baseFreq + speedRatio * p.maxFreqAdd + airBonus + boostBonus;
    this.engineOsc1.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(targetFreq * p.harmonicRatio, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(
      p.filterBase + speedRatio * p.filterAdd + (isBoosting ? 260 : 0),
      now,
      0.08
    );

    if (this.enginePulseLfo) {
      this.enginePulseLfo.frequency.setTargetAtTime(
        p.lfoRateBase + speedRatio * p.lfoRateAdd,
        now,
        0.08
      );
    }

    // Wind rush intensifies noticeably as bike goes fast (45 -> 80 -> 120+ km/h)
    if (this.windGain && this.windFilter) {
      const windLevel =
        Math.max(
          0.003,
          Math.min(0.11, speedRatio * speedRatio * 0.075 + (isBoosting ? 0.035 : 0))
        ) * this.nightQuietScale;
      const windCutoff = 300 + speedRatio * 860 + (isBoosting ? 280 : 0);
      this.windGain.gain.setTargetAtTime(windLevel, now, 0.1);
      this.windFilter.frequency.setTargetAtTime(windCutoff, now, 0.1);
    }
    if (this.engineGain) {
      const dynamicVol = p.volume * (0.85 + speedRatio * 0.65) * this.nightQuietScale;
      this.engineGain.gain.setTargetAtTime(dynamicVol, now, 0.12);
    }
  }

  public stopEngine() {
    if (!this.engineRunning) return;
    try {
      const now = this.ctx?.currentTime ?? 0;
      if (this.engineGain) {
        this.engineGain.gain.cancelScheduledValues(now);
        this.engineGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      if (this.windGain) {
        this.windGain.gain.cancelScheduledValues(now);
        this.windGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      const o1 = this.engineOsc1;
      const o2 = this.engineOsc2;
      const lfo = this.enginePulseLfo;
      const wind = this.windSource;
      setTimeout(() => {
        try {
          o1?.stop();
          o1?.disconnect();
          o2?.stop();
          o2?.disconnect();
          lfo?.stop();
          lfo?.disconnect();
          wind?.stop();
          wind?.disconnect();
        } catch {
          // ignore
        }
      }, 95);
    } catch {
      // ignore
    }
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.enginePulseLfo = null;
    this.enginePulseGain = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.windSource = null;
    this.windFilter = null;
    this.windGain = null;
    this.engineRunning = false;
  }

  /**
   * Plays a crisp 0.65s signature engine rev preview when switching bikes in Bike Select!
   */
  public playBikeRevPreview(profile: EngineProfile) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const p = this.getProfileParams(profile);
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = p.osc1Type;
    osc2.type = p.osc2Type;

    // Throttle blip: idle -> rev up -> settle back
    osc1.frequency.setValueAtTime(p.baseFreq * 1.05, now);
    osc1.frequency.exponentialRampToValueAtTime(p.baseFreq + p.maxFreqAdd * 1.15, now + 0.24);
    osc1.frequency.exponentialRampToValueAtTime(p.baseFreq * 1.1, now + 0.62);

    osc2.frequency.setValueAtTime(p.baseFreq * p.harmonicRatio * 1.05, now);
    osc2.frequency.exponentialRampToValueAtTime(
      (p.baseFreq + p.maxFreqAdd * 1.15) * p.harmonicRatio,
      now + 0.24
    );
    osc2.frequency.exponentialRampToValueAtTime(p.baseFreq * p.harmonicRatio * 1.1, now + 0.62);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(p.filterBase, now);
    filter.frequency.exponentialRampToValueAtTime(p.filterBase + p.filterAdd * 1.2, now + 0.24);
    filter.frequency.exponentialRampToValueAtTime(p.filterBase, now + 0.62);

    const peakVol = Math.min(0.16, p.volume * 1.85);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakVol, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.64);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.66);
    osc2.stop(now + 0.66);
  }

  // Karachi Police Siren loop
  public startSiren() {
    if (this.muted || this.sirenRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780, ctx.currentTime);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(2.3, ctx.currentTime);
      lfoGain.gain.setValueAtTime(190, ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1500, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 0.2);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      lfo.start();

      this.sirenOsc = osc;
      this.sirenLfo = lfo;
      this.sirenGain = gain;
      this.sirenRunning = true;
    } catch {
      this.sirenRunning = false;
    }
  }

  public stopSiren() {
    if (!this.sirenRunning) return;
    try {
      if (this.ctx && this.sirenGain) {
        const now = this.ctx.currentTime;
        this.sirenGain.gain.cancelScheduledValues(now);
        this.sirenGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      const osc = this.sirenOsc;
      const lfo = this.sirenLfo;
      setTimeout(() => {
        try {
          osc?.stop();
          osc?.disconnect();
          lfo?.stop();
          lfo?.disconnect();
        } catch {
          // ignore
        }
      }, 90);
    } catch {
      // ignore
    }
    this.sirenOsc = null;
    this.sirenLfo = null;
    this.sirenGain = null;
    this.sirenRunning = false;
  }

  public setNightQuiet(isNight: boolean) {
    this.nightQuietScale = isNight ? 0.66 : 1.0;
  }

  public startRainAmbience() {
    if (this.muted || this.rainRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const bufLen = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 0.85;
      }

      const source = ctx.createBufferSource();
      source.buffer = buf;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.Q.setValueAtTime(0.45, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.068, now + 0.45);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);

      this.rainSource = source;
      this.rainFilter = filter;
      this.rainGain = gain;
      this.rainRunning = true;
    } catch {
      this.rainRunning = false;
    }
  }

  public stopRainAmbience() {
    if (!this.rainRunning) return;
    try {
      const now = this.ctx?.currentTime ?? 0;
      if (this.rainGain) {
        this.rainGain.gain.cancelScheduledValues(now);
        this.rainGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      const src = this.rainSource;
      window.setTimeout(() => {
        try {
          src?.stop();
        } catch {
          // ignore
        }
      }, 150);
    } catch {
      // ignore
    }
    this.rainSource = null;
    this.rainFilter = null;
    this.rainGain = null;
    this.rainRunning = false;
  }

  public stopAllLoops() {
    this.stopEngine();
    this.stopSiren();
    this.stopRainAmbience();
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) {
      this.stopAllLoops();
    }
  }

  public playTap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playLaneShift(dir: -1 | 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startFreq = dir < 0 ? 310 : 350;
    const endFreq = dir < 0 ? 460 : 510;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.085);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(610, now + 0.16);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playDuck() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playLand() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playCoinChing() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [
      { freq: 1174.66, delay: 0, dur: 0.14, vol: 0.11 },
      { freq: 1760.0, delay: 0.055, dur: 0.22, vol: 0.12 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.delay);
      gain.gain.setValueAtTime(0.001, now + n.delay);
      gain.gain.linearRampToValueAtTime(n.vol, now + n.delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.delay + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.delay);
      osc.stop(now + n.delay + n.dur + 0.01);
    }
  }

  public playPetrolRefill() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [440, 587.33, 880];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playShortcutBoost() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.32);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playLevelComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playCrash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.28);
    thudGain.gain.setValueAtTime(0.22, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.31);

    const sampleRate = ctx.sampleRate;
    const bufferLen = Math.floor(sampleRate * 0.26);
    const buffer = ctx.createBuffer(1, bufferLen, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferLen; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferLen);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(720, now);
    filter.Q.setValueAtTime(0.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.24, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.26);
  }

  // --- STEP 5: DISTINCT POWER-UP SOUNDS ---

  public playShieldPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playShieldBreak() {
    const ctx = this.ensureContext();
    if (ctx) {
      const now = ctx.currentTime;
      // Crystalline downward shatter tones
      const tones = [980, 740, 520, 310];
      tones.forEach((f, idx) => {
        const t = now + idx * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.14);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.16);
      });

      // Crisp glass-shatter burst
      const len = Math.floor(ctx.sampleRate * 0.22);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1600, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.16, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(hp);
      hp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.23);
    }

    // Spoken "Shield Broken" alert when supported & unmuted
    if (!this.muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('Shield Broken');
        utter.rate = 1.15;
        utter.pitch = 1.05;
        utter.volume = 0.85;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore speech synthesis restrictions on older browsers
      }
    }
  }

  public playMagnetPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Distinct electric-magnetic resonant sweep
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.28);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(24, now);
    lfoGain.gain.setValueAtTime(35, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.Q.setValueAtTime(2.4, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.36);
    lfo.stop(now + 0.36);
  }

  public playMagnetCoinZip() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.075);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playDoubleCoinPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [880, 1174.66, 1396.91, 1760];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playNitroPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Rocket turbine rising scream
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.54);

    // Afterburner fire roar noise
    const len = Math.floor(ctx.sampleRate * 0.55);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.45);
    filter.Q.setValueAtTime(0.9, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.55);
  }

  public playNitroSmash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  // --- STEP 7: SPIN WHEEL & DAILY REWARD SOUNDS ---

  public playWheelTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.026);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playRewardCelebration() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Sparkling coin cascade + celebratory chord
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playPurchaseSuccess() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [880, 1174.66, 1760];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playNearMiss() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.09);
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playMissionComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [659.25, 880, 1174.66, 1318.5];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playThunderRumble() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 1.15;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.05 * white) / 1.05;
        const env = Math.sin((i / data.length) * Math.PI);
        data[i] = last * 3.8 * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, now);
      filter.frequency.exponentialRampToValueAtTime(62, now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.05);
    } catch {
      // ignore
    }
  }

  public playWeatherAlert() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 587.33, 783.99];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  /**
   * Step 10: 3 distinct authentic Karachi bike horns!
   * - 70cc: Halka classic CD-70 "peen-peen!"
   * - 125cc: Tez sharp CG-125 loud double "PEEEN-PEEEN!"
   * - heavy / super: Deep dual-tone sports horn "BWAAAP-BWAAAP!"
   */
  public playHorn(profile: EngineProfile = '70cc') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const toots = [
      { offset: 0, dur: 0.16 },
      { offset: 0.2, dur: 0.22 },
    ];

    toots.forEach(({ offset, dur }) => {
      const t = now + offset;
      if (profile === '70cc') {
        // Light nasal classic 70cc single horn
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(530, t);
        osc.frequency.linearRampToValueAtTime(512, t + dur);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1150, t);
        filter.Q.setValueAtTime(3.2, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.012);
        gain.gain.setValueAtTime(0.14, t + dur - 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      } else if (profile === '125cc') {
        // Loud punchy CG-125 twin-beep horn
        [595, 745].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = i === 0 ? 'sawtooth' : 'square';
          osc.frequency.setValueAtTime(freq, t);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(2100, t);
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.09, t + 0.01);
          gain.gain.setValueAtTime(i === 0 ? 0.13 : 0.08, t + dur - 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + dur + 0.02);
        });
      } else {
        // Heavy & Super Bike: Aggressive dual-harmonic sports air horn
        const freqs = profile === 'super' ? [440, 554.37, 880] : [392, 493.88, 784];
        freqs.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = i === 2 ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(freq, t);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(2600, t);
          const vol = i === 0 ? 0.13 : i === 1 ? 0.11 : 0.07;
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(vol, t + 0.012);
          gain.gain.setValueAtTime(vol * 0.92, t + dur - 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.03);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + dur + 0.05);
        });
      }
    });
  }

  /**
   * Custom Garage Horn Sounds:
   * - normal: Classic Karachi bike horn
   * - truck: Deep loud multi-tone highway Bedford truck air-horn blast
   * - sport: Aggressive twin-harmonic superbike sport horn
   */
  public playCustomHorn(
    hornType: 'normal' | 'truck' | 'sport' = 'normal',
    fallbackProfile: EngineProfile = '125cc'
  ) {
    if (hornType === 'normal') {
      this.playHorn(fallbackProfile);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (hornType === 'truck') {
      // Deep loud multi-tone Pakistani highway truck brass air-horn (long powerful blast!)
      const chords = [
        { offset: 0, dur: 0.42 },
        { offset: 0.46, dur: 0.24 },
      ];
      chords.forEach(({ offset, dur }) => {
        const t = now + offset;
        [155.56, 196.0, 233.08, 311.13].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = i < 2 ? 'sawtooth' : 'square';
          osc.frequency.setValueAtTime(freq * 0.985, t);
          osc.frequency.linearRampToValueAtTime(freq, t + 0.045);
          osc.frequency.setValueAtTime(freq, t + dur - 0.05);
          osc.frequency.linearRampToValueAtTime(freq * 0.97, t + dur);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1150, t);
          filter.Q.setValueAtTime(1.8, t);

          const vol = i === 0 ? 0.14 : i === 1 ? 0.12 : i === 2 ? 0.08 : 0.05;
          gain.gain.setValueAtTime(0.001, t);
          gain.gain.linearRampToValueAtTime(vol, t + 0.025);
          gain.gain.setValueAtTime(vol * 0.95, t + dur - 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.05);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + dur + 0.06);
        });
      });
      return;
    }

    // Sport Horn: crisp, high-energy racing twin-harmonic double blast
    const blasts = [
      { offset: 0, dur: 0.14 },
      { offset: 0.17, dur: 0.2 },
    ];
    blasts.forEach(({ offset, dur }) => {
      const t = now + offset;
      [493.88, 622.25, 987.77].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = i === 2 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq * 1.01, t);
        osc.frequency.linearRampToValueAtTime(freq, t + dur);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1750, t);
        filter.Q.setValueAtTime(1.4, t);

        const vol = i === 0 ? 0.15 : i === 1 ? 0.13 : 0.08;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.008);
        gain.gain.setValueAtTime(vol * 0.92, t + dur - 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      });
    });
  }

  public playCountdownTick(isGo: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!isGo) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } else {
      // Bright GO! launch fanfare blast
      [783.99, 1046.5, 1318.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.11 : 0.13, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
      });
    }
  }

  public playChaiPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Cheerful Karachi chai cup clink + ascending warm notes
    const notes = [880, 1174.66, 1396.91, 1760];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playBiryaniDodge() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [660, 990].forEach((f, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.12);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playFunnyCallout() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }
}

export const sound = new SoundEngine();
