/** The 3D figures of the NDT sections of lecture 15, in lecture 1's room: ICP's pairs beside NDT's voxels, the story of one alignment, PCL's score of a point, and the starts each voxel size finds the pose from. */
import * as THREE from 'three';
import { FAINT, FOUND, GAUSS, MAP_POINT, MISSED, POSE, PULL, SOURCE, TEXT, UNUSED, VOXEL } from './colors';
import { font } from '../../lib/canvas';
import { label } from '../../lib/figure';
import { BOTTOM, ease, keys, points, view } from '../lio/walls3d';
import { ROOM, type P3, type Pose } from '../what-is-slam/world';
import { END, GRID, MAP, NEAR, OUTLIER, PATH, PROBE, SCAN, SIZE, START, STARTS, TRUTH, align, at, cells, eigen, error, index, keyOf, pclScore, terms, type Cell, type Grid } from './ndt';

const { sqrt, min, max, floor, hypot, sin, cos, acos, atan2, PI } = Math;
interface Shot { eye: P3; look: P3 }
const lerp3 = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const lerpPose = (a: Pose, b: Pose, k: number): Pose => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const V = (p: P3) => new THREE.Vector3(...p);
/** The pose `u` of the way along the Gauss-Newton run, from START to where it stops. */
const along = (u: number): Pose => { const n = PATH.length - 1, x = min(n, max(0, u * n)), k = min(n - 1, floor(x)); return lerpPose(PATH[k].pose, PATH[k + 1].pose, x - k); };

