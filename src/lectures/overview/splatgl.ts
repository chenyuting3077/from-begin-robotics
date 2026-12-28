/** A trained 3DGS scene drawn on the GPU: each 3D Gaussian projected to a 2D splat by Σ′ = J W Σ Wᵀ Jᵀ, sorted back to front and α-blended. */
import * as THREE from 'three';

export interface Splats { n: number; pos: Float32Array; scale: Float32Array; rot: Float32Array; rgba: Uint8Array; rest: Uint16Array | null }

/** Reads a .gsb file written by scripts/ply-to-gsb.py. */
export async function loadSplats(url: string): Promise<Splats> {
  const buf = await (await fetch(url)).arrayBuffer(), head = new DataView(buf);
  if (new TextDecoder().decode(new Uint8Array(buf, 0, 4)) !== 'GSB2') throw new Error(`${url} is not a .gsb file`);
  const n = head.getUint32(4, true), restCount = head.getUint32(8, true);
  let at = 12;
  const pos = new Float32Array(buf.slice(at, (at += 12 * n)));
  const logScale = new Uint16Array(buf.slice(at, (at += 6 * n))), scale = new Float32Array(3 * n);
  for (let k = 0; k < 3 * n; k++) scale[k] = Math.exp(THREE.DataUtils.fromHalfFloat(logScale[k]));
  const q = new Int8Array(buf, at, 4 * n), rot = new Float32Array(4 * n);
  at += 4 * n;
  for (let i = 0; i < n; i++) {
    const r = Math.hypot(q[4 * i], q[4 * i + 1], q[4 * i + 2], q[4 * i + 3]) || 1;
    for (let k = 0; k < 4; k++) rot[4 * i + k] = q[4 * i + k] / r;
  }
  const rgba = new Uint8Array(buf, at, 4 * n);
  at += 4 * n;
  let rest: Uint16Array | null = null;
  if (restCount) {
    const range = new Float32Array(buf.slice(at, (at += 8 * restCount))), w = new Uint8Array(buf, at, restCount * n);
    const steps = Array.from({ length: restCount }, (_, k) => Array.from({ length: 256 }, (_, v) => THREE.DataUtils.toHalfFloat(range[k] + ((range[restCount + k] - range[k]) * v) / 255)));
    rest = new Uint16Array(restCount * n);
    for (let i = 0; i < n; i++) for (let k = 0; k < restCount; k++) rest[restCount * i + k] = steps[k][w[restCount * i + k]];
  }
  return { n, pos, scale, rot, rgba, rest };
}

/** Σ = R S Sᵀ Rᵀ of Gaussian `i`, as its six distinct entries xx, xy, xz, yy, yz, zz. */
export function covariance(s: Splats, i: number, shrink = 1): number[] {
  const [w, x, y, z] = s.rot.subarray(4 * i, 4 * i + 4);
  const R = [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  const M = R.map((r, k) => r * s.scale[3 * i + (k % 3)] * shrink);
  const e = (a: number, b: number) => M[3 * a] * M[3 * b] + M[3 * a + 1] * M[3 * b + 1] + M[3 * a + 2] * M[3 * b + 2];
  return [e(0, 0), e(0, 1), e(0, 2), e(1, 1), e(1, 2), e(2, 2)];
}

const VERTEX = /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform sampler2D tCenter, tCovA, tCovB, tColor, tSH;
uniform vec2 viewport, focal;
uniform vec3 eye;
uniform float shrink, extent;
uniform int bands;
in vec2 corner;
in float order;
out vec4 vColor;
out vec2 vAt;
const float C1 = 0.4886025119029199;
const float C2[5] = float[](1.0925484305920792, -1.0925484305920792, 0.31539156525252005, -1.0925484305920792, 0.5462742152960396);
const float C3[7] = float[](-0.5900435899266435, 2.890611442640554, -0.4570457994644658, 0.3731763325901154, -0.4570457994644658, 1.445305721320277, -0.5900435899266435);
/** The bands above 0 of Gaussian i's spherical harmonics, seen along d, in the order and with the constants of the paper's code. */
vec3 shade(int i, vec3 d) {
  int w = textureSize(tSH, 0).x / 12;
  ivec2 at = ivec2(12 * (i % w), i / w);
  float f[48];
  for (int k = 0; k < 12; k++) { vec4 t = texelFetch(tSH, at + ivec2(k, 0), 0); f[4 * k] = t.x; f[4 * k + 1] = t.y; f[4 * k + 2] = t.z; f[4 * k + 3] = t.w; }
  float x = d.x, y = d.y, z = d.z, xx = x * x, yy = y * y, zz = z * z;
  float b[15] = float[](-C1 * y, C1 * z, -C1 * x,
    C2[0] * x * y, C2[1] * y * z, C2[2] * (2.0 * zz - xx - yy), C2[3] * x * z, C2[4] * (xx - yy),
    C3[0] * y * (3.0 * xx - yy), C3[1] * x * y * z, C3[2] * y * (4.0 * zz - xx - yy), C3[3] * z * (2.0 * zz - 3.0 * xx - 3.0 * yy), C3[4] * x * (4.0 * zz - xx - yy), C3[5] * z * (xx - yy), C3[6] * x * (xx - 3.0 * yy));
  int used = bands == 2 ? 3 : bands == 3 ? 8 : 15;
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 15; k++) if (k < used) sum += b[k] * vec3(f[3 * k], f[3 * k + 1], f[3 * k + 2]);
  return sum;
}

