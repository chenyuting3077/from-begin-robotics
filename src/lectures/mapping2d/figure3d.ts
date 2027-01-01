/** The 3D figures of lecture 14 in lecture 1's corridor: one renderer moved into whichever panel is on screen, maps drawn on the floor as a texture, and labels on a 2D canvas on top. Usage: const view = createView(); view(box, 'figOv', 'icp', { start: 'close', it: 3 }). */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { canvas } from '../../lib/canvas';
import { label } from '../../lib/figure';
import { t } from '../../lib/i18n';
import { robot, world } from '../what-is-slam/figure';
import { MOUNT, truth, type Pose } from '../what-is-slam/world';
import { FIELD, FREE, FREE_FAINT, MAP, OCCUPIED, POSE, PULL, SOURCE, SUBMAP, UNUSED } from './colors';
import { Field, Grid, ODOM, ODDS, PER_SUBMAP, POSES, buildSubmaps, closeLoop, compose, end, icp, inliers, LEVELS, matchField, scan2d, type Beam, type Iteration, type Raster, type V2 } from './mapping2d';

const { cos, sin, min, max, floor, PI } = Math, D = PI / 180;
export type Section = 'scan' | 'stack' | 'icp' | 'line' | 'field' | 'grid' | 'submap' | 'loop' | 'run';
/** Where each section looks from: the point looked at, azimuth from +x and elevation in degrees, and distance; all from the same side. */
const VIEWS: Record<Section, [[number, number, number], number, number, number]> = {
  scan: [[5.5, 3, 0], -96, 58, 11.5], stack: [[6, 4, 0], -92, 70, 22], icp: [[6, 3.2, 0], -92, 72, 11], line: [[7.4, 0.7, 0], -92, 66, 5],
  field: [[6, 3.8, 0], -92, 72, 13.5], grid: [[6.4, 1.3, 0], -92, 80, 7], submap: [[6, 3.8, 0], -94, 64, 16], loop: [[5, 3.6, 0], -94, 64, 16], run: [[6, 3.8, 0], -94, 64, 21],
};

/** The two scans of sections 4 to 6: the map is the scan taken at A, and the scan taken 0.68 m further, at B, is matched to it. */
export const A = truth(0.06), B = truth(0.085);
const TARGET: V2[] = scan2d(A).map(b => end(A, b)), SOURCE_BEAMS = scan2d(B);
const off = ([dx, dy, dh]: [number, number, number]): Pose => [B[0] + dx, B[1] + dy, B[2] + dh * D];
/** The starts of sections 4 to 6, turned 8°, 50° and 70° from the truth. */
export const STARTS = { close: off([0.3, 0.2, 8]), half: off([0.2, 0.3, 50]), far: off([0, 0, 70]) };
const memo = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };
export const icpRuns = memo(() => ({ close: icp(SOURCE_BEAMS, TARGET, STARTS.close, 'point'), far: icp(SOURCE_BEAMS, TARGET, STARTS.far, 'point'), line: icp(SOURCE_BEAMS, TARGET, STARTS.close, 'line') }));
const fields = new Map<number, { field: Field; run: Iteration[] }>();
export const fieldRun = (cut: number) => {
  if (!fields.has(cut)) { const field = new Field(TARGET, 0.05, cut); fields.set(cut, { field, run: matchField(SOURCE_BEAMS, field, STARTS.half) }); }
  return fields.get(cut)!;
};

/** Section 7: the robot stands at A; a person walks up the corridor, stands in front of it, and walks away. A scan every 0.2 s. */
export const GRID_T = 15, GRID_HZ = 5;
export const person = (s: number) => {
  const go = (a: V2, b: V2, f: number): V2 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], far: V2 = [9.6, 1.6], near: V2 = [6.2, 1.3];
  return s < 3 ? go(far, near, s / 3) : s < 6 ? near : s < 9 ? go(near, far, (s - 6) / 3) : far;
};
/** The cell the person stands on, whose log odds the bar follows. */
export const WATCH: V2 = [6.0, 1.3];