/** A view with the floor of lecture 1's room, and a camera that flies to a named shot and then lets the reader turn it. */
function stage(box: HTMLElement, overlay: string, fov = 42) {
  const v = view(box, overlay, fov, true), scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(3, -2, 10); scene.add(sun, new THREE.HemisphereLight(0xdfe7ee, 0x1a1c1e, 1.5));
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x1 + 6, ROOM.y1 + 6), new THREE.MeshStandardMaterial({ color: 0x1d2023, roughness: 1, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  floorMesh.position.set(ROOM.x1 / 2, ROOM.y1 / 2, 0);
  const grid = new THREE.GridHelper(ROOM.x1 + 6, ROOM.x1 + 6, 0x30353a, 0x272b2f); grid.rotation.x = PI / 2; grid.position.set(ROOM.x1 / 2, ROOM.y1 / 2, 0.002);
  scene.add(floorMesh, grid);
  let goal = '', from: Shot | null = null, to: Shot | null = null, since = 0;
  v.controls.addEventListener('start', () => { to = null; });
  const round = (s: Shot) => { const o = s.eye.map((x, i) => x - s.look[i]), r = hypot(...o); return { r, up: acos(o[2] / r), az: atan2(o[1], o[0]) }; };
  const fly = (name: string, shot: Shot, ms = 1400) => {
    if (name !== goal) {
      if (!goal) { v.camera.position.set(...shot.eye); v.controls.target.set(...shot.look); }
      else { from = { eye: v.camera.position.toArray() as P3, look: v.controls.target.toArray() as P3 }; to = shot; since = performance.now(); }
      goal = name;
    }
    if (to && from) {
      // Round the look point, not in a straight line, which put most of the turn at one end of the move.
      const k = ease((performance.now() - since) / ms), a = round(from), b = round(to), turn = ((b.az - a.az + 3 * PI) % (2 * PI)) - PI;
      const look = lerp3(from.look, to.look, k), r = a.r * (b.r / a.r) ** k, up = a.up + (b.up - a.up) * k, az = a.az + turn * k;
      v.controls.target.set(...look); v.camera.position.set(look[0] + r * sin(up) * cos(az), look[1] + r * sin(up) * sin(az), look[2] + r * cos(up));
      if (k >= 1) to = null;
    }
  };
  const render = (w: number, vh: number) => { v.renderer.setViewport(0, BOTTOM, w, vh); v.camera.aspect = w / vh; v.camera.updateProjectionMatrix(); v.renderer.render(scene, v.camera); };
  return { ...v, scene, fly, render };
}

const cloud = (list: P3[], color: string, size: number, opacity = 1) => {
  const c = points(list.length, color, size); c.pos.set(list.flat());
  const m = c.p.material as THREE.PointsMaterial; if (opacity < 1) Object.assign(m, { transparent: true, opacity, depthWrite: false });
  return c;
};
/** Points that move with a pose: the scan, or the same scan where it started. */
function scanCloud(color: string, size: number, opacity = 1) {
  const c = cloud(SCAN, color, size, opacity);
  const m = c.p.material as THREE.PointsMaterial;
  return { p: c.p, fade: (k: number) => { m.transparent = true; m.opacity = k; m.depthWrite = k >= 1; }, place: (pose: Pose) => { SCAN.forEach((q, i) => c.pos.set(at(pose, q), 3 * i)); c.geo.attributes.position.needsUpdate = true; } };
}
const glassy = (color: string, opacity: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: true, opacity, depthWrite: false });
/** One ellipsoid per voxel: the unit sphere stretched along its Gaussian's axes. */
function blobs(list: Cell[], color: string, opacity: number) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), glassy(color, opacity), max(1, list.length)), m = new THREE.Matrix4();
  list.forEach((c, i) => { const a = c.axes; m.set(a[0], a[1], a[2], c.mu[0], a[3], a[4], a[5], c.mu[1], a[6], a[7], a[8], c.mu[2], 0, 0, 0, 1); mesh.setMatrixAt(i, m); });
  mesh.count = list.length; mesh.frustumCulled = false;
  return mesh;
}
const blob = (c: Cell, color: string, opacity: number) => blobs([c], color, opacity);
const corner = (key: number, size: number): P3 => [(floor(key / 4e6) - 1000) * size, ((floor(key / 2000) % 2000) - 1000) * size, ((key % 2000) - 1000) * size];
/** The edges of the cubes with keys `list`, `size` on a side. */
function boxes(list: number[], size: number, color: string, opacity: number) {
  const pos: number[] = [];
  for (const key of list) {
    const [x, y, z] = corner(key, size), c = (i: number): P3 => [x + (i & 1) * size, y + ((i >> 1) & 1) * size, z + ((i >> 2) & 1) * size];
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) pos.push(...c(a), ...c(b));
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity })); lines.frustumCulled = false;
  return lines;
}
// Drawn over everything: the followed point sits inside its voxel's ellipsoid.
const ball = (color: string, r: number) => Object.assign(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, depthTest: false, transparent: true })), { renderOrder: 10 });
const placeBot = (g: THREE.Object3D, [x, y, h]: Pose) => { g.position.set(x, y, 0); g.rotation.z = h; };
/** A flat arrow on the floor at a pose. */
const mark = (color: string, opacity = 0.9) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[0.34, 0], [-0.18, 0.2], [-0.08, 0], [-0.18, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)))), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false })); m.renderOrder = 2; return m; };

