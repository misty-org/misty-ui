type Sample = { t: number; x: number; y: number };

const capacity = 12;
const recentSpan = 100;
const stale = 50;

/**
 * How fast a finger is moving, from a short ring of its latest positions: the speed over the last
 * tenth of a second, in pixels per second, and nothing once it has held still for a moment, so a
 * finger that stops before lifting doesn't fling what it held.
 */
export class VelocityTracker {
  private samples: Sample[] = [];
  private next = 0;

  /** Records where the finger is at `t` milliseconds. */
  add(t: number, x: number, y: number): void {
    const sample = { t, x, y };
    if (this.samples.length < capacity) this.samples.push(sample);
    else this.samples[this.next] = sample;
    this.next = (this.next + 1) % capacity;
  }

  /** Forgets every sample, for the next gesture. */
  reset(): void {
    this.samples = [];
    this.next = 0;
  }

  /** The velocity at `now` milliseconds (the latest sample's time when left out), in px per second. */
  velocity(now?: number): { x: number; y: number } {
    const ordered = [...this.samples].sort((a, b) => a.t - b.t);
    const newest = ordered[ordered.length - 1];
    if (!newest || ordered.length < 2) return { x: 0, y: 0 };
    if ((now ?? newest.t) - newest.t > stale) return { x: 0, y: 0 };
    const recent = ordered.filter((sample) => newest.t - sample.t <= recentSpan);
    const oldest = recent[0];
    if (!oldest || oldest === newest) return { x: 0, y: 0 };
    const span = newest.t - oldest.t;
    if (span <= 0) return { x: 0, y: 0 };
    return { x: ((newest.x - oldest.x) / span) * 1000, y: ((newest.y - oldest.y) / span) * 1000 };
  }
}
