export class SoundEngine {
  constructor() {
    this.enabled = false;
    this.mode = 'harbor-town';
    this.ctx = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  tone(freq, dur = 0.07, wave = 'sine', vol = 0.035) {
    if (!this.enabled) return;
    this.ensureCtx();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + dur);
  }

  click() {
    this.tone(this.mode === 'retro-dx' ? 440 : 520, 0.04, this.mode === 'retro-dx' ? 'square' : 'sine', 0.025);
  }

  scan() {
    this.tone(this.mode === 'retro-dx' ? 880 : 740, 0.12, this.mode === 'retro-dx' ? 'square' : 'triangle', 0.03);
  }

  xp() {
    const wave = this.mode === 'retro-dx' ? 'square' : 'triangle';
    this.tone(523, 0.06, wave, 0.03);
    setTimeout(() => this.tone(659, 0.06, wave, 0.03), 65);
    setTimeout(() => this.tone(784, 0.12, wave, 0.035), 130);
  }

  alert() {
    this.tone(190, 0.16, 'sawtooth', 0.035);
  }
}
