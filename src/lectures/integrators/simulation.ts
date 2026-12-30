import { METHODS, type Method, type Vec } from './integrators';
import { energyError, leg } from './systems';

export const DTS = [0.001, 0.002, 0.005, 0.01, 0.02], END = 10;

interface Run {
  x: Vec;
  worst: number;
  /** Time and energy error, at most one entry every 10 ms. */
  log: [number, number][];
  dead: boolean;
}

/** The running simulation: one copy of the leg per method. */
export const sim = {
  dt: 0.005,
  ticks: 0,
  owed: 0,
  e0: 0,
  runs: [] as Run[],
  /** The methods of the energy figure: Forward Euler, RK4 and Backward Euler. */
  shown: new Set<Method>([METHODS[0], METHODS[2], METHODS[3]]),

  get time() { return this.ticks * this.dt; },
  get visible() { return METHODS.map((m, i) => ({ m, run: this.runs[i] })).filter(({ m }) => this.shown.has(m)); },

  restart() {
    this.ticks = this.owed = 0;
    this.e0 = leg.energy(leg.x0);
    this.runs = METHODS.map(() => ({ x: [...leg.x0], worst: 0, log: [[0, 0]], dead: false }));
  },

  /** Advances all integrators by the time that has passed. */
  catchUp() {
    for (; this.owed >= this.dt && this.time < END - 1e-9; this.owed -= this.dt) this.advance();
  },

  advance() {
    this.ticks++;
    const t = this.time, every = Math.max(1, Math.round(0.01 / this.dt));
    METHODS.forEach((m, i) => {
      const run = this.runs[i];
      if (run.dead) return;
      const x = m.step(leg.f, run.x, this.dt), e = x ? leg.energy(x) - this.e0 : NaN;
      if (!x || !Number.isFinite(e) || Math.abs(e) > 1e6) { run.dead = true; return; }
      run.x = x;
      run.worst = Math.max(run.worst, Math.abs(e));
      if (this.ticks % every === 0) run.log.push([t, e]);
    });
  },
};

let orders: number[][] | undefined;
/** Energy error of every method at every timestep, computed on first use. */
export const orderData = () => (orders ??= METHODS.map(m => DTS.map(h => energyError(m, h))));
