import type { Dynamics, Method, Vec } from './integrators';

export interface System {
  x0: Vec;
  f: Dynamics;
  energy: (x: Vec) => number;
}

export const G = 9.8;
const { sin, cos, abs, max, PI } = Math;

/** Thigh and calf of the robot: the mass of the leg is gathered at the knee and at the wheel (kg), both links have the same length (m). */
const KNEE = 0.9, WHEEL = 0.7, L = 0.18, ALL = KNEE + WHEEL;
/** One leg without motors, damping or joint limits. State: thigh angle and speed, calf angle and speed, both angles from straight down. */
export const leg: System = {
  x0: [PI / 1.6, 0, PI / 1.8, 0],
  f([a, u, b, v]) {
    const c = cos(a - b), s = sin(a - b), den = L * (KNEE + WHEEL * s * s);
    return [
      u, (WHEEL * G * sin(b) * c - WHEEL * s * L * (c * u * u + v * v) - ALL * G * sin(a)) / den,
      v, (ALL * (L * u * u * s - G * sin(b) + G * sin(a) * c) + WHEEL * L * v * v * s * c) / den,
    ];
  },
  energy: ([a, u, b, v]) => L * L * (0.5 * ALL * u * u + 0.5 * WHEEL * v * v + WHEEL * u * v * cos(a - b)) + G * L * (ALL * (1 - cos(a)) + WHEEL * (1 - cos(b))),
};

/** Largest energy error of the leg over 2 s. */
export function energyError(m: Method, h: number) {
  let x = leg.x0, worst = 0;
  const e0 = leg.energy(x);
  for (let i = Math.floor(2 / h + 1e-10); i > 0; i--) {
    const next = m.step(leg.f, x, h);
    if (!next) return NaN;
    x = next;
    worst = max(worst, abs(leg.energy(x) - e0));
  }
  return worst;
}