/** Pairs or voxels: the same scan, 0.36 m and 5° off, with each point joined to its nearest map point on the left and among the voxels' Gaussians on the right. */
export function createPairView(box: HTMLElement, overlay: string) {
  const s = stage(box, overlay, 44), inRegion = (p: P3) => p[0] > 0.6 && p[0] < 5.6 && p[1] > -0.3 && p[1] < 1.5;
  const near = MAP.filter(p => p[0] > 0.2 && p[0] < 6 && p[1] > -0.4 && p[1] < 2), mine = SCAN.map(q => at(START, q)).filter(inRegion), pairs: number[] = [];
  for (const p of mine) { let best = near[0], d = Infinity; for (const q of near) { const e = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (e < d) { d = e; best = q; } } pairs.push(...p, ...best); }
  const map = cloud(near, MAP_POINT, 0.035), scan = cloud(mine, SOURCE, 0.07);
  const links = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pairs, 3)), new THREE.LineBasicMaterial({ color: PULL })); links.frustumCulled = false;
  const shells = blobs([...GRID.values()].filter(c => c.mu[0] > 0.2 && c.mu[0] < 6 && c.mu[1] < 2), GAUSS, 0.3);
  s.scene.add(map.p, scan.p, links, shells);
  return () => {
    s.fly('pairs', { eye: [1.6, 3.3, 2.3], look: [3.1, 0.2, 0.55] });
    const f = s.frame(); if (!f) return;
    const { w, h, vh, g } = f, half = w / 2, r = s.renderer;
    r.setScissorTest(true); s.camera.aspect = half / vh; s.camera.updateProjectionMatrix();
    for (const [x0, left] of [[0, true], [half, false]] as const) {
      links.visible = left; shells.visible = !left; (map.p.material as THREE.PointsMaterial).opacity = left ? 1 : 0.35; (map.p.material as THREE.PointsMaterial).transparent = !left;
      r.setViewport(x0, BOTTOM, half, vh); r.setScissor(x0, BOTTOM, half, vh); r.render(s.scene, s.camera);
    }
    r.setScissorTest(false);
    g.strokeStyle = FAINT; g.lineWidth = 1; g.beginPath(); g.moveTo(half, 30); g.lineTo(half, h - 26); g.stroke();
    label(g, 'ICP: each point and its nearest map point', [half / 2, 18], PULL, 'center', half - 12);
    label(g, 'NDT: the Gaussians of the map’s voxels', [half * 1.5, 18], GAUSS, 'center', half - 12);
    keys(g, w, h, 'orange: the scan, 0.36 m and 5° off · yellow: pairs · blue: Gaussians');
  };
}

const neighbours = (p: P3, grid: Grid = GRID, size = SIZE) => { const [i, j, k] = index(p, size); return NEAR.map(([a, b, c]) => { const key = keyOf(i + a, j + b, k + c); return { key, cell: grid.get(key) }; }); };
/** The seven voxels round a point: their edges, an ellipsoid for each that holds a Gaussian, and a label spot for each. */
function sevenParts(scene: THREE.Scene) {
  const made = new Map<string, THREE.Object3D[]>(), hide = () => made.forEach(objs => objs.forEach(o => { o.visible = false; }));
  const show = (p: P3, kept: (c: Cell) => boolean) => {
    const list = neighbours(p), id = list.map(n => n.key).join(',');
    for (const [k, objs] of made) objs.forEach(o => { o.visible = k === id; });
    if (!made.has(id)) {
      const objs: THREE.Object3D[] = [boxes(list.map(n => n.key), SIZE, UNUSED, 0.6)];
      for (const n of list) if (n.cell) { const b = blob(n.cell, kept(n.cell) ? VOXEL : UNUSED, 0.45); b.userData.cell = n.cell; objs.push(b); }
      objs.forEach(o => scene.add(o)); made.set(id, objs);
    }
    const objs = made.get(id)!;
    objs.slice(1).forEach(o => { const c = o.userData.cell as Cell; ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(kept(c) ? VOXEL : UNUSED); });
    return list.map((n, i) => ({ ...n, at: corner(n.key, SIZE).map(x => x + SIZE / 2) as P3, middle: i === 0 }));
  };
  return { show, hide };
}

