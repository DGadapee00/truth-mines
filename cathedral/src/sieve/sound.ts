import type { SieveEvent, SieveLightFile } from '../../../core/sieveLight';

/** Every note is a harmonic of one low A, heard from the pillar that sings it. Without audio, everything here does nothing. */
export class Sound {
  private ac: AudioContext | null = null;
  private dry!: GainNode;
  private wet!: GainNode;
  private chord: GainNode | null = null;
  private readonly at = new Map<number, { x: number; y: number; z: number; hz: number }>();

  constructor(private readonly file: SieveLightFile) {
    for (const m of file.numbers) this.at.set(m.n, { x: m.pos[0], y: Math.min(m.height * 0.6, 3), z: m.pos[1], hz: m.hz });
  }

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
      this.dry.gain.value = 0.55;
      this.dry.connect(out);
      // a wide, dark hall
      const len = Math.floor(ac.sampleRate * 5.5);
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
      // the water's own hum
      const hum = ac.createGain();
      hum.gain.value = 0;
      hum.gain.linearRampToValueAtTime(0.05, ac.currentTime + 6);
      hum.connect(this.dry);
      hum.connect(this.wet);
      for (const [k, g] of [[1, 1], [1.003, 0.8], [2, 0.45], [2.996, 0.16]] as const) {
        const o = ac.createOscillator();
        const a = ac.createGain();
        o.frequency.value = this.file.base_hz * k;
        a.gain.value = g;
        o.connect(a).connect(hum);
        o.start();
      }
      this.ac = ac;
    } catch {
      this.ac = null; // no audio here: the scene plays silently
    }
  }

  /** Silent while nobody is there to hear: the headset is off, or another tab is in front */
  rest(away: boolean): void {
    if (!this.ac) return;
    void (away ? this.ac.suspend() : this.ac.resume()).catch(() => {});
  }

  private tone(hz: number, delay: number, volume: number, seconds: number, n: number, attack = 0.006, precise = false): void {
    const ac = this.ac;
    const p = this.at.get(n);
    if (!ac || !p || hz > 9000) return;
    const at = ac.currentTime + 0.01 + Math.max(0, delay);
    const o = ac.createOscillator();
    const g = ac.createGain();
    const where = ac.createPanner();
    where.panningModel = precise ? 'HRTF' : 'equalpower';
    where.distanceModel = 'inverse';
    where.refDistance = 9;
    where.rolloffFactor = 0.7;
    where.positionX.value = p.x;
    where.positionY.value = p.y;
    where.positionZ.value = p.z;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(volume, at + attack);
    g.gain.exponentialRampToValueAtTime(1e-5, at + seconds);
    o.connect(g).connect(where);
    where.connect(this.dry);
    where.connect(this.wet);
    o.start(at);
    o.stop(at + seconds + 0.05);
    o.onended = () => where.disconnect();
  }

  play(events: readonly SieveEvent[], now: number): void {
    for (const e of events) {
      const hz = this.at.get(e.n)?.hz ?? 0;
      const v = Math.pow(e.n, -0.3);
      const wait = e.at - now;
      if (e.kind === 'ring') for (const [k, a, d] of [[1, 0.2, 5], [1.003, 0.12, 5], [2, 0.09, 3.4], [3, 0.06, 2.4], [5, 0.025, 1.5], [8, 0.012, 0.8]] as const) this.tone(2 * hz * k, wait, a * v, d, e.n, 0.006, k < 3);
      if (e.kind === 'fall') {
        this.tone(hz, wait, 0.06 * v, 2.4, e.n, 0.012);
        this.tone(2 * hz, wait, 0.018 * v, 1.1, e.n);
      }
      if (e.kind === 'wake') this.tone(2 * (this.at.get(e.by)?.hz ?? 0), wait, 0.06, 4, e.n, 0.05);
      if (e.kind === 'beyond') for (const [f, a, d] of [[hz / e.by, 0.14, 7], [(hz / e.by) * 1.002, 0.1, 7], [(2 * hz) / e.by, 0.05, 5], [hz, 0.012, 4]] as const) this.tone(f, wait, a, d, e.n, 0.2, true);
      if (e.kind === 'again') this.sing(false);
    }
  }

  /** A quiet pair of notes from the number that wants to be touched */
  call(n: number): void {
    const hz = 2 * (this.at.get(n)?.hz ?? 0);
    this.tone(hz, 0, 0.05, 2.2, n, 0.25, true);
    this.tone(hz * 1.5, 0.35, 0.03, 2, n, 0.25, true);
  }

  /** The primes left standing hold a chord, each its own harmonic */
  sing(on: boolean): void {
    const ac = this.ac;
    if (!ac || on === !!this.chord) return;
    if (!on) {
      const c = this.chord!;
      this.chord = null;
      c.gain.cancelScheduledValues(ac.currentTime);
      c.gain.setTargetAtTime(0, ac.currentTime, 0.8);
      setTimeout(() => c.disconnect(), 6000);
      return;
    }
    const chord = (this.chord = ac.createGain());
    chord.gain.value = 0;
    chord.gain.linearRampToValueAtTime(0.34, ac.currentTime + 7);
    chord.connect(this.dry);
    chord.connect(this.wet);
    this.file.numbers.filter((m) => m.factors.length === 1).forEach((m, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      const slow = ac.createOscillator();
      const depth = ac.createGain();
      const v = 0.3 / Math.pow(m.n, 0.72);
      o.frequency.value = m.hz;
      g.gain.value = v;
      slow.frequency.value = 0.05 + 0.017 * (i % 7);
      depth.gain.value = v * 0.7;
      slow.connect(depth).connect(g.gain);
      o.connect(g).connect(chord);
      o.start();
      slow.start();
    });
  }

  listen(p: { x: number; y: number; z: number }, f: { x: number; y: number; z: number }, u: { x: number; y: number; z: number }): void {
    const l = this.ac?.listener;
    if (!l) return;
    if (l.positionX) {
      l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z;
      l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z;
      l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z;
    } else {
      l.setPosition(p.x, p.y, p.z);
      l.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z);
    }
  }
}