void main() {
  int i = int(order), w = textureSize(tCenter, 0).x;
  ivec2 c = ivec2(i % w, i / w);
  vec3 a = texelFetch(tCenter, c, 0).xyz;
  vec4 b = texelFetch(tCovA, c, 0), d = texelFetch(tCovB, c, 0);
  vec4 cam = modelViewMatrix * vec4(a, 1.0);
  vec4 clip = projectionMatrix * cam;
  float z = -cam.z;
  if (z < 0.05 || any(greaterThan(abs(clip.xy), vec2(1.3 * clip.w)))) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  // as in the paper's code, J is taken no further than 1.3 times the edge of the view, so a Gaussian beside the Camera does not cover the screen
  vec2 lim = 1.3 * viewport / (2.0 * focal), t = clamp(cam.xy / z, -lim, lim) * z;
  mat3 J = mat3(focal.x / z, 0.0, 0.0, 0.0, focal.y / z, 0.0, focal.x * t.x / (z * z), focal.y * t.y / (z * z), 0.0);
  mat3 T = J * mat3(modelViewMatrix);
  mat3 V = T * (shrink * shrink * mat3(b.x, b.y, b.z, b.y, b.w, d.x, b.z, d.x, d.y)) * transpose(T);
  // the paper's code widens every splat by 0.3 pixels², so none is thinner than a pixel
  float p = V[0][0] + 0.3, q = V[0][1], r = V[1][1] + 0.3;
  float mid = 0.5 * (p + r), rad = length(vec2(0.5 * (p - r), q)), l1 = mid + rad, l2 = max(mid - rad, 0.1);
  vec2 v1 = abs(q) > 1e-9 ? normalize(vec2(q, l1 - p)) : (p >= r ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
  vec2 off = extent * (corner.x * sqrt(l1) * v1 + corner.y * sqrt(l2) * vec2(-v1.y, v1.x));
  vColor = texelFetch(tColor, c, 0);
  if (bands > 1) vColor.rgb = max(vColor.rgb + shade(i, normalize(a - eye)), 0.0);
  vAt = corner;
  gl_Position = clip + vec4(2.0 * off / viewport * clip.w, 0.0, 0.0);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform bool solid;
in vec4 vColor;
in vec2 vAt;
out vec4 color;
void main() {
  if (solid) {
    float r = dot(vAt, vAt);
    if (r > 1.0 || vColor.a < 0.05) discard;
    color = vec4(vColor.rgb * (0.55 + 0.45 * sqrt(1.0 - r)), 1.0);
    return;
  }
  float alpha = min(0.99, vColor.a * exp(-0.5 * dot(vAt, vAt)));
  if (alpha < 1.0 / 255.0) discard;
  color = vec4(vColor.rgb * alpha, alpha);
}`;

const texture = (data: Float32Array<ArrayBuffer> | Uint8Array<ArrayBuffer>, width: number, height: number) => {
  const t = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, data instanceof Float32Array ? THREE.FloatType : THREE.UnsignedByteType);
  t.needsUpdate = true;
  return t;
};

const half = (data: Uint16Array<ArrayBuffer>, width: number, height: number) => {
  const t = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  t.needsUpdate = true;
  return t;
};

/** The weights of bands 1 to 3, 15 per colour channel in the .ply's order, moved to 12 texels of 4 per Gaussian, red, green and blue of each weight together. */
function shTexture(s: Splats) {
  const per = 128, height = Math.max(1, Math.ceil(s.n / per)), data = new Uint16Array(4 * 12 * per * height);
  if (s.rest) for (let i = 0; i < s.n; i++) for (let k = 0; k < 15; k++) for (let c = 0; c < 3; c++) data[48 * i + 3 * k + c] = s.rest[45 * i + 15 * c + k];
  return half(data, 12 * per, height);
}

/** What `splatMesh` draws: `bands` of the spherical harmonics (1 is the plain colour), every Gaussian scaled by `shrink`, and `solid` ellipsoids at one standard deviation instead of soft splats. */
export interface Look { bands: number; shrink: number; solid: boolean }

/** A mesh that draws `s`, and `sort(camera, renderer)`, which must run before each frame. */
export function splatMesh(s: Splats) {
  const width = 2048, height = Math.ceil(s.n / width), size = 4 * width * height;
  const center = new Float32Array(size), covA = new Float32Array(size), covB = new Float32Array(size), color = new Uint8Array(size);
  for (let i = 0; i < s.n; i++) {
    const [xx, xy, xz, yy, yz, zz] = covariance(s, i);
    center.set(s.pos.subarray(3 * i, 3 * i + 3), 4 * i);
    covA.set([xx, xy, xz, yy], 4 * i);
    covB.set([yz, zz], 4 * i);
    color.set(s.rgba.subarray(4 * i, 4 * i + 4), 4 * i);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('corner', new THREE.Float32BufferAttribute([-3, -3, 3, -3, 3, 3, -3, 3], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const order = new Float32Array(s.n), attr = new THREE.InstancedBufferAttribute(order, 1);
  attr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('order', attr);
  geometry.instanceCount = s.n;
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { tCenter: { value: texture(center, width, height) }, tCovA: { value: texture(covA, width, height) }, tCovB: { value: texture(covB, width, height) }, tColor: { value: texture(color, width, height) }, tSH: { value: shTexture(s) }, viewport: { value: new THREE.Vector2() }, focal: { value: new THREE.Vector2() }, eye: { value: new THREE.Vector3() }, shrink: { value: 1 }, extent: { value: 1 }, bands: { value: s.rest ? 4 : 1 }, solid: { value: false } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  const depth = new Float32Array(s.n), counts = new Uint32Array(65536), keys = new Uint16Array(s.n), last = new THREE.Matrix4();
  /** Orders the Gaussians far to near, which blends to the same image as the paper's front-to-back sum. */
  const sort = (camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer, height = renderer.getDrawingBufferSize(new THREE.Vector2()).y, width = height * camera.aspect) => {
    const fy = height / 2 / Math.tan((camera.fov * Math.PI) / 360), u = material.uniforms;
    u.viewport.value.set(width, height);
    u.focal.value.set(fy, fy);
    u.eye.value.copy(mesh.worldToLocal(camera.getWorldPosition(new THREE.Vector3())));
    material.uniformsNeedUpdate = true;
    const view = new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
    if (view.equals(last)) return;
    last.copy(view);
    const m = view.elements;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < s.n; i++) {
      const d = m[2] * s.pos[3 * i] + m[6] * s.pos[3 * i + 1] + m[10] * s.pos[3 * i + 2] + m[14];
      depth[i] = d; lo = Math.min(lo, d); hi = Math.max(hi, d);
    }
    const k = 65535 / Math.max(hi - lo, 1e-9);
    counts.fill(0);
    for (let i = 0; i < s.n; i++) counts[(keys[i] = ((depth[i] - lo) * k) | 0)]++;
    for (let j = 1; j < 65536; j++) counts[j] += counts[j - 1];
    for (let i = s.n - 1; i >= 0; i--) order[--counts[keys[i]]] = i;
    attr.needsUpdate = true;
  };
  /** Sets what the next frames draw. */
  const look = ({ bands, shrink, solid }: Look) => {
    const u = material.uniforms;
    u.bands.value = s.rest ? bands : 1; u.shrink.value = shrink; u.solid.value = solid; u.extent.value = solid ? 1 / 3 : 1;
    // three.js skips uploading uniforms when one material is drawn twice in a row from the same camera
    material.uniformsNeedUpdate = true;
  };
  return { mesh, sort, look };
}