const probeAt = (pose: Pose) => at(pose, SCAN[PROBE]), MID_PROBE = probeAt(lerpPose(START, END, 0.5));
// Aimed up and to the left of the point, so the voxels sit low and right, clear of the inset in the top left corner.
const AIM: P3 = [MID_PROBE[0] - 0.12, MID_PROBE[1] + 0.09, MID_PROBE[2] + 0.22];
const PROBE_SHOT: Shot = { eye: [AIM[0] - 0.9, AIM[1] - 1.25, AIM[2] + 1.3], look: AIM };
// All on one side of the room, so going from one to another is a push in or out, not a swing over the top.
const SHOT: Shot = { eye: [TRUTH[0] - 1.7, TRUTH[1] - 2.7, 3.7], look: [TRUTH[0] + 0.7, TRUTH[1] + 0.4, 0.4] };
const TOP: Shot = { eye: [TRUTH[0], TRUTH[1] - 1.2, 7.2], look: [TRUTH[0], TRUTH[1] + 0.3, 0] };
/** The point's own Gaussian in the top left corner, cut along and across the wall, with 15 cm marked each way in that direction's standard deviations. */
function ruler(g: CanvasRenderingContext2D, sd: { wide: number; thin: number }) {
  const k = 220, x = 10, y = 30, cx = x + 60, cy = y + 60, bar = 0.15 * k;
  g.save(); g.fillStyle = 'rgba(16,18,20,0.85)'; g.beginPath(); g.roundRect(x, y, 200, 80, 8); g.fill();
  g.globalAlpha = 0.35; g.fillStyle = GAUSS; g.beginPath(); g.ellipse(cx, cy, 2 * sd.wide * k, 2 * sd.thin * k, 0, 0, 2 * PI); g.fill();
  g.globalAlpha = 1; g.strokeStyle = TEXT; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + bar, cy); g.moveTo(cx, cy); g.lineTo(cx, cy - bar); g.stroke(); g.restore();
  label(g, 'σ: standard deviation', [x + 8, y + 14], UNUSED, 'left');
  label(g, `15 cm = ${(0.15 / sd.thin).toFixed(1)}σ`, [cx + 8, cy - bar + 6], TEXT, 'left');
  label(g, `15 cm = ${(0.15 / sd.wide).toFixed(1)}σ`, [cx + bar + 6, cy + 4], TEXT, 'left');
}

