// Tumbleworks sound: tiny WebAudio synth pops and thuds, no audio files.
// Everything is generated, so the game loads nothing over the network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastPlay = 0;
  }

  /** Create the audio context on the first user gesture (browsers require it). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch (err) {
      this.ctx = null;
    }
  }

  /** A short filtered noise burst plus a low sine thump, scaled by impact speed. */
  thud(strength) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - this.lastPlay < 45) return;
    this.lastPlay = now;
    const s = Math.min(1, Math.max(0.08, strength / 14));
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150 + 60 * (1 - s), t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
      gain.gain.setValueAtTime(0.35 * s, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    } catch (err) {
      // Sound is decoration; a failure must never break the game.
    }
  }

  /** A bright pop for placing a part or finishing a challenge. */
  pop(high) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(high ? 880 : 520, t);
      osc.frequency.exponentialRampToValueAtTime(high ? 1320 : 780, t + 0.09);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    } catch (err) {
      // Ignore audio errors.
    }
  }

  /** A low boom for an exploding barrel. */
  boom() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.exponentialRampToValueAtTime(32, t + 0.35);
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.42);
    } catch (err) {
      // Ignore audio errors.
    }
  }
}
