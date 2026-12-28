import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FLOOR, H, RX, RZ, flare } from "./basketShape";

const TAU = Math.PI * 2, STAKES = 46;
const TONES = ["#c58a48", "#b87a3a", "#d39c5a", "#a96c31", "#c99250", "#dcab6c"].map((c) => new THREE.Color(c));
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A willow rod swept along a path. at(t, centre, outward) places it; lit(t) darkens where it dips behind a stake. */
function rod({ at, n, r, sides = 5, tone, lit = () => 1, grain = 8 }) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const c = new THREE.Vector3(), out = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), tan = new THREE.Vector3(), side = new THREE.Vector3(), v = new THREE.Vector3(), x = new THREE.Vector3();
  const shift = rand() * 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    at(t - 0.0005, a, x);
    at(t + 0.0005, b, x);
    at(t, c, out);
    tan.subVectors(b, a).normalize();
    side.crossVectors(tan, out).normalize();
    v.crossVectors(side, tan).normalize();
    const deep = THREE.MathUtils.clamp(c.y / H, 0, 1), k = lit(t);
    for (let j = 0; j <= sides; j++) {
      const q = (j / sides) * TAU, co = Math.cos(q), si = Math.sin(q);
      x.copy(v).multiplyScalar(co).addScaledVector(side, si);
      pos.push(c.x + x.x * r, c.y + x.y * r, c.z + x.z * r);
      nor.push(x.x, x.y, x.z);
      uv.push(t * grain + shift, j / sides);
      const s = k * (co < -0.2 ? 0.3 + 0.55 * deep : 1); // the inside of the bowl sits in its own shade
      col.push(tone.r * s, tone.g * s, tone.b * s);
      if (i < n && j < sides) {
        const p = i * (sides + 1) + j, o = p + sides + 1;
        idx.push(p, p + 1, o, o, p + 1, o + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

const round = (a, y, off, c, out) => {
  const f = flare(y), x = Math.cos(a), z = Math.sin(a);
  out.set(x / RX, 0, z / RZ).normalize();
  c.set(x * RX * f + out.x * off, y, z * RZ * f + out.z * off);
};
const tone = () => TONES[Math.floor(rand() * TONES.length)].clone().multiplyScalar(0.88 + rand() * 0.2);

/** Several rods twisted together around the basket: the foot, the middle band and the rim. */
function rope(y, r, strands, twists, spread, n) {
  return Array.from({ length: strands }, (_, k) =>
    rod({
      n, r, sides: 6, tone: tone(), grain: 30,
      at: (t, c, out) => {
        const a = t * TAU, p = a * twists + (k / strands) * TAU;
        round(a, y, Math.cos(p) * spread, c, out);
        c.y += Math.sin(p) * spread;
      },
      lit: (t) => 0.78 + 0.22 * Math.cos(t * TAU * twists + (k / strands) * TAU),
    })
  );
}

function build(lite) {
  seed = 7;
  const g = [], step = lite ? 4 : 6, gap = 0.074, band = [0.98, 1.2];
  for (let y = 0.16, j = 0; y < H - 0.12; y += gap, j++) {
    if (y > band[0] - 0.03 && y < band[1] + 0.03) continue;
    // rods travel in pairs, in front of one stake and behind the next
    const flip = Math.floor(j / 2) % 2 ? Math.PI : 0, wob = rand() * TAU;
    const wave = (t) => Math.cos((t * TAU * STAKES) / 2 + flip);
    g.push(rod({
      n: (STAKES / 2) * step * (lite ? 1.5 : 1.34) | 0, r: 0.041 + rand() * 0.005, tone: tone(), grain: 26,
      at: (t, c, out) => round(t * TAU, y + 0.008 * Math.sin(t * TAU * 5 + wob), 0.062 * wave(t), c, out),
      lit: (t) => 0.66 + 0.34 * wave(t),
    }));
  }
  const n = lite ? 260 : 420;
  g.push(...rope(1.04, 0.05, 2, 30, 0.045, n), ...rope(1.15, 0.05, 2, -30, 0.045, n), ...rope(0.08, 0.07, 3, 22, 0.065, n), ...rope(H + 0.02, 0.088, 4, 17, 0.1, n));
  for (let i = 0; i < STAKES; i++) {
    const a = ((i + 0.0) / STAKES) * TAU;
    g.push(rod({ n: 8, r: 0.04, tone: tone(), grain: 3, at: (t, c, out) => round(a, 0.05 + t * (H - 0.05), 0, c, out), lit: () => 0.8 }));
  }
  // floor: rods laid in rings
  for (let k = 1; k <= 14; k++) {
    const f = (k / 14) * flare(FLOOR);
    g.push(rod({ n: 60, r: 0.075, tone: tone().multiplyScalar(0.62), grain: 12, at: (t, c, out) => (out.set(0, 1, 0), c.set(Math.cos(t * TAU) * RX * f, FLOOR - 0.06, Math.sin(t * TAU) * RZ * f)) }));
  }
  const all = mergeGeometries(g);
  g.forEach((x) => x.dispose());
  return all;
}

/** Fine lengthwise fibres, drawn once. */
function fibres() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = "#e4e4e4";
  x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 420; i++) {
    const v = rand() > 0.5 ? 255 : 120;
    x.fillStyle = `rgba(${v},${v},${v},${0.08 + rand() * 0.22})`;
    x.fillRect(rand() * 256 - 40, rand() * 64, 30 + rand() * 110, 0.6 + rand() * 1.6);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function WickerBasket({ lite }) {
  const [geo, tex] = useMemo(() => [build(lite), fibres()], [lite]);
  useEffect(() => () => (geo.dispose(), tex.dispose()), [geo, tex]);
  return (
    <mesh geometry={geo} castShadow={!lite} receiveShadow={!lite}>
      <meshStandardMaterial vertexColors map={tex} roughness={0.62} />
    </mesh>
  );
}