/** How far `pose` is from the true pose, large in the top right corner. */
function big(g: CanvasRenderingContext2D, w: number, pose: Pose) {
  const e = error(pose), cm = e.d * 100;
  g.font = font(26, '700'); g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = TEXT;
  g.fillText(`${cm >= 1 ? cm.toFixed(0) : cm.toFixed(1)} cm · ${e.h.toFixed(1)}°`, w - 14, 66);
  label(g, 'from the true pose', [w - 14, 82], UNUSED, 'right');
}
/** Each shown point's pull, −Σ Σ⁻¹e over its kept voxels, as a line from where the point is at step `k`. */
function pullLines(scene: THREE.Scene) {
  const shown = SCAN.map((_, i) => i).filter(i => i % 4 === 0), pos = new Float32Array(shown.length * 6);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.LineBasicMaterial({ color: PULL })); lines.frustumCulled = false;
  // One scale for every step, from the first, so a shorter line is a weaker pull.
  const n0 = shown.map(i => hypot(...PATH[0].pull[i])).sort((a, b) => a - b), top = n0[floor(n0.length * 0.95)] || 1;
  scene.add(lines);
  return (k: number, grow: number) => {
    shown.forEach((i, n) => {
      const p = at(PATH[k].pose, SCAN[i]), f = PATH[k].pull[i], len = hypot(...f), L = 0.5 * grow * sqrt(min(1, len / top)) / (len || 1);
      pos.set([...p, p[0] + f[0] * L, p[1] + f[1] * L, p[2] + f[2] * L], 6 * n);
    });
    lines.geometry.attributes.position.needsUpdate = true; lines.visible = grow > 0.01;
  };
}
/** Gauss-Newton at `it`: whole steps done, and the fraction plays the next: each point's pull, then the move. */
function gnAt(it: number) {
  const last = PATH.length - 1, k = min(last, floor(it)), phase = it - k;
  const pose = k >= last ? END : lerpPose(PATH[k].pose, PATH[k + 1].pose, ease((phase - 0.5) / 0.45));
  const grow = k >= last ? 0 : phase < 0.5 ? ease(phase / 0.3) : 1 - ease((phase - 0.5) / 0.25);
  return { k, last, pose, grow, pulling: k < last && phase < 0.5 };
}
export const LAST = PATH.length - 1, STEP_S = 1.3;
/** When each beat of section 6 starts, in seconds, all seen from above so the camera stays put: the Gaussians, the scan at the initial pose, the steps, the pose. */
export const BEAT = { start: 3, steps: 5, end: 5 + LAST * STEP_S, last: 9 + LAST * STEP_S };
const SAY = [
  'The map is split into voxels 0.4 m on a side, and the points of each become a Gaussian: the blue ellipsoids.',
  'The scan starts from an initial pose, 0.36 m and 5° off.',
  'Each step computes every point’s residuals, then moves and turns the whole scan at once.',
  'From 36 cm and 5° off to 0.7 cm and 0.1° in 13 steps: this pose is the odometry.',
];
export type MapStep = 'points' | 'voxels' | 'gaussians';
export type ProbeStep = 'start' | 'after';
export type Story = { section: 3; step: MapStep; t: number } | { section: 4; step: ProbeStep; t: number } | { section: 5; it: number } | { section: 8; time: number };
/** Sections 1, 2, 3 and 6 in one scene: the camera moves only when the section changes. Returns the blocks of the loop at work and, in section 6, the sentence for the beat. */
export function createStoryView(box: HTMLElement, overlay: string) {
  const s = stage(box, overlay, 42), all = [...GRID.values()];
  const map = cloud(MAP, MAP_POINT, 0.03), cubes = boxes(all.map(c => c.key), SIZE, VOXEL, 0.45), shells = blobs(all, GAUSS, 0.3);
  const ghost = scanCloud(SOURCE, 0.05, 0.3), scan = scanCloud(SOURCE, 0.06), was = mark(SOURCE, 0.35), now = mark(SOURCE), probe = ball(PULL, 0.07), seven = sevenParts(s.scene), pull = pullLines(s.scene);
  s.scene.add(map.p, cubes, shells, ghost.p, scan.p, probe, was, now); ghost.place(START); placeBot(was, START);
  const dot = scan.p.material as THREE.PointsMaterial;
  const fade = (o: THREE.Object3D, k: number) => { const m = (o as THREE.Mesh).material as THREE.Material; m.transparent = true; m.opacity = k; m.depthWrite = false; o.visible = k > 0.01; };
  // Compiled now, with each material as it will be drawn: compiling when a part first shows stalls a frame in the middle of a camera move.
  scan.fade(1); fade(map.p, 1); seven.show(probeAt(START), () => true); s.renderer.compile(s.scene, s.camera); seven.hide();
  return (st: Story) => {
    let title = '', color = SOURCE, legend = '', pose: Pose | null = null, lab: { p: P3; text: string; color: string; dy: number }[] = [], active: number[] = [], say = '';
    let sigma: { wide: number; thin: number } | null = null;
    const show = (o: { cubes?: number; shells?: number; map?: number; scan?: number; ghost?: boolean; marks?: boolean; dot?: number }) => {
      fade(cubes, o.cubes ?? 0); fade(shells, o.shells ?? 0); fade(map.p, o.map ?? 1);
      scan.p.visible = (o.scan ?? 0) > 0; if (o.scan) scan.fade(o.scan); ghost.p.visible = !!o.ghost; was.visible = now.visible = !!o.marks; dot.size = o.dot ?? 0.06;
    };
    probe.visible = false; seven.hide(); pull(0, 0);
    const mapBeat = (step: MapStep, t: number, name = 'wide', shot = SHOT) => {
      s.fly(name, shot);
      const k = ease(t / 1.5);
      show(step === 'points' ? {} : step === 'voxels' ? { cubes: 0.45 * k } : { cubes: 0.45 * (1 - k), shells: 0.35 * ease((t - 0.4) / 1.5), map: 1 - 0.75 * k });
      title = { points: 'the map: points from 24 scans', voxels: `the map split into voxels ${SIZE} m on a side`, gaussians: `a Gaussian in each of ${all.length} voxels` }[step];
      color = { points: MAP_POINT, voxels: VOXEL, gaussians: GAUSS }[step];
      legend = { points: 'grey: map points', voxels: 'grey: map points · green: voxels', gaussians: 'blue: each Gaussian, 2 standard deviations out' }[step];
    };
    const probeBeat = (p: Pose) => {
      s.fly('probe', PROBE_SHOT);
      color = VOXEL; show({ shells: 0.15, map: 0.2, scan: 0.6, dot: 0.035 }); scan.place(p);
      const q = probeAt(p), ts = terms(q, GRID); probe.visible = true; probe.position.set(...q);
      const near = seven.show(q, c => ts.some(x => x.cell === c && x.kept));
      near.forEach(n => {
        if (!n.cell) return; const m = ts.find(x => x.cell === n.cell)!.m;
        lab.push({ p: n.at, text: m > OUTLIER ? m.toFixed(0) : m.toFixed(1), color: m > OUTLIER ? UNUSED : VOXEL, dy: n.middle ? 26 : 0 });
      });
      const mid = near.find(n => n.middle)?.cell;
      if (mid) { const [val] = eigen(mid.cov); sigma = { wide: sqrt(Math.max(...val)), thin: sqrt(Math.min(...val)) }; }
      legend = 'yellow: the point · green: kept · grey: over 20, rejected';
    };
    const stepBeat = (it: number, pulls: boolean) => {
      s.fly('top', TOP);
      const g = gnAt(it);
      pose = g.pose; show({ shells: 0.35, map: 0.1, scan: 1, ghost: true, marks: true });
      scan.place(pose); placeBot(now, pose);
      if (pulls) pull(min(g.k, g.last), g.grow);
      active = g.k < g.last ? [g.pulling ? 2 : 3] : [4];
      title = g.k >= g.last ? `converged after ${g.last} steps: the step is under 0.01` : pulls ? `step ${g.k + 1} of ${g.last}: ${g.pulling ? 'each point’s pull' : 'the pose moves'}` : `step ${g.k + 1} of ${g.last}`;
      legend = `faint orange: start · orange: the scan now${pulls ? ' · yellow: pulls, √ scale' : ''}`;
    };
    if (st.section === 3) mapBeat(st.step, st.t);
    else if (st.section === 4) {
      probeBeat(st.step === 'start' ? START : along(ease((st.t - 0.8) / 3)));
      title = st.step === 'start' ? 'one point checks 7 voxels: eᵀΣ⁻¹e in each with a Gaussian' : st.t < 3.8 ? 'the scan moves as section 3 will move it' : 'aligned: the same point and its 7 voxels now';
    } else if (st.section === 5) stepBeat(st.it, true);
    else {
      const T = st.time, b = T < BEAT.start ? 0 : T < BEAT.steps ? 1 : T < BEAT.end ? 2 : 3;
      if (b === 0) { mapBeat('gaussians', T, 'top', TOP); fade(cubes, 0); title = 'voxel construction'; active = [0]; }
      else if (b === 1) { stepBeat(0, false); title = 'the scan at the initial pose, 0.36 m and 5° off'; active = [1]; }
      else if (b === 2) stepBeat((T - BEAT.steps) / STEP_S, false);
      else { stepBeat(LAST, false); title = 'the pose: this scan’s odometry'; color = POSE; }
      say = SAY[b];
    }
    const f = s.frame(); if (!f) return { active, say };
    const { w, h, vh, g } = f;
    s.render(w, vh);
    label(g, title, [w / 2, 18], color, 'center', w - 16);
    // Pushed down past any label above it: from some widths and angles two voxels' labels land on the same spot.
    const placed: number[][] = []; g.font = font(14, '700');
    lab.map(l => { const q = s.at(V(l.p), 0, w, vh); return { ...l, x: q[0], y: q[1] + l.dy }; }).sort((a, b) => a.y - b.y).forEach(l => {
      const half = g.measureText(l.text).width / 2 + 3;
      while (placed.some(([x, y, hw]) => Math.abs(x - l.x) < hw + half && Math.abs(y - l.y) < 15)) l.y += 15;
      placed.push([l.x, l.y, half]); label(g, l.text, [l.x, l.y], l.color); g.font = font(14, '700');
    });
    if (pose) big(g, w, pose);
    if (sigma) ruler(g, sigma);
    keys(g, w, h, legend);
    return { active, say };
  };
}

