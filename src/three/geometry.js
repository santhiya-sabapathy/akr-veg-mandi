import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
 * Lady's finger and green beans, modelled in code: no openly licensed scan of
 * either was found. Every other vegetable is a real scan (public/models).
 */

const { PI, sin, cos, abs, pow, exp, floor, min, max, sqrt } = Math;
const TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Seeded so that every visit draws the same vegetables.
const rng = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const hash = (x, y, z) => {
  const n = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - floor(n);
};
function noise(x, y, z) {
  const xi = floor(x), yi = floor(y), zi = floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (a, b, d) => hash(xi + a, yi + b, zi + d);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
    mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v),
    w
  );
}

const col = (h) => new THREE.Color(h);
const ramp = (a, b, t) => a.clone().lerp(b, clamp(t));

/** Parametric surface with vertex colours. closed: u wraps, so hide the seam. */
function surface(nu, nv, point, color, closed = true) {
  nu = Math.round(nu);
  nv = Math.round(nv);
  const pos = [], clr = [], idx = [], p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = closed && i === nu ? 0 : i / nu, v = j / nv;
      point(u, v, p);
      pos.push(p.x, p.y, p.z);
      const c = color(u, v, p);
      clr.push(c.r, c.g, c.b);
    }
  const w = nu + 1;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * w + i, b = a + w;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(clr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (closed) {
    const n = g.attributes.normal, A = new THREE.Vector3(), B = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) {
      A.fromBufferAttribute(n, j * w);
      B.fromBufferAttribute(n, j * w + nu);
      A.add(B).normalize();
      n.setXYZ(j * w, A.x, A.y, A.z);
      n.setXYZ(j * w + nu, A.x, A.y, A.z);
    }
  }
  return g;
}

/** Tapered tube along a curve. radius(t, angle) */
function tube(points, radius, color, seg = 24, sides = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const fr = curve.computeFrenetFrames(seg, false);
  const P = curve.getPoints(seg);
  // one extra ring at each end, pinched to a point, closes the tube
  return surface(
    sides,
    seg + 2,
    (u, v, o) => {
      const ring = Math.round(v * (seg + 2)), i = min(seg, max(0, ring - 1)), a = -u * TAU;
      const r = ring === 0 || ring === seg + 2 ? 0 : radius(i / seg, a);
      o.copy(P[i]).addScaledVector(fr.normals[i], cos(a) * r).addScaledVector(fr.binormals[i], sin(a) * r);
    },
    color
  );
}

const body = (g, m) => ({ g, m });

function okra(q) {
  const A = col("#6fa43a"), B = col("#417a22"), list = [];
  const pod = (x, z, rot, len) => {
    const g = mergeGeometries([
      tube([[0, 0.9 * len, 0], [0.03, 0.2, 0], [0.02, -0.5, 0], [0.16, -1.25 * len, 0]], (t, a) => (0.3 * pow(1 - t, 0.62) * (0.9 + 0.1 * abs(cos(2.5 * a)) * 1.4) + 0.012) * smooth(-0.04, 0.05, t), (u, v) => ramp(A, B, (0.5 + 0.5 * cos(u * TAU * 5)) * 0.55 + v * 0.25), floor(34 * q), 30),
      tube([[0, 0.8 * len, 0], [0, 0.98 * len, 0], [-0.03, 1.3 * len, 0]], (t) => mix(0.31, 0.1, smooth(0.15, 0.6, t)), () => col("#86ab4c"), 10, 14),
    ]);
    g.rotateZ(rot);
    g.translate(x, 0, z);
    list.push(g);
  };
  pod(-0.42, 0, 0.16, 1); pod(0.08, 0.3, -0.06, 0.92); pod(0.46, -0.12, -0.24, 1.04);
  return [body(mergeGeometries(list), { roughness: 0.58, clearcoat: 0.15, side: THREE.DoubleSide })];
}

function beans(q) {
  const A = col("#6fae38"), B = col("#3f7d22"), list = [], R = rng(9);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.17, z = (R() - 0.5) * 0.5, b = (R() - 0.5) * 0.7, l = 1.25 + R() * 0.25, ph = R() * 9;
    list.push(tube([[x + b * 0.4, l, z], [x - b * 0.25, 0.5, z], [x - b * 0.4, -0.4, z + 0.05], [x + b * 0.5, -l, z]], (t) => 0.1 * pow(sin(PI * clamp(t * 0.94 + 0.03)), 0.35) * (1 + 0.09 * sin(t * 44 + ph)), (u, v) => ramp(A, B, noise(v * 6 + ph, u * 3, i) * 0.8), floor(44 * q), 12));
    list.push(tube([[x + b * 0.4, l - 0.02, z], [x + b * 0.52, l + 0.16, z]], () => 0.028, () => col("#8fb05a"), 3, 6));
  }
  return [body(mergeGeometries(list), { roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 })];
}

const BUILD = { okra, beans };
const cache = new Map();

/** Parts for a vegetable, built once per kind and shared by every copy. */
export function vegetableParts(kind, quality = 1, variant) {
  const key = `${kind}|${quality}|${variant ?? ""}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      BUILD[kind](quality, variant).map(({ g, m }) => ({
        geometry: g,
        // A trace of clearcoat everywhere lets all vegetables share the same compiled shader.
        material: new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 0.02, clearcoatRoughness: 0.6, ...m }),
      }))
    );
  }
  return cache.get(key);
}
