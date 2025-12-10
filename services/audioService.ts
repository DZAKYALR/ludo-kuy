class AudioService {
  private ctx: AudioContext | null = null;
  private bgmAudio: HTMLAudioElement | null = null;
  private isMusicEnabled: boolean = false;
  private volume: number = 0.3;

  private getContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.ctx;
  }

  constructor() {
    this.setTrack('https://cdn.pixabay.com/audio/2022/03/09/audio_822ca8b431.mp3'); // Cheerful background tune
  }

  toggleMusic(enabled: boolean) {
    this.isMusicEnabled = enabled;
    if (!this.bgmAudio) return;
    if (enabled) {
      this.bgmAudio.volume = this.volume;
      // User interaction required before playing
      this.bgmAudio.play().catch(e => console.log("Audio autoplay blocked until interaction"));
    } else {
      this.bgmAudio.pause();
    }
  }

  setTrack(url: string) {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
    }
    this.bgmAudio = new Audio(url);
    this.bgmAudio.loop = true;
    this.bgmAudio.volume = this.volume;
    if (this.isMusicEnabled) {
      this.bgmAudio.play().catch(e => console.log("Audio autoplay blocked until interaction"));
    }
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.bgmAudio) this.bgmAudio.volume = this.volume;
  }

  playTone(freq: number, type: OscillatorType, duration: number, volume: number = 0.1) {
    try {
      const ctx = this.getContext();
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

  playDiceRoll() {
    for(let i=0; i<6; i++) {
      setTimeout(() => this.playTone(400 + (Math.random()*300), 'square', 0.05, 0.05), i * 60);
    }
  }

  playStep() {
    this.playTone(600, 'sine', 0.05, 0.1); 
    setTimeout(() => this.playTone(300, 'triangle', 0.05, 0.1), 20);
  }

  playMove() {
    this.playTone(400, 'sine', 0.1);
  }

  playKill() {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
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
      const ctx = this.getContext();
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
}

export const audioService = new AudioService();