/** Section 4: the point of section 2 and its seven voxels, scored as PCL does, while the scan moves along the Gauss-Newton run. */
export function createScoreView(box: HTMLElement, overlay: string) {
  const s = stage(box, overlay, 42), map = cloud(MAP, MAP_POINT, 0.03, 0.5), scan = scanCloud(SOURCE, 0.05), probe = ball(PULL, 0.06), seven = sevenParts(s.scene);
  s.scene.add(map.p, scan.p, probe); scan.fade(0.35);
  return (t: number) => {
    const u = ease((t - 3) / 4), pose = along(u), p = at(pose, SCAN[PROBE]);
    scan.place(pose); probe.position.set(...p);
    const ts = terms(p, GRID), list = seven.show(p, c => ts.some(x => x.cell === c && pclScore(x.m) > 0.01)), total = ts.reduce((sum, x) => sum + pclScore(x.m), 0);
    s.fly('score', PROBE_SHOT);
    const f = s.frame(); if (!f) return;
    const { w, h, vh, g } = f;
    s.render(w, vh);
    label(g, u <= 0 ? 'at the initial pose: PCL’s score in Gao’s 7 voxels' : u >= 1 ? 'aligned: the same point and its 7 voxels now' : 'the scan moves to where section 3 stops', [w / 2, 18], VOXEL, 'center', w - 16);
    list.forEach(n => { if (!n.cell) return; const sc = pclScore(ts.find(x => x.cell === n.cell)!.m), q = s.at(V(n.at), 0, w, vh); label(g, sc.toFixed(3), [q[0], q[1] + (n.middle ? 26 : 0)], sc > 0.01 ? VOXEL : UNUSED); });
    label(g, `this point scores ${total.toFixed(3)}`, [w - 14, 46], PULL, 'right');
    keys(g, w, h, 'yellow: the point · green: over 0.01 · grey: under 0.01');
  };
}

