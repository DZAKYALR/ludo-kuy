class AudioService {
  private ctx: AudioContext | null = null;
  private bgmAudio: HTMLAudioElement | null = null;
  private isMusicEnabled: boolean = false;
  private volume: number = 0.3;
  private bgmLoopId: number | null = null;
  private currentTrack: string = '';
  private sfxEnabled = true;
  private backsoundEnabled = true;
  private CDN_BASE = 'https://src.kuy.my.id';
  // Banks now point to CDN-hosted assets to avoid local/CORS issues (paths mirror previous /sfx structure)
  private sfxBank: Record<'sad' | 'laugh' | 'intense' | 'congrate', string[]> = {
    sad: [
      `${this.CDN_BASE}/sfx/sad/crying-411857.mp3`,
      `${this.CDN_BASE}/sfx/sad/crying-male-103153.mp3`,
      `${this.CDN_BASE}/sfx/sad/man-crying-3-184689.mp3`,
      `${this.CDN_BASE}/sfx/sad/sad-trumpet-46384.mp3`,
    ],
    laugh: [
      `${this.CDN_BASE}/sfx/laugh/evil-laugh-89423.mp3`,
      `${this.CDN_BASE}/sfx/laugh/sinister-laugh-140131.mp3`,
      `${this.CDN_BASE}/sfx/laugh/witch-laugh-401713.mp3`,
    ],
    intense: [
      `${this.CDN_BASE}/sfx/intense/desperate-shout-106691.mp3`,
      `${this.CDN_BASE}/sfx/intense/ouch-43811.mp3`,
      `${this.CDN_BASE}/sfx/intense/ouchmp3-14591.mp3`,
    ],
    congrate: [
      `${this.CDN_BASE}/sfx/congrate/clap-100659.mp3`,
      `${this.CDN_BASE}/sfx/congrate/congratulations-deep-voice-172193.mp3`,
      `${this.CDN_BASE}/sfx/congrate/crowd-cheer-in-school-auditorium-236699.mp3`,
      `${this.CDN_BASE}/sfx/congrate/tada-fanfare-a-6313.mp3`,
    ],
  };

  private backsoundBank: Record<'sad' | 'congrate', string[]> = {
    sad: [`${this.CDN_BASE}/sfx/backsound/sad/aww-8277.mp3`],
    congrate: [`${this.CDN_BASE}/sfx/backsound/congrate/crowd-cheer-406646.mp3`],
  };

  private getContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.ctx;
  }

  private ensureContextActive(): AudioContext {
    const ctx = this.getContext();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  constructor() {
    this.setTrack('generated'); // Start with offline-safe chip loop (muted until user enables)
  }

  toggleMusic(enabled: boolean) {
    this.isMusicEnabled = enabled;
    if (this.currentTrack === 'generated') {
      if (enabled) this.startGeneratedBgm(); else this.stopGeneratedBgm();
      return;
    }
    if (!this.bgmAudio) return;
    if (enabled) {
      // Safari/Chrome require resumed context after user gesture
      this.ensureContextActive();
      this.bgmAudio.volume = this.volume;
      // User interaction required before playing
      this.bgmAudio.play().catch(e => console.log("Audio autoplay blocked until interaction"));
    } else {
      this.bgmAudio.pause();
    }
  }

  setTrack(url: string) {
    this.currentTrack = url;
    this.stopGeneratedBgm();
    if (url === 'generated') {
      this.bgmAudio?.pause();
      this.bgmAudio = null;
      if (this.isMusicEnabled) this.startGeneratedBgm();
      return;
    }
    if (this.bgmAudio) {
      this.bgmAudio.pause();
    }
    this.bgmAudio = new Audio();
    if (!url.startsWith('data:')) {
      this.bgmAudio.crossOrigin = "anonymous";
    }
    this.bgmAudio.src = url;
    this.bgmAudio.loop = true;
    this.bgmAudio.volume = this.volume;
    this.bgmAudio.load();
    if (this.isMusicEnabled) {
      this.ctx?.resume().catch(() => {});
      this.bgmAudio.play().catch(e => console.log("Audio autoplay blocked until interaction"));
    }
  }

  setVolume(vol: number) {
    // Cap BGM loudness at 30% to avoid overpowering SFX
    this.volume = Math.max(0, Math.min(0.3, vol));
    if (this.bgmAudio) this.bgmAudio.volume = this.volume;
  }

  setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  setBacksoundEnabled(enabled: boolean) {
    this.backsoundEnabled = enabled;
  }

  private stopGeneratedBgm() {
    if (this.bgmLoopId !== null) {
      clearInterval(this.bgmLoopId);
      this.bgmLoopId = null;
    }
  }

  private startGeneratedBgm() {
    this.stopGeneratedBgm();
    const ctx = this.getContext();
    this.ctx?.resume().catch(() => {});
    const playNote = (freq: number, duration: number, delayMs: number, type: OscillatorType = 'square', gain: number = this.volume * 0.5) => {
      setTimeout(() => this.playTone(freq, type, duration, gain), delayMs);
    };
    this.bgmLoopId = window.setInterval(() => {
      // simple chip loop with slight variations
      const baseDelay = 0;
      playNote(220, 0.15, baseDelay, 'square', this.volume * 0.5);
      playNote(440, 0.12, baseDelay + 120, 'triangle', this.volume * 0.4);
      playNote(330, 0.12, baseDelay + 240, 'square', this.volume * 0.45);
      playNote(262, 0.18, baseDelay + 420, 'sawtooth', this.volume * 0.35);
      playNote(523, 0.12, baseDelay + 620, 'triangle', this.volume * 0.3);
    }, 1800);
  }

  playTone(freq: number, type: OscillatorType, duration: number, volume: number = 0.1) {
    try {
      const ctx = this.ensureContextActive();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {
      console.error("Audio play failed", e);
    }
  }

  playDiceRoll(mode: 'chip' | 'tap' = 'chip') {
    if (!this.sfxEnabled) return;
    if (mode === 'tap') {
      // Soft percussive tap
      this.playTone(160, 'sine', 0.06, 0.18);
      setTimeout(() => this.playTone(120, 'triangle', 0.04, 0.12), 30);
      return;
    }
    // Punchier chip dice; slightly louder than bgm cap
    for(let i=0; i<6; i++) {
      setTimeout(() => this.playTone(400 + (Math.random()*300), 'square', 0.05, 0.12), i * 60);
    }
  }

  playStep() {
    this.playTone(620, 'sine', 0.06, 0.2); 
    setTimeout(() => this.playTone(320, 'triangle', 0.05, 0.18), 20);
  }

  playMove() {
    this.playTone(420, 'sine', 0.12, 0.18);
  }

  playKill() {
    const ctx = this.ensureContextActive();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  }

  playWin() {
    [523, 659, 784, 1046, 1318].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.4, 0.2), i * 120);
    });
  }

  playPowerUp() {
    // Magic chime
    [1000, 1500, 2000].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 'sine', 0.3, 0.1), i * 100);
    });
  }
  
  playShield() {
     this.playTone(300, 'square', 0.3, 0.1);
  }

  playTeleport() {
      // Whoosh
      const ctx = this.ensureContextActive();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
  }

  playMagnet() {
      // Zap
      this.playTone(100, 'sawtooth', 0.3, 0.2);
  }

  playSfx(category: 'sad' | 'laugh' | 'intense' | 'congrate') {
      if (!this.sfxEnabled) return;
      try {
          this.ensureContextActive();
          const bank = this.sfxBank[category] || [];
          const pick = bank.length ? bank[Math.floor(Math.random() * bank.length)] : null;
          if (pick) {
              const a = new Audio(pick);
              a.crossOrigin = 'anonymous';
              a.volume = 0.5;
              a.play().catch(() => this.playTone(200, 'triangle', 0.2, 0.2));
              // Hard cap: stop after ~5s to avoid long files hogging soundscape
              setTimeout(() => { a.pause(); a.currentTime = 0; }, 5000);
          } else {
              // fallback tone
              const toneMap: Record<string, [number, OscillatorType]> = {
                  sad: [220, 'sine'],
                  laugh: [660, 'square'],
                  intense: [520, 'sawtooth'],
                  congrate: [880, 'triangle']
              };
              const [freq, type] = toneMap[category] || [400, 'sine'];
              this.playTone(freq, type as OscillatorType, 0.25, 0.2);
          }
      } catch (e) {
          console.error('SFX play failed', e);
      }
  }

  playBacksound(category: 'sad' | 'congrate') {
      if (!this.backsoundEnabled) return;
      const bank = this.backsoundBank[category] || [];
      const pick = bank.length ? bank[Math.floor(Math.random() * bank.length)] : null;
      if (!pick) return;
      const a = new Audio(pick);
      a.crossOrigin = 'anonymous';
      a.volume = 0.35;
      a.play().catch(() => {});
      setTimeout(() => { a.pause(); a.currentTime = 0; }, 5000);
  }
}

export const audioService = new AudioService();
