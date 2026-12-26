import {StoryCastMember, StorySfxId} from './storyDirector';

/**
 * Lightweight browser-native cartoon voice & SFX companion for Story Director playback.
 * Uses Web Speech API (Indonesian voice when available) + Web Audio API playful SFX chimes.
 * Completely safe no-op in headless/non-audio environments.
 */
export class StoryAudioPlayer {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopSpeech();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureAudioContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public stopSpeech() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }

  public speakDialogue(dialogue: string, member: StoryCastMember | null) {
    if (this.muted || !dialogue.trim()) return;
    if (typeof window === 'undefined') return;

    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(dialogue);
        const voices = window.speechSynthesis.getVoices();
        const idVoice =
          voices.find((v) => v.lang.toLowerCase().startsWith('id')) ??
          voices.find((v) => v.lang.toLowerCase().startsWith('ms')) ??
          null;
        if (idVoice) {
          utter.voice = idVoice;
        }
        utter.lang = 'id-ID';
        utter.pitch = member?.voicePitch ?? 1.25;
        utter.rate = member?.voiceRate ?? 1.02;
        utter.volume = 0.88;
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fall through to subtle cartoon voice blips
      }
    }

    this.playCartoonVoiceBlips(dialogue, member?.voicePitch ?? 1.25);
  }

  private playCartoonVoiceBlips(dialogue: string, pitchMult: number) {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    const words = dialogue.trim().split(/\s+/).slice(0, 8);
    const now = ctx.currentTime;
    const baseFreq = 260 * Math.max(0.7, Math.min(1.8, pitchMult));
    words.forEach((word, idx) => {
      const t = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const jitter = ((word.length % 5) - 2) * 18;
      osc.frequency.setValueAtTime(baseFreq + jitter, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq + jitter + 45, t + 0.08);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playSfx(sfx: StorySfxId | undefined) {
    if (!sfx || sfx === 'none' || this.muted) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (
      type: OscillatorType,
      fStart: number,
      fEnd: number,
      startOffset: number,
      dur: number,
      vol = 0.09,
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, now + startOffset);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), now + startOffset + dur);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(vol, now + startOffset + Math.min(0.02, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    switch (sfx) {
      case 'pop':
        playTone('sine', 420, 760, 0, 0.09, 0.08);
        break;
      case 'boing':
        playTone('triangle', 220, 560, 0, 0.14, 0.1);
        playTone('sine', 560, 340, 0.1, 0.14, 0.07);
        break;
      case 'giggle':
        playTone('sine', 520, 680, 0, 0.08, 0.07);
        playTone('sine', 600, 790, 0.1, 0.08, 0.07);
        playTone('sine', 660, 880, 0.2, 0.1, 0.07);
        break;
      case 'gasp':
        playTone('sine', 340, 720, 0, 0.16, 0.08);
        break;
      case 'sparkle':
        playTone('sine', 784, 1046, 0, 0.12, 0.07);
        playTone('sine', 1046, 1318, 0.09, 0.14, 0.07);
        playTone('sine', 1318, 1568, 0.18, 0.18, 0.07);
        break;
      case 'cheer':
        playTone('triangle', 523, 659, 0, 0.12, 0.08);
        playTone('triangle', 659, 784, 0.1, 0.14, 0.08);
        playTone('triangle', 784, 1046, 0.2, 0.24, 0.09);
        break;
      case 'footstep':
        playTone('triangle', 140, 75, 0, 0.06, 0.08);
        playTone('triangle', 130, 70, 0.16, 0.06, 0.08);
        break;
    }
  }

  public dispose() {
    this.stopSpeech();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