const drive = memo(() => { const subs = buildSubmaps(); return { subs, loop: closeLoop(subs) }; });
const SCAN_A = memo(() => scan2d(A));
const stackEnds = memo(() => POSES.map(p => scan2d(p, 120)));

export function createView() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.setScissorTest(true);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none';
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.5, 80);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = controls.enablePan = false; controls.maxPolarAngle = 1.5; controls.enableDamping = true;
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(2, -4, 12); sun.target.position.set(6, 4, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow, { bias: -0.0005, normalBias: 0.02 });
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 30 });
  scene.add(sun, sun.target, new THREE.HemisphereLight(0xdfe7ee, 0x1a1c1e, 1.4));
  const before = new Set(scene.children);
  world(scene);
  // the room's walls, pillars and crates, made faint where the figure is about the map, so that the map is not hidden behind the real walls
  const solids = scene.children.filter(o => !before.has(o) && o instanceof THREE.Mesh && !(o.geometry instanceof THREE.PlaneGeometry)) as THREE.Mesh[];
  const looks = new Map(solids.map(m => [m, (m.material as THREE.Material).clone()]));
  const faint = new THREE.MeshStandardMaterial({ color: 0x9aa1a8, transparent: true, opacity: 0.08, depthWrite: false });
  const ghost = (on: boolean) => solids.forEach(m => { m.material = on ? faint : looks.get(m)!; m.castShadow = !on; });
  const bot = robot(scene);

  // the floor texture: 40 pixels a metre over x from −1 to 13 and y from −1 to 9
  const S = 40, tex = document.createElement('canvas');
  tex.width = 14 * S; tex.height = 10 * S;
  const floorG = tex.getContext('2d')!, texture = new THREE.CanvasTexture(tex);
  texture.colorSpace = THREE.SRGBColorSpace; texture.magFilter = THREE.NearestFilter;
  const floor2d = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  floor2d.position.set(6, 4, 0.006); floor2d.renderOrder = 1; scene.add(floor2d);
  let drawnKey = '';
  /** Redraws the floor texture only when `key` changes. */
  const paint = (key: string, draw: (g: CanvasRenderingContext2D) => void) => {
    if (key === drawnKey) return;
    drawnKey = key; floorG.setTransform(1, 0, 0, 1, 0, 0); floorG.clearRect(0, 0, tex.width, tex.height);
    floorG.imageSmoothingEnabled = false; floorG.setTransform(S, 0, 0, -S, S, 9 * S); draw(floorG); texture.needsUpdate = true;
  };
  /** Draws a raster image in the frame of `pose`. */
  const place = (g: CanvasRenderingContext2D, img: HTMLCanvasElement, r: Raster, [x, y, h]: Pose, alpha = 1) => {
    g.save(); g.translate(x, y); g.rotate(h); g.translate(r.x0, r.y0); g.scale(r.res, r.res); g.globalAlpha = alpha; g.drawImage(img, 0, 0); g.restore();
  };

  const pos = new Float32Array(60_000 * 3), col = new Float32Array(60_000 * 3), cloud = new THREE.BufferGeometry();
  cloud.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cloud.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(cloud, new THREE.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true }));
  points.frustumCulled = false; points.renderOrder = 2;
  const segs = new LineSegments2(new LineSegmentsGeometry(), new LineMaterial({ vertexColors: true, linewidth: 1.5, transparent: true, opacity: 0.85 }));
  segs.frustumCulled = false; segs.renderOrder = 3;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 48), new THREE.MeshBasicMaterial({ color: POSE, side: THREE.DoubleSide }));
  const body = new THREE.Group(), cloth = new THREE.MeshStandardMaterial({ color: 0x8c7a66, roughness: 0.8 });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.4, 24), cloth), head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), cloth);
  torso.rotation.x = PI / 2; torso.position.z = 0.7; head.position.z = 1.55; body.add(torso, head);
  scene.add(points, segs, ring, body);
  const color = new THREE.Color();
  type Dot = [V2, string, number?];
  const setPoints = (list: Dot[]) => {
    const n = min(list.length, 60_000);
    for (let i = 0; i < n; i++) { const [[x, y], c, z = MOUNT] = list[i]; pos.set([x, y, z], 3 * i); color.set(c); col.set([color.r, color.g, color.b], 3 * i); }
    cloud.setDrawRange(0, n); cloud.attributes.position.needsUpdate = cloud.attributes.color.needsUpdate = true;
  };
  const setSegs = (list: [V2, V2, string, number?][]) => {
    segs.visible = list.length > 0;
    if (!segs.visible) return;
    segs.geometry.dispose(); segs.geometry = new LineSegmentsGeometry();
    segs.geometry.setPositions(list.flatMap(([a, b, , z = MOUNT]) => [a[0], a[1], z, b[0], b[1], z]));
    segs.geometry.setColors(list.flatMap(([, , c]) => { color.set(c); return [color.r, color.g, color.b, color.r, color.g, color.b]; }));
  };
  const placeBot = ([x, y, h]: Pose, c: string) => { bot.g.visible = true; bot.g.position.set(x, y, 0); bot.g.rotation.z = h; bot.stripe.color.set(c); bot.stripe.emissive.set(c); };
  const scanDots = (pose: Pose, beams: Beam[], c = SOURCE): Dot[] => beams.map(b => [end(pose, b), c]);
  /** A submap's frame: two short green axes and its name, drawn as segments. */
  const frame = ([x, y, h]: Pose): [V2, V2, string, number][] => [[[x, y], [x + 0.8 * cos(h), y + 0.8 * sin(h)], SUBMAP, 0.05], [[x, y], [x - 0.5 * sin(h), y + 0.5 * cos(h)], SUBMAP, 0.05]];

  // images of rasters, made once
  const fieldImage = (f: Field) => {
    const c = document.createElement('canvas'); c.width = f.w; c.height = f.h;
    const g = c.getContext('2d')!, img = g.createImageData(f.w, f.h); color.set(FIELD);
    for (let j = 0; j < f.h; j++) for (let i = 0; i < f.w; i++) { const k = j * f.w + i, a = 1 - f.d[k] / f.cut; img.data.set([color.r * 255, color.g * 255, color.b * 255, a > 0 ? 40 + 200 * a : 0], 4 * k); }
    g.putImageData(img, 0, 0); return c;
  };
  const FLOOR = new THREE.Color(0x1d2023), OCC = new THREE.Color(OCCUPIED), FR = new THREE.Color(FREE);
  /** A grid as an image: occupied cells grey, free cells blue, both stronger the surer they are; unknown cells left clear, or hatched. */
  const gridImage = (gr: Grid, into?: HTMLCanvasElement, free = 1.2) => {
    const c = into ?? document.createElement('canvas'); c.width = gr.w; c.height = gr.h;
    const g = c.getContext('2d')!, img = g.createImageData(gr.w, gr.h);
    for (let k = 0; k < gr.w * gr.h; k++) {
      if (!gr.seen[k]) continue;
      const p = gr.p(k); color.copy(FLOOR).lerp(p > 0.5 ? OCC : FR, p > 0.5 ? min(1, (p - 0.5) * 2.5) : (0.5 - p) * free);
      img.data.set([color.r * 255, color.g * 255, color.b * 255, 235], 4 * k);
    }
    g.putImageData(img, 0, 0); return c;
  };
  const hatch = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) => {
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.strokeStyle = '#5a6067'; g.lineWidth = 0.03;
    for (let s = x0 - (y1 - y0); s < x1; s += 0.2) { g.beginPath(); g.moveTo(s, y0); g.lineTo(s + (y1 - y0), y1); g.stroke(); }
    g.restore();
  };

  // section 7: the grid at each scan, for the clamp last asked
  let gridState = { hi: NaN, upto: -1, grid: new Grid(0.1, 2, -0.5, 9, 3.6) };
  const gridAt = (upto: number, hi: number) => {
    if (gridState.hi !== hi || upto < gridState.upto) gridState = { hi, upto: -1, grid: new Grid(0.1, 2, -0.5, 9, 3.6) };
    for (let k = gridState.upto + 1; k <= upto; k++) { const [px, py] = person(k / GRID_HZ); gridState.grid.insert(A, scan2d(A, 240, [{ x: px, y: py, r: 0.2 }]), { ...ODDS, hi }); }
    gridState.upto = upto; return gridState.grid;
  };
  const gridImg = document.createElement('canvas');

  // sections 8 to 10: each submap's grid after each of its scans, as images
  const snaps = memo(() => drive().subs.map(s => {
    const gr = new Grid(0.05, -6, -6, 12, 12);
    return s.scans.map(({ rel, beams }) => { gr.insert(rel, beams); return { img: gridImage(gr, undefined, 0.3), occ: gr.occupied() }; });
  }));
  /** The occupied cells of submap `i` after its scan `j`, as grey points placed at `origin`. */
  const occDots = (i: number, j: number, origin: Pose, c = MAP): Dot[] => snaps()[i][j].occ.map(q => [compose(origin, [q[0], q[1], 0]).slice(0, 2) as V2, c]);
  const loopImages = memo(() => drive().loop.levels.map(fieldImage));

  let shownIn: HTMLElement | null = null, current: Section | null = null, fly = 1, from = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  const goal = (s: Section) => { const [tg, az, el, dist] = VIEWS[s]; return { t: new THREE.Vector3(...tg), p: new THREE.Vector3(tg[0] + dist * cos(el * D) * cos(az * D), tg[1] + dist * cos(el * D) * sin(az * D), tg[2] + dist * sin(el * D)) }; };

  /** Draws section `sec` in `box`, labels on canvas `overlay`; returns numbers for the readout. */
  return (box: HTMLElement, overlay: string, sec: Section, k: Record<string, any> = {}) => {
    const w = box.clientWidth, h = box.clientHeight;
    if (shownIn !== box) { box.prepend(renderer.domElement); shownIn = box; }
    if (sec !== current) {
      const g = goal(sec);
      if (current === null) { camera.position.copy(g.p); controls.target.copy(g.t); fly = 1; }
      else { from = { p: camera.position.clone(), t: controls.target.clone() }; fly = 0; }
      current = sec;
    }
    if (fly < 1) {
      fly = min(1, fly + 1 / 50); const e = fly * fly * (3 - 2 * fly), g = goal(sec);
      camera.position.lerpVectors(from.p, g.p, e); controls.target.lerpVectors(from.t, g.t, e);
    }
    if (renderer.domElement.width !== Math.round(w * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    const keys: [string, string, string][] = [], out: Record<string, number | string> = {};
    let title = '', halves: { title: string; set: () => void }[] | null = null, tags: [string, V2, string, number?][] = [];
    bot.g.visible = ring.visible = body.visible = false; setPoints([]); setSegs([]);
    const field = (key: string, draw: (g: CanvasRenderingContext2D) => void) => { floor2d.visible = true; paint(key, draw); };
    floor2d.visible = false; ghost(sec !== 'scan');
    const ringAt = ([x, y]: Pose) => { ring.visible = true; ring.position.set(x, y, 0.02); };

    if (sec === 'scan') {
      // phase 0..1: the beam turns; 1..2: the end points alone; 2..3: the rays too
      const beams = SCAN_A(), p = k.phase ?? 3, shown = p < 1 ? beams.filter(b => b.rho <= p * 2 * PI) : beams;
      placeBot(A, POSE);
      setPoints(scanDots(A, shown));
      const o: V2 = [A[0] + 0.12, A[1]];
      if (p < 1) setSegs([[o, end(A, shown[shown.length - 1] ?? beams[0]), FREE]]);
      else if (p >= 2) setSegs(beams.filter((_, i) => i % 3 === 0).map(b => [o, end(A, b), FREE] as [V2, V2, string]));
      title = p < 1 ? 'One level beam turning: a scan' : p < 2 ? 'End points: where each beam stopped' : 'Rays: nothing between the LiDAR and its end point';
      keys.push(['●', 'end points', SOURCE]);
      if (p < 1) keys.push(['—', 'the beam', FREE]);
      if (p >= 2) keys.push(['—', 'rays, one in three drawn', FREE]);
      out.points = beams.length;
    } else if (sec === 'stack') {
      const n = min(POSES.length, floor(k.count ?? POSES.length)), half = (poses: Pose[], c: string) => () => {
        const dots: Dot[] = [];
        for (let i = 0; i < n; i += 2) for (const b of stackEnds()[i]) dots.push([end(poses[i], b), MAP]);
        setPoints(dots); placeBot(poses[max(0, n - 1)], c);
      };
      halves = [{ title: 'True poses', set: half(POSES, POSE) }, { title: 'Odometry poses', set: half(ODOM, SOURCE) }];
      title = 'Every scan drawn at its pose';
      keys.push(['●', 'map: end points of every second scan', MAP]);
      out.scans = n;
    } else if (sec === 'icp' || sec === 'line') {
      const runs = icpRuns(), it = k.it ?? 0;
      const show = (run: Iteration[]) => {
        const i = min(run.length - 1, floor(it)), now = run[i];
        setPoints([...TARGET.map((q): Dot => [q, MAP]), ...scanDots(now.pose, SOURCE_BEAMS)]);
        setSegs(now.pairs.map(([p, q]) => [p, q, PULL] as [V2, V2, string]));
        placeBot(now.pose, SOURCE); ringAt(B);
        return { i, run, now };
      };
      if (sec === 'icp') {
        const { i, run, now } = show(k.start === 'far' ? runs.far : runs.close);
        title = 'Point-to-point ICP: pair, step, pair again';
        Object.assign(out, { i, last: run.length - 1, cost: now.cost });
      } else {
        const state = (run: Iteration[]) => `stops after ${run.length - 1}`;
        halves = [{ title: `Point-to-point: ${state(runs.close)}`, set: () => { show(runs.close); } }, { title: `Point-to-line: ${state(runs.line)}`, set: () => { show(runs.line); } }];
        title = 'The same start, first iteration';
        Object.assign(out, { pointLast: runs.close.length - 1, lineLast: runs.line.length - 1 });
      }
      keys.push(['●', 'map: the first scan', MAP], ['●', 'the second scan, being matched', SOURCE], ['—', sec === 'line' ? 'residual: to the partner, or to its line' : 'each point to its nearest map point', PULL], ...(sec === 'icp' ? [['○', 'true pose of the second scan', POSE] as [string, string, string]] : []));
    } else if (sec === 'field') {
      const cut = k.cut ?? 1, { field: f, run } = fieldRun(cut), i = min(run.length - 1, floor(k.it ?? 0)), now = run[i];
      field(`field${cut}`, g => place(g, fieldImage(f), f, [0, 0, 0]));
      const arrows: [V2, V2, string][] = [];
      setPoints(now.pairs.map(([p]): Dot => [p, f.look(p).value >= 0.999 * cut ? UNUSED : SOURCE]));
      for (const [p, q] of now.pairs.filter((_, i) => i % 3 === 0)) {
        const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
        if (len < 0.03) continue;
        const ux = dx / len, uy = dy / len, hd = min(0.12, len / 2);
        arrows.push([p, q, PULL], [q, [q[0] - hd * (ux - 0.5 * uy), q[1] - hd * (uy + 0.5 * ux)], PULL], [q, [q[0] - hd * (ux + 0.5 * uy), q[1] - hd * (uy - 0.5 * ux)], PULL]);
      }
      setSegs(arrows); placeBot(now.pose, SOURCE); ringAt(B);
      title = 'Likelihood field: look up the distance and its slope';
      keys.push(['■', 'likelihood field: brighter closer to the map', FIELD], ['●', 'the second scan; grey: past the cut-off', SOURCE], ['→', 'downhill, as long as the distance; one in three drawn', PULL], ['○', 'true pose', POSE]);
      Object.assign(out, { i, last: run.length - 1, cost: now.cost });
    } else if (sec === 'grid') {
      const s = k.time ?? 0, upto = floor(s * GRID_HZ), gr = gridAt(upto, k.hi ?? ODDS.hi), [px, py] = person(s);
      field(`grid${k.hi}:${upto}`, g => { hatch(g, gr.x0, gr.y0, gr.x0 + gr.w * gr.res, gr.y0 + gr.h * gr.res); place(g, gridImage(gr, gridImg), gr, [0, 0, 0]); });
      placeBot(A, POSE); body.visible = true; body.position.set(px, py, 0);
      const c = gr.cell(WATCH), kk = c[1] * gr.w + c[0];
      const [x0, y0] = [gr.x0 + c[0] * gr.res, gr.y0 + c[1] * gr.res], [x1, y1] = [x0 + gr.res, y0 + gr.res], z = 0.03;
      setSegs([[[x0, y0], [x1, y0], UNUSED, z], [[x1, y0], [x1, y1], UNUSED, z], [[x1, y1], [x0, y1], UNUSED, z], [[x0, y1], [x0, y0], UNUSED, z]]);
      title = 'Occupancy grid: hits add, misses take away';
      keys.push(['■', 'occupied', OCCUPIED], ['■', 'free', FREE], ['▨', 'unknown: never crossed by a ray', UNUSED], ['□', 'the cell the bar follows', UNUSED]);
      tags.push(['followed cell', [WATCH[0], WATCH[1] - 0.45], UNUSED]);
      Object.assign(out, { l: gr.l[kk], p: gr.p(kk), hi: k.hi ?? ODDS.hi });
    } else {
      const { subs, loop } = drive(), imgs = snaps();
      if (sec === 'loop') {
        const multi = k.mode !== 'single', runs = multi ? loop.runs : [matchField(loop.beams, loop.levels[3], loop.start)];
        const total = runs.reduce((s, r) => s + r.length, 0), at = min(total - 1, floor((k.p ?? 1) * total));
        let level = 0, left = at; while (left >= runs[level].length) left -= runs[level++].length;
        const lev = multi ? level : 3, now = runs[level][left], origin = subs[0].truth, imgs2 = loopImages(), f = loop.levels[lev];
        field(`loop${lev}`, g => place(g, imgs2[lev], f, origin, 0.85));
        const pose = compose(origin, now.pose);
        setPoints([...occDots(0, imgs[0].length - 1, origin), ...scanDots(pose, loop.beams)]); placeBot(pose, SOURCE); ringAt(subs[subs.length - 1].truth);
        setSegs(frame(origin));
        title = multi ? `Coarse to fine: level ${level + 1} of 4` : 'One fine field only';
        keys.push(['●', 'submap 0: occupied cells', MAP], ['└', 'submap 0’s frame', SUBMAP], ['■', 'likelihood field at this level', FIELD], ['●', 'the newest scan', SOURCE], ['○', 'its true pose', POSE]);
        Object.assign(out, { level: lev, perMetre: LEVELS[lev], done: +(at === total - 1), ratio: inliers(loop.beams, loop.levels[3], now.pose) });
      } else {
        // count: scans driven; in 'run', a part past the last scan moves the submaps to the pose graph's poses, on the right half only
        const n = POSES.length - 1, c = min(n, floor(k.count ?? n)), last = floor(c / PER_SUBMAP), sub = subs[last], j = min(c - sub.first, sub.scans.length - 1);
        const draw = (fix: number, named: boolean, half = 0) => () => {
          const origins = subs.map((s, i) => [0, 1, 2].map(a => s.origin[a] + fix * (loop.poses[i][a] - s.origin[a])) as Pose);
          const dots: Dot[] = [], segsNow: [V2, V2, string, number?][] = [];
          subs.forEach((s, i) => {
            if (i > last) return;
            dots.push(...occDots(i, min(c - s.first, imgs[i].length - 1), origins[i], i === last && sec === 'submap' ? OCCUPIED : MAP)); segsNow.push(...frame(origins[i]));
            if (named) tags.push([`S${i}`, [origins[i][0] + (i === subs.length - 1 ? (half ? 1.1 : 0.5) : -0.25), origins[i][1] + (i === subs.length - 1 ? (half ? 0.9 : 0.45) : -0.3)], SUBMAP, half]);
          });
          const here = compose(origins[last], sub.scans[j].rel);
          dots.push(...scanDots(here, sub.scans[j].beams));
          setPoints(dots); setSegs(segsNow); placeBot(here, SOURCE);
        };
        if (sec === 'submap') {
          field(`sub${c}`, g => subs.forEach((s, i) => { if (i <= last) place(g, imgs[i][min(c - s.first, imgs[i].length - 1)].img, s.grid, s.origin); }));
          draw(0, true)();
          title = 'Submaps: each scan goes into the newest one';
        } else {
          halves = [{ title: 'Without loop closure', set: draw(0, false) }, { title: 'With loop closure', set: draw(1, true, 1) }];
          title = 'Back at the start, without and with loop closure';
        }
        keys.push(['●', 'occupied cells of each submap', MAP], ['└', 'a submap’s frame', SUBMAP], ['●', 'the newest scan', SOURCE]);
        if (sec === 'submap') keys.splice(0, 1, ['●', 'occupied cells; brightest: the newest submap', MAP], ['■', 'free cells (faint)', FREE_FAINT]);
        Object.assign(out, { submaps: last + 1, scans: c + 1 });
      }
    }

    const top = 36, bottom = keys.length * 20 + 22, vh = h - top - bottom;
    for (const l of [segs]) l.material.resolution.set(halves ? w / 2 : w, vh);
    controls.update();
    const shoot = (x: number, width: number) => { renderer.setViewport(x, bottom, width, vh); renderer.setScissor(x, bottom, width, vh); camera.aspect = width / vh; camera.updateProjectionMatrix(); renderer.render(scene, camera); };
    renderer.setScissor(0, 0, w, h); renderer.clear();
    if (halves) halves.forEach((half, i) => { half.set(); shoot((i * w) / 2, w / 2); });
    else shoot(0, w);
    const { g } = canvas(overlay);
    label(g, title, [w / 2, 18], POSE, 'center', w - 24);
    if (halves) halves.forEach((half, i) => label(g, half.title, [(i + 0.5) * w / 2, top + 14], POSE, 'center', w / 2 - 16));
    if (halves) { g.strokeStyle = '#333'; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2, top); g.lineTo(w / 2, top + vh); g.stroke(); }
    for (const [text, [x, y], c, half] of tags) {
      const q = new THREE.Vector3(x, y, 0.1).project(camera), width = halves ? w / 2 : w;
      label(g, text, [(half ?? 0) * width + (q.x + 1) * width / 2, top + (1 - q.y) * vh / 2], c);
    }
    if (sec === 'grid') {
      // the bar: the followed cell's log odds, between the clamp's limits
      const l = out.l as number, hi = out.hi as number, x = w - 34, y0 = top + 30, y1 = top + vh - 20, Y = (v: number) => y1 - ((v - ODDS.lo) / (8 - ODDS.lo)) * (y1 - y0);
      g.fillStyle = '#222'; g.fillRect(x - 9, y0, 18, y1 - y0);
      g.fillStyle = l > 0 ? MAP : FREE; g.fillRect(x - 9, min(Y(0), Y(l)), 18, Math.abs(Y(l) - Y(0)));
      g.strokeStyle = POSE; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 14, Y(0)); g.lineTo(x + 14, Y(0)); g.stroke();
      g.setLineDash([4, 3]); g.strokeStyle = UNUSED;
      for (const v of [hi, ODDS.lo]) { g.beginPath(); g.moveTo(x - 14, Y(v)); g.lineTo(x + 14, Y(v)); g.stroke(); }
      g.setLineDash([]);
      label(g, 'l = 0', [x - 18, Y(0)], POSE, 'right'); label(g, 'upper clamp', [x - 18, Y(hi)], UNUSED, 'right'); label(g, 'lower clamp', [x - 18, Y(ODDS.lo)], UNUSED, 'right'); label(g, 'log odds', [x, y0 - 12], UNUSED);
    }
    keys.forEach(([mark, text, c], i) => label(g, `${mark} ${t(text)}`, [14, h - 14 - (keys.length - 1 - i) * 20], c, 'left'));
    label(g, '↻ drag to turn', [w - 14, h - 14], UNUSED, 'right');
    return out;
  };
}
