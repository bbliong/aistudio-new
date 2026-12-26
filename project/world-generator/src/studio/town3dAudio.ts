import type {DinoAttractionId} from './town3dActivities';

/**
 * 100% Procedural Web Audio API sound engine for Kota Halo 3D exhibition activities:
 * - Police Car modulated wail/hi-lo siren + police chirp/horn
 * - City Bus warm idle hum + boarding door bell chime + friendly bus horn
 * - Dino Playground playful chimes, slide whistle, friendly baby-dino bounce & trampoline boing
 *
 * Safe in headless browsers and Node tests (gracefully no-ops if AudioContext is unavailable).
 */
export class Town3DAudioEngine {
  private ctx: AudioContext | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenLfo: OscillatorNode | null = null;
  private sirenLfoGain: GainNode | null = null;
  private sirenFilter: BiquadFilterNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenActive = false;

  private fireSirenOsc: OscillatorNode | null = null;
  private fireSirenLfo: OscillatorNode | null = null;
  private fireSirenLfoGain: GainNode | null = null;
  private fireSirenFilter: BiquadFilterNode | null = null;
  private fireSirenGain: GainNode | null = null;
  private fireSirenActive = false;

  private busOsc: OscillatorNode | null = null;
  private busSubOsc: OscillatorNode | null = null;
  private busFilter: BiquadFilterNode | null = null;
  private busGain: GainNode | null = null;
  private busActive = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public isPoliceSirenPlaying(): boolean {
    return this.sirenActive;
  }

  public isFireSirenPlaying(): boolean {
    return this.fireSirenActive;
  }

  public startFireSiren(): void {
    if (this.fireSirenActive) return;
    const ctx = this.ensureContext();
    if (!ctx) {
      this.fireSirenActive = true;
      return;
    }
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(615, now);

      // Two-tone European/cartoon fire truck hi-lo siren (~520 Hz <-> ~710 Hz)
      const lfo = ctx.createOscillator();
      lfo.type = 'square';
      lfo.frequency.setValueAtTime(1.15, now);

      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(95, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1500, now);
      filter.Q.setValueAtTime(1.6, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(0.1, now + 0.14);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc.start(now);
      lfo.start(now);

      this.fireSirenOsc = osc;
      this.fireSirenLfo = lfo;
      this.fireSirenLfoGain = lfoGain;
      this.fireSirenFilter = filter;
      this.fireSirenGain = masterGain;
      this.fireSirenActive = true;
    } catch {
      this.fireSirenActive = false;
    }
  }

  public stopFireSiren(): void {
    this.fireSirenActive = false;
    const ctx = this.ctx;
    const osc = this.fireSirenOsc;
    const lfo = this.fireSirenLfo;
    const gain = this.fireSirenGain;
    this.fireSirenOsc = null;
    this.fireSirenLfo = null;
    this.fireSirenLfoGain = null;
    this.fireSirenFilter = null;
    this.fireSirenGain = null;

    if (!ctx || !osc || !lfo || !gain) return;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.stop(now + 0.11);
      lfo.stop(now + 0.11);
    } catch {
      // Ignore already stopped audio nodes
    }
  }

  /** Deep dual-tone fire truck air horn! */
  public playFireHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (const freq of [195, 246]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(780, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.095, now + 0.03);
        gain.gain.setValueAtTime(0.09, now + 0.28);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.44);
      }
    } catch {
      // ignore
    }
  }

  public startPoliceSiren(): void {
    if (this.sirenActive) return;
    const ctx = this.ensureContext();
    if (!ctx) {
      this.sirenActive = true;
      return;
    }
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(840, now);

      // Modulated wail LFO sweeping cheerfully between ~610 Hz and ~1070 Hz
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(1.45, now);

      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(230, now);

      // Warm lowpass softens harsh upper harmonics for a friendly cartoon-town police siren
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1850, now);
      filter.Q.setValueAtTime(2.0, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(0.11, now + 0.14);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc.start(now);
      lfo.start(now);

      this.sirenOsc = osc;
      this.sirenLfo = lfo;
      this.sirenLfoGain = lfoGain;
      this.sirenFilter = filter;
      this.sirenGain = masterGain;
      this.sirenActive = true;
    } catch {
      this.sirenActive = false;
    }
  }

  public stopPoliceSiren(): void {
    this.sirenActive = false;
    const ctx = this.ctx;
    const osc = this.sirenOsc;
    const lfo = this.sirenLfo;
    const gain = this.sirenGain;
    this.sirenOsc = null;
    this.sirenLfo = null;
    this.sirenLfoGain = null;
    this.sirenFilter = null;
    this.sirenGain = null;

    if (!ctx || !osc || !lfo || !gain) return;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.stop(now + 0.11);
      lfo.stop(now + 0.11);
    } catch {
      // Ignore already stopped audio nodes
    }
  }

  /** Crisp dual-chirp police horn ("whoop-whoop!") */
  public playPoliceHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (const offset of [0, 0.2]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now + offset);
        osc.frequency.exponentialRampToValueAtTime(1180, now + offset + 0.13);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, now + offset);

        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.14, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.15);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      }
    } catch {
      // ignore
    }
  }

  public startBusAmbience(): void {
    if (this.busActive) return;
    const ctx = this.ensureContext();
    if (!ctx) {
      this.busActive = true;
      return;
    }
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(68, now);

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(136, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.25);

      osc.connect(filter);
      sub.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      sub.start(now);

      this.busOsc = osc;
      this.busSubOsc = sub;
      this.busFilter = filter;
      this.busGain = gain;
      this.busActive = true;
    } catch {
      this.busActive = false;
    }
  }

  public stopBusAmbience(): void {
    this.busActive = false;
    const ctx = this.ctx;
    const osc = this.busOsc;
    const sub = this.busSubOsc;
    const gain = this.busGain;
    this.busOsc = null;
    this.busSubOsc = null;
    this.busFilter = null;
    this.busGain = null;
    if (!ctx || !osc || !sub || !gain) return;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.stop(now + 0.14);
      sub.stop(now + 0.14);
    } catch {
      // ignore
    }
  }

  /** Friendly 2-tone city bus horn + bell chime */
  public playBusHorn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (const freq of [295, 370]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(920, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.03);
        gain.gain.setValueAtTime(0.075, now + 0.24);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
      }
    } catch {
      // ignore
    }
  }

  /** Cheerful 2-note bus boarding chime (ding-dong!) */
  public playBusDoorChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = [
        {freq: 784, start: 0, dur: 0.18},
        {freq: 1046.5, start: 0.14, dur: 0.28},
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.0001, now + n.start);
        gain.gain.linearRampToValueAtTime(0.11, now + n.start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      }
    } catch {
      // ignore
    }
  }

  /** Playful kid-friendly SFX when hopping onto any of the 4 Dino Playground attractions */
  public playDinoPlaygroundSfx(attractionId: DinoAttractionId): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';

      if (attractionId === 'dino_slide') {
        // Cheerful descending slide whistle!
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.34);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.4);
        return;
      }

      if (attractionId === 'dino_trampoline') {
        // Springy upward BOING!
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.24);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
        return;
      }

      if (attractionId === 'dino_rider') {
        // Cute playful baby-dino bounce chirp
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.1);
        osc.frequency.exponentialRampToValueAtTime(290, now + 0.26);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
        return;
      }

      // dino_swing: soft sparkling breeze chime
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.setValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch {
      // ignore
    }
  }

  public stopAll(): void {
    this.stopPoliceSiren();
    this.stopFireSiren();
    this.stopBusAmbience();
  }

  public dispose(): void {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
