import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* A freshly pulled carrot: smooth orange root with faint rings, a thin root tail and a feathery green top. */

export const TOP = 1.3, TIP = -1.6;
/** Root thickness at height y; also used by scripts/bake-hero-drop.mjs. */
export const girth = (y) => {
  const t = (TOP - y) / (TOP - TIP); // 0 at the crown, 1 at the tip
  if (t < 0 || t > 1) return 0;
  return 0.4 * Math.pow(Math.min(1, t / 0.07 + 0.12), 0.5) * (1 - 0.5 * t) * Math.pow(1 - Math.pow(t, 9), 0.6) + 0.012;
};

const TAU = Math.PI * 2;
let seed = 5;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function skin(bump) {
  seed = 17;
  const W = 512, H = 512, c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = W;
  c.height = H;
  const g = x.createLinearGradient(0, 0, 0, H);
  (bump ? [[0, "#aaa"], [1, "#aaa"]] : [[0, "#c98a2c"], [0.025, "#e85c08"], [0.12, "#fa5a02"], [0.7, "#fb6306"], [0.94, "#ff8a22"], [1, "#f2c377"]]).forEach(([s, v]) => g.addColorStop(s, v));
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  if (!bump)
    for (let i = 0; i < 260; i++) {
      x.fillStyle = R() > 0.5 ? "rgba(255,190,90,.06)" : "rgba(205,70,0,.06)";
      x.beginPath();
      x.ellipse(R() * W, R() * H, 6 + R() * 20, 14 + R() * 60, 0, 0, TAU);
      x.fill();
    }
  x.lineCap = "round";
  for (let i = 0; i < 95; i++) {
    const y = H * (0.03 + 0.94 * R()), a = R() * W, l = 18 + R() * 95;
    x.strokeStyle = bump ? "#333" : R() > 0.35 ? "rgba(255,186,110,.5)" : "rgba(190,72,8,.42)";
    x.lineWidth = 0.9 + R() * 1.7;
    for (const o of [0, -W]) {
      x.beginPath();
      x.moveTo(a + o, y);
      x.quadraticCurveTo(a + o + l / 2, y + 3 + R() * 3, a + o + l, y);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  if (!bump) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const paint = (g, c) => (g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)), g);

function top() {
  seed = 23;
  const stalks = [], pos = [], col = [], V = () => new THREE.Vector3();
  /** One narrow, slightly folded leaflet from p along d. */
  const lobe = (p, d, n, len, w, c) => {
    const s = V().crossVectors(d, n).normalize().multiplyScalar(w), m = p.clone().addScaledVector(d, len * 0.55), e = p.clone().addScaledVector(d, len);
    const l = m.clone().add(s).addScaledVector(n, w * 0.5), r = m.clone().sub(s).addScaledVector(n, w * 0.5);
    for (const q of [p, m, l, l, m, e, p, r, m, m, r, e]) (pos.push(q.x, q.y, q.z), col.push(c.r, c.g, c.b));
  };
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + 0.4, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), out = 0.25 + R() * 0.75, h = 1.35 + R() * 0.55;
    const curve = new THREE.QuadraticBezierCurve3(dir.clone().multiplyScalar(0.07).setY(TOP - 0.06), dir.clone().multiplyScalar(out * 0.25).setY(TOP + h * 0.6), dir.clone().multiplyScalar(out).setY(TOP + h));
    stalks.push(paint(new THREE.TubeGeometry(curve, 12, 0.042, 6), new THREE.Color("#8cc152").lerp(new THREE.Color("#a9d673"), R())));
    const side = V().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
    const N = 13;
    for (let j = 0; j <= N; j++) {
      const t = 0.4 + 0.6 * (j / N), p = curve.getPoint(t), tan = curve.getTangent(t), nor = V().crossVectors(tan, side).normalize();
      const reach = (0.44 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.72 * (j / N))) + 0.06) * (0.85 + R() * 0.3);
      for (const s of j === N ? [0] : [-1, 1]) {
        const d = tan.clone().multiplyScalar(0.75).addScaledVector(side, s * 0.95).addScaledVector(nor, (R() - 0.5) * 0.5).normalize();
        const c = new THREE.Color("#3f8f2a").lerp(new THREE.Color("#6cb53c"), R());
        const across = V().crossVectors(d, nor).normalize();
        lobe(p, d, nor, reach, 0.026, c);
        for (let k = 1; k <= 5; k++) {
          const q = p.clone().addScaledVector(d, reach * (0.16 + k * 0.15)), l = reach * (0.52 - k * 0.055);
          for (const z of [-1, 1]) lobe(q, d.clone().multiplyScalar(0.8).addScaledVector(across, z * 0.75).addScaledVector(nor, (R() - 0.5) * 0.35).normalize(), nor, l, 0.03, c);
        }
      }
    }
  }
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  leaf.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  leaf.computeVertexNormals();
  return [mergeGeometries(stalks), leaf];
}

export function buildCarrot() {
  const NY = 64, NU = 36, prof = [];
  for (let i = 0; i <= NY; i++) {
    const y = TIP + (TOP - TIP) * (i / NY);
    prof.push(new THREE.Vector2(i === NY ? 0 : girth(y) * (1 + 0.014 * Math.sin(i * 2.7) + 0.012 * Math.sin(i * 1.1)), y));
  }
  const root = new THREE.LatheGeometry(prof, NU), p = root.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), b = 0.05 * Math.sin((y - TIP) * 1.5); // never perfectly straight
    p.setX(i, p.getX(i) + b);
    p.setZ(i, p.getZ(i) - b * 0.5);
  }
  root.computeVertexNormals();
  const b0 = 0, tail = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(b0, TIP + 0.06, 0), new THREE.Vector3(0, TIP - 0.2, 0.02), new THREE.Vector3(0.1, TIP - 0.45, 0.05)), 8, 0.02, 5);
  const [stalks, leaf] = top();
  const green = { vertexColors: true, roughness: 0.55 };
  return [
    { geometry: root, material: new THREE.MeshStandardMaterial({ map: skin(), bumpMap: skin(true), bumpScale: 1.6, roughness: 0.42 }) },
    { geometry: tail, material: new THREE.MeshStandardMaterial({ color: "#f0b767", roughness: 0.7 }) },
    { geometry: stalks, material: new THREE.MeshStandardMaterial(green) },
    { geometry: leaf, material: new THREE.MeshStandardMaterial({ ...green, side: THREE.DoubleSide }) },
  ];
}
