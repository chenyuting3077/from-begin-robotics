/** Checks the NDT math of lecture 15 and the numbers its figures and captions show. Usage: npx esbuild scripts/check-ndt.ts --bundle --platform=node --format=esm --log-level=error | node --input-type=module */
import { strict as assert } from 'node:assert';
import { END, GRID, PATH, MAP, PROBE, SCAN, START, STARTS, at, cells, eigen, error, found, gauss, pclScore, terms } from '../src/lectures/ndt/ndt';

const near = (a: number, b: number, tol: number, what: string) => assert(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b} ± ${tol}`);

const m = [4, 1, 0.5, 1, 3, 0.2, 0.5, 0.2, 1], [vals, vecs] = eigen(m);
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) near([0, 1, 2].reduce((s, k) => s + vecs[3 * r + k] * vals[k] * vecs[3 * c + k], 0), m[3 * r + c], 1e-9, 'eigen rebuilds the matrix');

assert.equal(PATH.length - 1, 13, 'Gauss-Newton stops after 13 steps');
near(error(END).d, 0.007, 0.002, 'it stops 0.7 cm from the true pose');
near(error(END).h, 0.1, 0.05, 'and 0.1° off in heading');
PATH.slice(1).forEach((s, k) => assert(error(s.pose).d < error(PATH[k].pose).d, `step ${k + 1} gets closer`));

near(gauss(0.4).d2, 0.85, 0.005, 'd2 with 0.4 m cells');
near(gauss(0.4).d1, -0.42, 0.005, 'd1 with 0.4 m cells');
const score = (p: typeof START) => { const q = at(p, SCAN[PROBE]); return terms(q, GRID).map(t => pclScore(t.m)); };
score(START).forEach(s => assert(s < 0.01, 'every voxel scores under 0.01 before the alignment'));
near(score(END).reduce((a, b) => a + b, 0), 0.8, 0.02, 'the point scores about 0.8 after');

const count = (size: number) => { const grid = cells(MAP, size); return STARTS.filter(s => found(s, grid, size)).length; };
assert.equal(count(0.4), 16, '0.4 m voxels find the pose from 16 of 48 starts');
assert.equal(count(1.6), 40, '1.6 m voxels find it from 40 of 48');
console.log('ndt checks passed');
