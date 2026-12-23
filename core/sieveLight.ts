import { SchemaError } from './schema';

/**
 * The sieve of light, with no graphics and no clock: the caller passes the time in seconds.
 * Touching a number takes every multiple of it that still stands, each when the ripple gets there.
 * When nothing composite is left, 11 calls. It takes nothing: its multiples wake, each marked by
 * whoever took it, and 121 = 11 x 11 grows past the edge. Then the primes rise, and 1 begins again.
 */
export interface LightNumber {
  n: number;
  /** [x, z] in metres */
  pos: [number, number];
  height: number;
  /** Prime factors with repeats, one strand each */
  factors: number[];
  hz: number;
}

/** data/sieve-light.json, written by pipeline/sieve_light.py; docs/schemas/sieve-light.schema.json */
export interface SieveLightFile {
  schema_version: number;
  conventions: Record<string, string>;
  count: number;
  beyond: number;
  base_hz: number;
  wave_speed: number;
  roam_radius: number;
  start: { pos: [number, number]; yaw: number };
  colours: Record<string, string>;
  numbers: LightNumber[];
}

export const SIEVE_LIGHT_SCHEMA_VERSION = 1;
/** A time that never comes */
export const FAR = 1e6;

export interface SieveEvent {
  /** ring: touched. fall: taken. wake: a fallen number answers. beyond: 121 grows. again: everything returns. */
  kind: 'ring' | 'fall' | 'wake' | 'beyond' | 'again';
  n: number;
  at: number;
  /** Who took it */
  by: number;
}

export function parseSieveLight(json: unknown): SieveLightFile {
  const f = json as SieveLightFile;
  if (!f || typeof f !== 'object') throw new SchemaError('sieve-light.json is not an object');
  if (f.schema_version !== SIEVE_LIGHT_SCHEMA_VERSION) throw new SchemaError(`sieve-light.json has schema version ${String(f.schema_version)}; this app reads ${SIEVE_LIGHT_SCHEMA_VERSION}`);
  const ok = Array.isArray(f.numbers) && f.numbers.length === f.count + 1 && f.numbers.every((m, i) => m.n === (i < f.count ? i + 1 : f.beyond) && m.pos?.every(Number.isFinite) && m.height > 0 && Array.isArray(m.factors));
  if (!ok) throw new SchemaError('sieve-light: numbers');
  if (!(f.wave_speed > 0) || !(f.roam_radius > 0) || !f.start?.pos?.every(Number.isFinite)) throw new SchemaError('sieve-light: start');
  return f;
}

/** How long a number takes before it can be touched, and how long each stretch is left quiet (seconds) */
const GROW = 2;
const SETTLE = 3.5;
const HUSH = 5;

export class SieveLight {
  readonly birth: Float64Array;
  readonly death: Float64Array;
  /** The number that took this one, or 0 */
  readonly taker: Int16Array;
  /** When Trurl speaks, and when the primes rise */
  lineAt = FAR;
  finaleAt = FAR;
  /** Nothing composite is left standing */
  cleared = false;
  private touched = new Set<number>();
  private quiet = 0;
  private readonly by = new Map<number, LightNumber>();
  private readonly prover: number;

  constructor(readonly file: SieveLightFile) {
    this.birth = new Float64Array(file.beyond + 1).fill(FAR);
    this.death = new Float64Array(file.beyond + 1).fill(FAR);
    this.taker = new Int16Array(file.beyond + 1);
    for (const m of file.numbers) this.by.set(m.n, m);
    this.prover = Math.round(Math.sqrt(file.beyond));
  }

  /** Not taken (it may still be growing) */
  standing(n: number): boolean {
    return n >= 1 && n <= this.file.count && this.death[n] === FAR;
  }

  /** Standing and grown enough to answer */
  ready(n: number, now: number): boolean {
    return this.standing(n) && now - this.birth[n]! > GROW;
  }

  /** Everything grows out of the water from 1 outward; whatever still stands is left alone. */
  begin(now: number): void {
    const first = this.birth[1] === FAR;
    for (let n = 1; n <= this.file.count; n++) {
      if (!first && this.standing(n)) continue;
      this.birth[n] = now + (n === 1 ? 0.3 : 1 + Math.sqrt(n - 1) * 0.62);
      this.death[n] = FAR;
      this.taker[n] = 0;
    }
    this.birth[this.file.beyond] = this.lineAt = this.finaleAt = FAR;
    this.cleared = false;
    this.touched.clear();
    this.quiet = now + (first ? 8.5 : 7);
  }

  touch(n: number, now: number): SieveEvent[] {
    if (!this.ready(n, now)) return [];
    const out: SieveEvent[] = [{ kind: 'ring', n, at: now, by: n }];
    if (n === 1) {
      if (this.touched.size) {
        this.begin(now);
        out.push({ kind: 'again', n: 1, at: now, by: 1 });
      }
      return out;
    }
    if (this.cleared) {
      for (let m = 2 * n; m <= this.file.count; m += n) out.push({ kind: 'wake', n: m, at: now + this.reach(n, m), by: this.taker[m]! });
      if (n === this.prover && this.finaleAt === FAR) {
        const at = now + this.reach(n, this.file.beyond) + 0.6;
        this.birth[this.file.beyond] = at;
        this.lineAt = at + 4.5;
        this.finaleAt = at + 14;
        out.push({ kind: 'beyond', n: this.file.beyond, at, by: n });
      }
      return out;
    }
    this.touched.add(n);
    let last = now;
    for (let m = 2 * n; m <= this.file.count; m += n) {
      if (!this.standing(m)) continue;
      const at = now + this.reach(n, m);
      this.death[m] = at;
      this.taker[m] = n;
      last = Math.max(last, at);
      out.push({ kind: 'fall', n: m, at, by: n });
    }
    if (last > now) this.quiet = last + SETTLE;
    this.cleared = this.file.numbers.every((m) => m.factors.length < 2 || !this.standing(m.n));
    if (this.cleared) this.quiet = last + HUSH;
    return out;
  }

  /** The number that asks to be touched next, or 0 while things settle */
  calling(now: number): number {
    if (this.finaleAt < FAR) return now > this.finaleAt + 14 ? 1 : 0;
    if (now < this.quiet) return 0;
    if (this.cleared) return this.prover;
    for (let n = 2; n <= this.file.count; n++) if (this.standing(n) && !this.touched.has(n)) return n;
    return 0;
  }

  /** Seconds for a ripple to go from a to b */
  private reach(a: number, b: number): number {
    const p = this.by.get(a)!.pos;
    const q = this.by.get(b)!.pos;
    return Math.hypot(q[0] - p[0], q[1] - p[1]) / this.file.wave_speed;
  }
}
