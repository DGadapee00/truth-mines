/** How smoothly the headset ran, from the times of its frames (milliseconds) */
export class FrameLog {
  private last = -1;
  private total = 0;
  private count = 0;
  private slow = 0;
  constructor(readonly target = 72) {}

  frame(t: number): void {
    const dt = t - this.last;
    // the first frame, and a gap from taking the headset off, say nothing about smoothness
    if (this.last >= 0 && dt > 0 && dt < 500) {
      this.total += dt;
      this.count++;
      if (dt > 1500 / this.target) this.slow++;
    }
    this.last = t;
  }

  get fps(): number {
    return this.count ? (1000 * this.count) / this.total : 0;
  }

  get slowShare(): number {
    return this.count ? this.slow / this.count : 0;
  }

  summary(): string {
    if (this.count < 30) return 'Too short a visit to say how smoothly it ran.';
    return `Ran at ${this.fps.toFixed(0)} frames a second (aim ${this.target}); ${(100 * this.slowShare).toFixed(1)}% of frames were late.`;
  }
}
