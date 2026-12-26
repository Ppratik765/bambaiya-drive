// Keeps the picture smooth: watches how long frames take and moves up and down a ladder of settings, 0 being the best.
// Down as soon as a second of frames is clearly too slow, two or three rungs when it is bad. Up only after a long quiet stretch, one
// rung at a time; a rung that turns out too slow is left alone for longer after every failure, so it never swings to and fro.
const SLOW = 1000 / 55,
  WINDOW = 1000, // milliseconds of frames looked at together
  STALL = 180; // longer than this is a hitch (loading, another program, a hidden tab), not the pace of the machine
export class Governor {
  // rungs: how many there are. start: where to begin. apply(rung): puts it into effect
  constructor({ rungs, start = 0, apply }) {
    this.rungs = rungs;
    this.level = start;
    this.apply = apply;
    this.ms = new Float32Array(400);
    this.sorted = new Float32Array(400);
    this.fails = new Uint8Array(rungs); // how often a rung was tried and found too slow
    this.until = new Float64Array(rungs); // not again before this time
    this.goal = SLOW;
    this.now = 0;
    this.pause(600);
    this.quiet = 0;
    this.last = 0; // pace of the last window
    this.hitches = this.late = 0;
    this.tried = -1; // the rung being tried on the way up
    this.fall = null; // { from, pace }: where the way down began
  }
  // forget the frames so far and look away for a while
  pause(ms) {
    this.n = 0;
    this.sum = 0;
    this.blind = ms;
  }
  go(level) {
    this.level = Math.max(0, Math.min(this.rungs - 1, level));
    this.apply(this.level);
    this.quiet = 0;
    this.late = 0;
    this.pause(700);
  }
  // one frame took ms
  frame(ms) {
    if (ms > STALL) {
      // the odd hitch counts for nothing; a machine that does nothing but hitch is told by several in a row
      if (++this.hitches < 6) return this.pause(200);
    } else this.hitches = 0;
    this.now += ms;
    if (this.blind > 0) {
      this.blind -= ms;
      return;
    }
    if (this.n < 400) this.ms[this.n++] = ms;
    this.sum += ms;
    if (this.sum < WINDOW || this.n < 8) return;
    // the middle eighty in a hundred: a mean, because a display that waits for its beat gives only whole beats
    const s = this.sorted.subarray(0, this.n);
    s.set(this.ms.subarray(0, this.n));
    s.sort();
    const a = Math.floor(this.n * 0.1),
      b = Math.ceil(this.n * 0.9);
    let t = 0;
    for (let i = a; i < b; i++) t += s[i];
    this.judge(t / (b - a), s[b - 1] - s[a]);
    this.n = 0;
    this.sum = 0;
  }
  judge(pace, spread) {
    this.last = pace;
    if (pace > this.goal) {
      this.quiet = 0;
      // a little too slow has to be so twice
      if (pace < this.goal * 1.2 && !this.late) return (this.late = 1);
      if (this.tried === this.level) {
        this.fails[this.level]++;
        this.until[this.level] = this.now + 15000 * 4 ** this.fails[this.level];
        this.tried = -1;
        return this.go(this.level + 1);
      }
      this.fall ??= { from: this.level, pace };
      // three rungs lower and nothing gained: the display itself is held at this pace, as phones do to save power. Back up, content
      if (this.level - this.fall.from >= 3 && pace > this.fall.pace * 0.96 && spread < 3 && pace < 45) {
        this.goal = pace * 1.12;
        const back = this.fall.from;
        this.fall = null;
        return this.go(back);
      }
      if (this.level < this.rungs - 1) this.go(this.level + (pace > this.goal * 2.2 ? 3 : pace > this.goal * 1.5 ? 2 : 1));
      return;
    }
    this.late = 0;
    this.fall = null;
    this.quiet += WINDOW;
    if (this.tried === this.level && this.quiet >= 6000) {
      this.tried = -1; // the new rung holds
      this.fails[this.level] = 0;
    }
    const up = this.level - 1;
    // with a fast display the time left over can be seen; with a common one it has to be tried
    if (up >= 0 && this.quiet >= (pace < 12.5 ? 3000 : 9000) && this.now > this.until[up]) {
      this.tried = up;
      this.go(up);
    }
  }
}