export const SIZES = [0.2, 0.4, 0.8, 1.6];
/** Section 5: for each voxel size, the Gaussians and which starts Gauss-Newton finds the pose from, worked out a few starts a frame. */
export function createSizeView(box: HTMLElement, overlay: string) {
  const s = stage(box, overlay, 42), map = cloud(MAP, MAP_POINT, 0.03, 0.7);
  s.scene.add(map.p);
  const made = SIZES.map(size => ({ size, grid: null as Grid | null, shells: null as THREE.InstancedMesh | null, found: [] as boolean[] }));
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }), STARTS.length), m = new THREE.Matrix4(), color = new THREE.Color();
  STARTS.forEach(([x, y], i) => { m.makeTranslation(x, y, 0.03); dots.setMatrixAt(i, m); dots.setColorAt(i, color.set(FAINT)); });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.14, 32), new THREE.MeshBasicMaterial({ color: POSE })); ring.position.set(TRUTH[0], TRUTH[1], 0.035);
  s.scene.add(dots, ring);
  return (k: number) => {
    const cur = made[k];
    cur.grid ??= cells(MAP, cur.size);
    if (!cur.shells) { cur.shells = blobs([...cur.grid.values()], GAUSS, 0.22); s.scene.add(cur.shells); }
    made.forEach(c => { if (c.shells) c.shells.visible = c === cur; });
    for (let n = 0; n < 2 && cur.found.length < STARTS.length; n++) { const e = error(align(STARTS[cur.found.length], cur.grid, cur.size).at(-1)!.pose); cur.found.push(e.d < 0.05 && e.h < 1); }
    STARTS.forEach((_, i) => dots.setColorAt(i, color.set(i < cur.found.length ? (cur.found[i] ? FOUND : MISSED) : FAINT)));
    dots.instanceColor!.needsUpdate = true;
    s.fly('size', { eye: [TRUTH[0] + 0.3, TRUTH[1] - 2.2, 5], look: [TRUTH[0] + 0.3, TRUTH[1] + 0.4, 0] });
    const f = s.frame(); if (!f) return;
    const { w, h, vh, g } = f, n = cur.found.filter(Boolean).length;
    s.render(w, vh);
    label(g, cur.found.length < STARTS.length ? `${cur.size} m voxels: found from ${n} of the first ${cur.found.length} starts` : `${cur.size} m voxels: the pose found from ${n} of ${STARTS.length} starts`, [w / 2, 18], TEXT, 'center', w - 16);
    keys(g, w, h, 'white: found the pose (ring) · grey: stopped elsewhere · dark: not yet');
  };
}
