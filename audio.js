export class AudioManager {
  constructor() { this.ctx = null; }
  ensure() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(frequency, duration, type = 'sine', volume = .035, delay = 0) {
    this.ensure();
    const start = this.ctx.currentTime + delay;
    const oscillator = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain).connect(this.ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }
  pickup() { this.tone(660, .08, 'sine', .045); this.tone(990, .12, 'sine', .035, .05); }
  crash() { this.tone(90, .28, 'sawtooth', .055); }
  win() {
    [440, 554, 659, 880].forEach((f, i) => this.tone(f, .25, 'triangle', .045, i * .13));
  }
}
