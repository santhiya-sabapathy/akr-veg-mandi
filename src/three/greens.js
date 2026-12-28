import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildCarrot } from "./carrot";

/* Bunches of spinach and red amaranth, built leaf by leaf: thin leaves do not survive 3D scanning. */

const TAU = Math.PI * 2;
const KINDS = {
  spinach: {
    leaves: 46, size: [0.8, 1.2], wide: 0.4, fan: 0.95, seed: 11,
    outline: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.86)), 0.62), // rounded, spoon-shaped
    leaf: ["#5aa63a", "#3a852b"], vein: "#a4d274", stem: ["#a8d474", "#86bd55"], tones: ["#ffffff", "#dcf0c4", "#c3dfae", "#eaffd0"],
  },
  amaranth: {
    leaves: 50, size: [0.75, 1.15], wide: 0.36, fan: 1.0, seed: 29,
    outline: (t) => Math.pow(t, 0.55) * Math.pow(1 - t, 0.72) * 1.95, // pointed at the tip
    leaf: ["#b03a70", "#7d2550"], vein: "#e27aa2", stem: ["#dc2f6c", "#b81f55"], tones: ["#ffffff", "#e7c6d6", "#cfa6b4", "#ffd9e6"],
  },
};

const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** Leaf surface: midrib along the middle, side veins branching towards the tip. */
function leafTexture(k) {
  const W = 256, H = 384, c = document.createElement("canvas"), R = rng(k.seed);
  c.width = W;
  c.height = H;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, H, 0, 0);
  g.addColorStop(0, k.leaf[0]);
  g.addColorStop(1, k.leaf[1]);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = R() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.05)";
    x.beginPath();
    x.arc(R() * W, R() * H, 3 + R() * 11, 0, TAU);
    x.fill();
  }
  x.lineCap = "round";
  const line = (pts, w, a) => {
    x.globalAlpha = a;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(pts[0], pts[1]);
    x.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    x.stroke();
  };
  x.strokeStyle = k.vein;
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1]) {
      const y = H * (0.95 - i * 0.098) - (s > 0 ? 12 : 0), ex = W / 2 + s * W * 0.47, ey = y - 78 - i * 3;
      line([W / 2, y, W / 2 + s * W * 0.27, y - 22, ex, ey], 2, 0.4);
      for (let j = 1; j < 5; j++) {
        const f = j / 5, bx = W / 2 + s * W * 0.47 * f, by = y - 22 * f - 56 * f * f;
        line([bx, by, bx + s * 5, by - 18, bx + s * (R() * 16 - 4), by - 34], 0.9, 0.16);
      }
    }
  line([W / 2, H, W / 2, H / 2, W / 2, 4], 5, 0.8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function build(name) {
  const k = KINDS[name], R = rng(k.seed), blades = [], stems = [];
  const NU = 8, NV = 20, UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < k.leaves; i++) {
    const f = Math.sqrt((i + 0.5) / k.leaves), a = i * 2.39996 + R() * 0.4; // sunflower spread: even, never regular
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3().crossVectors(UP, dir);
    const root = dir.clone().multiplyScalar(f * 0.2).setY(-1.6 + R() * 0.12);
    const neck = dir.clone().multiplyScalar(f * k.fan * 0.62 + 0.05).setY(0.75 - f * f * 0.75 + (R() - 0.5) * 0.7);
    const mid = dir.clone().multiplyScalar(f * 0.24).setY(-0.55);
    const stalk = new THREE.QuadraticBezierCurve3(root, mid, neck);
    const col = new THREE.Color(k.stem[0]).lerp(new THREE.Color(k.stem[1]), R());
    const s = new THREE.TubeGeometry(stalk, 8, 0.045 + R() * 0.014, 6);
    s.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: s.attributes.position.count }, () => [col.r, col.g, col.b]).flat(), 3));
    stems.push(s);

    // the blade carries on from the stalk, then arches over under its own weight
    const len = k.size[0] + R() * (k.size[1] - k.size[0]), half = len * k.wide * (0.9 + R() * 0.25);
    const start = 0.05 + f * 0.7 + (R() - 0.4) * 0.5, droop = 0.45 + R() * 1.0, roll = (R() - 0.5) * 1.5, ph = R() * 9;
    const tone = new THREE.Color(k.tones[Math.floor(R() * k.tones.length)]);
    const pos = [], uv = [], clr = [], idx = [], p = neck.clone(), t = new THREE.Vector3(), n = new THREE.Vector3(), w = new THREE.Vector3(), v = new THREE.Vector3();
    for (let j = 0; j <= NV; j++) {
      const q = j / NV, ang = start + droop * q;
      t.copy(UP).multiplyScalar(Math.cos(ang)).addScaledVector(dir, Math.sin(ang));
      if (j) p.addScaledVector(t, len / NV);
      n.crossVectors(t, side).normalize();
      w.copy(side).multiplyScalar(Math.cos(roll)).addScaledVector(n, Math.sin(roll));
      v.crossVectors(t, w).normalize();
      const width = half * Math.max(j === NV ? 0 : 0.05, k.outline(q));
      for (let u = 0; u <= NU; u++) {
        const e = (u / NU) * 2 - 1;
        // folded along the midrib, puckered between veins, wavy at the edge
        const h = 0.26 * width * e * e + 0.012 * Math.sin(q * 17 + Math.abs(e) * 3 + ph) * Math.abs(e) + 0.035 * e * e * Math.sin(q * 5 + ph + (e > 0 ? 2 : 0));
        pos.push(p.x + w.x * e * width + v.x * h, p.y + w.y * e * width + v.y * h, p.z + w.z * e * width + v.z * h);
        uv.push(0.5 + (e * k.outline(q)) / 2.05, q);
        const shade = (0.45 + 0.55 * Math.min(1, q * 1.5)) * (0.72 + 0.28 * f);
        clr.push(tone.r * shade, tone.g * shade, tone.b * shade);
        if (j < NV && u < NU) {
          const m = j * (NU + 1) + u, o = m + NU + 1;
          idx.push(m, m + 1, o, o, m + 1, o + 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(clr, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    blades.push(g);
  }
  return [
    { geometry: mergeGeometries(blades), material: new THREE.MeshStandardMaterial({ map: leafTexture(k), vertexColors: true, roughness: 0.46, side: THREE.DoubleSide }) },
    { geometry: mergeGeometries(stems), material: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }) },
  ];
}

const cache = new Map();
export const isLeafy = (kind) => kind in KINDS || kind === "carrot";
export function leafyParts(kind) {
  if (!cache.has(kind)) cache.set(kind, kind === "carrot" ? buildCarrot() : build(kind));
  return cache.get(kind);
}
