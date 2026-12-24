/** The shore's bells, in one wide dark hall. Without audio, everything here does nothing. */
export class Bells {
  ac: AudioContext | null = null;
  private dry!: GainNode;
  private wet!: GainNode;

  /** Browsers allow sound only after a touch: call this from one. */
  wake(): void {
    if (this.ac) {
      if (this.ac.state === 'suspended') void this.ac.resume().catch(() => {});
      return;
    }
    try {
      const ac = new AudioContext();
      const out = ac.createDynamicsCompressor();
      out.threshold.value = -16;
      out.ratio.value = 5;
      out.connect(ac.destination);
      this.dry = ac.createGain();
      this.dry.gain.value = 0.5;
      this.dry.connect(out);
      const len = Math.floor(ac.sampleRate * 5);
      const ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const x = i / len;
          lp += (Math.random() * 2 - 1 - lp) * (0.75 - 0.6 * x);
          d[i] = lp * Math.pow(1 - x, 3.2);
        }
      }
      const hall = ac.createConvolver();
      hall.buffer = ir;
      this.wet = ac.createGain();
      this.wet.gain.value = 0.95;
      this.wet.connect(hall);
      hall.connect(out);
      this.ac = ac;
    } catch {
      this.ac = null;
    }
  }
  rest(away: boolean): void {
    if (this.ac) void (away ? this.ac.suspend() : this.ac.resume()).catch(() => {});
  }
  tone(hz: number, delay: number, volume: number, seconds: number, pan = 0, attack = 0.006): void {
    const ac = this.ac;
    if (!ac || !(hz > 0) || hz > 9000) return;
    const at = ac.currentTime + 0.01 + Math.max(0, delay);
    const o = ac.createOscillator();
    const g = ac.createGain();
    const p = ac.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(volume, at + attack);
    g.gain.exponentialRampToValueAtTime(1e-5, at + Math.max(seconds, attack + 0.05));
    o.connect(g).connect(p);
    p.connect(this.dry);
    p.connect(this.wet);
    o.start(at);
    o.stop(at + Math.max(seconds, attack + 0.05) + 0.05);
    o.onended = () => p.disconnect();
  }
  /** A steady voice, silent at first; how to end it is added to `ends` */
  hold(hz: number, pan: number, ends: (() => void)[]): GainNode {
    const ac = this.ac!;
    const o = ac.createOscillator();
    const g = ac.createGain();
    const p = ac.createStereoPanner();
    o.frequency.value = hz;
    g.gain.value = 0;
    p.pan.value = pan;
    o.connect(g).connect(p);
    p.connect(this.dry);
    p.connect(this.wet);
    o.start();
    ends.push(() => {
      g.gain.setTargetAtTime(0, ac.currentTime, 0.4);
      o.stop(ac.currentTime + 3);
      o.onended = () => p.disconnect();
    });
    return g;
  }
  bell(hz: number, volume = 1): void {
    for (const [k, a, d] of [[1, 0.2, 5], [1.003, 0.12, 5], [2, 0.09, 3.4], [3, 0.06, 2.4], [5, 0.025, 1.5]] as const) this.tone(hz * k, 0, a * volume, d);
  }
}
