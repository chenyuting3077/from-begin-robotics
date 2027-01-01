/** Checks the maps behind the nvblox lecture against the scene they are built from. Usage: node scripts/check-nvblox.ts */
import assert from 'node:assert/strict';
import { ALL, CHAIR, NX, OLD, TRUNC, Tsdf, VOXEL, at, cameras, drive, esdf, inflated, layer, nearest, route, slice, smooth, type P2 } from '../src/lectures/nvblox/world.ts';
const cell = ([x, y]: P2) => Math.floor(y / VOXEL) * NX + Math.floor(x / VOXEL);
let t0 = performance.now();
assert.equal(inflated(Math.fround(0.2)), 253, 'a cell exactly half a width away is one the robot would touch');
const t = drive(); console.log('drive', Math.round(performance.now() - t0), 'ms');
const near = (d: number, want: number) => assert.ok(Math.abs(d - want) < 0.03, `${d} is not ${want}`);

// one image: the carton's side facing a camera straight on
const one = new Tsdf().add({ x: 2.5, y: 0.45, z: 0.25, yaw: 0 }, OLD);
const row = (x: number) => at(Math.floor(x / VOXEL), 9, layer(0.25));
near(one.dist[row(3.22)], 0.075); near(one.dist[row(2.8)], TRUNC); near(one.dist[row(3.37)], -0.075);
assert.equal(one.weight[row(3.62)], 0, 'far behind the surface stays unseen');

const band = slice(t, 0.04, 0.4), low = slice(t, -0.1, 0.4), high = slice(t, 0.04, 0.8), under: P2 = [2.2, 2.4], open: P2 = [2.2, 1.5];
assert.ok(band[cell(under)] > 0 && band[cell(open)] > 0, 'under the table is free');
assert.ok(high[cell(under)] <= 0, 'a higher band makes the table top an obstacle');
assert.ok(low[cell(open)] <= 0, 'a band from below the floor makes the floor an obstacle');
assert.ok(band[cell([1.62, 2.12])] <= 0 && band[cell([4.12, 1.32])] <= 0, 'legs are obstacles');
console.log('floor taken as obstacle in the band:', [...band].filter((d, n) => d <= 0 && Math.floor(n / NX) > 24 && Math.floor(n / NX) < 26 && n % NX > 5 && n % NX < 78).length, 'cells');

const slab = Uint8Array.from({ length: band.length }, (_, n) => { const x = ((n % NX) + 0.5) * VOXEL, y = (Math.floor(n / NX) + 0.5) * VOXEL; return Number(OLD.some(b => b.z0 < 0.4 && x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1)); });
const e = esdf(band), exact = nearest(n => band[n] <= 0 && band[n] >= -0.1).dist;
assert.ok(e.dist.every((d, n) => !(band[n] > 0) || (d > exact[n] - 1e-4 && d < exact[n] + 0.04)), 'the block sweeps stay within 4 cm of the exact distance');
 console.log('ESDF at', open, e.dist[cell(open)], 'TSDF', band[cell(open)]);
const plan = (flat: Float32Array) => route(Array.from(nearest(n => flat[n] <= 0, 0.5).dist, inflated), [0.6, 1.5], [5.4, 1.5]);
const around = plan(band); assert.ok(around.length > 0); assert.ok(around.every(([x, y]) => x < 4.1 || x > 4.5 || y < 1.15 || y > 1.85), 'the path keeps off the chair');
// the chair is taken away while the cameras look at it
const live = new Tsdf(); let frame = 0; const look = (b: typeof ALL) => { cameras({ x: 2.6, y: 1.5, yaw: 0 }).forEach(c => live.add(c, b, frame, 0.005, layer(0.04), layer(0.4))); frame++; };
const legs = () => { const s = slice(live, 0.04, 0.4); for (let j = 24; j < 36; j++) for (let i = 80; i < 92; i++) if (s[j * NX + i] <= 0) return true; return false; };
for (let k = 0; k < 30; k++) look(ALL);
assert.ok(legs()); t0 = performance.now(); let gone = 0; while (legs() && gone < 200) { look(OLD); gone++; }
assert.ok(gone < 200, 'the chair is cleared');
console.log('chair gone after', gone, 'images;', Math.round((performance.now() - t0) / gone), 'ms per update of four cameras', CHAIR.length);
// the loop of section 7: seen before it is taken away, and cleared before the robot is there
const loop = new Tsdf(); let x = 0.6, seenAt = 0, clearAt = 0;
for (let k = 0; x < 3.9; k++) {
  cameras({ x, y: 1.5, yaw: 0 }).forEach(c => loop.add(c, x > 2 ? OLD : ALL, k, 0.01, layer(0.04), layer(0.4)));
  const s = slice(loop, 0.04, 0.4), there = [26, 27, 28, 29, 30, 31, 32, 33].some(j => [82, 83, 84, 85, 86, 87, 88, 89].some(i => s[j * NX + i] <= 0));
  if (there && !seenAt) seenAt = x; if (seenAt && !there && !clearAt) clearAt = x;
  if (k > 3) x += 0.1125;
}
console.log('loop: chair on the map from x =', seenAt.toFixed(2), 'cleared at x =', clearAt.toFixed(2));
assert.ok(seenAt > 0 && seenAt < 1.8 && clearAt > 2 && clearAt < 3.3);
// the chair stays: the robot drives all the way round it, and neither it nor its path enters a cell where it would touch something
const stay = new Tsdf(); let pose = { x: 0.6, y: 1.5, yaw: 0 }, clear = 9, furthest = 0;
for (let k = 0; k < 400 && Math.hypot(5.4 - pose.x, 1.5 - pose.y) > 0.18; k++) {
  cameras(pose).forEach(c => stay.add(c, ALL, k, 0.01, layer(0.04), layer(0.4)));
  const s = slice(stay, 0.04, 0.4), cost = Array.from(nearest(n => s[n] <= 0 || slab[n], 0.5).dist, inflated), path = smooth(route(cost, [pose.x, pose.y], [5.4, 1.5]));
  assert.ok(path.length && path.slice(1).every(p => cost[cell(p)] < 253), `the path keeps out of the cells the robot would touch, image ${k}`);
  for (let q = 0; q < 5; q++) { const to = path.find(p => Math.hypot(p[0] - pose.x, p[1] - pose.y) > 0.15) ?? [5.4, 1.5], a = Math.atan2(to[1] - pose.y, to[0] - pose.x); pose = { x: pose.x + 0.0225 * Math.cos(a), y: pose.y + 0.0225 * Math.sin(a), yaw: pose.yaw + (a - pose.yaw) * 0.2 }; }
  clear = Math.min(clear, Math.hypot(Math.max(4.1 - pose.x, 0, pose.x - 4.5), Math.max(1.3 - pose.y, 0, pose.y - 1.7))); furthest = Math.max(furthest, pose.x);
}
console.log('chair stays: the middle of the robot comes within', clear.toFixed(2), 'm of it and reaches x =', furthest.toFixed(2));
assert.ok(clear > 0.2 && furthest > 5.2);
console.log('all nvblox checks passed');
