/*
 * Works out how the vegetables fall into the hero basket and saves the result
 * to src/three/heroDrop.json, so visitors never have to download a physics engine.
 *
 * Only needed again if you change the ITEMS list, the scans or the basket shape:
 *   npm i --no-save @dimforge/rapier3d-compat @gltf-transform/core @gltf-transform/extensions meshoptimizer
 *   node scripts/bake-hero-drop.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { TIP, TOP, girth } from "../src/three/carrot.js";
import { FLOOR, H, RX, RZ, flare } from "../src/three/basketShape.js";

const root = process.env.PROJECT ? `file:///${process.env.PROJECT}/` : new URL("../", import.meta.url).href;
const path = (p) => new URL(p, root);

// look: which scan. s: scale. x, z: where it is dropped (z is towards the viewer). r: how it is turned.
const ITEMS = [
  { look: "potato", s: 0.62, x: -1.0, z: 0.8, r: [0.4, 0.3, 1.2] },
  { look: "potato", s: 0.62, x: 0.9, z: 0.7, r: [1.2, 1.3, 0.2] },
  { look: "spinach", s: 1.05, x: -1.1, z: -1.1, r: [-0.05, 0.4, 0.2] },
  { look: "amaranth", s: 1.05, x: 0.85, z: -1.25, r: [-0.05, 1.2, -0.14] },
  { look: "cabbage", s: 0.7, x: -0.1, z: 0.0, r: [0.9, 0.4, 0] },
  { look: "brinjal", s: 0.8, x: 2.0, z: 0.5, r: [0.2, -0.5, -0.4] },
  { look: "pepper-yellow", s: 0.82, x: -1.6, z: 0.1, r: [0.35, 0.4, 0.3] },
  { look: "pepper-yellow", s: 0.84, x: 1.6, z: -0.3, r: [0.15, 1.6, -0.2] },
  { look: "tomato", s: 0.74, x: -0.75, z: 1.15, r: [0.45, 0.3, 0.1] },
  { look: "pepper-green", s: 0.78, x: 0.95, z: 1.1, r: [0.3, 0.6, 0.1] },
  { look: "broccoli", s: 0.66, x: -0.2, z: -0.3, r: [0.3, 0.3, 0.05] },
  { look: "brinjal", s: 0.82, x: -1.75, z: 0.7, r: [0.3, 0.4, 0.4] },
  { look: "tomato", s: 0.58, x: 0.1, z: 0.6, r: [0.35, 2.8, 0.1] },
  { look: "carrot", s: 0.72, x: 0.9, z: 0.75, r: [0.1, 0.2, 0.9] },
  { look: "carrot", s: 0.7, x: 0.75, z: 0.1, r: [0.1, 1.4, 1.0] },
  { look: "onion", s: 0.56, x: -0.75, z: 0.4, r: [0.3, 0.5, 0.15] },
];
const FPS = 30, STEP = 1 / 120, GRAVITY = 24, GAP = 0.15, LENGTH = 4.6;
// Stalks would hold their neighbours apart, so the solid shape stops below them.
const BODY = { pepper: 0.72, "pepper-yellow": 0.72, "pepper-green": 0.85, tomato: 0.8 };

// Same centring, scaling and turning as Vegetable.jsx.
const src = readFileSync(path("src/three/Vegetable.jsx"), "utf8");
const SCANS = new Function(`return ${src.match(/const SCANS = (\{[\s\S]*?\n\});/)[1]}`)();

await RAPIER.init();
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const hulls = {};
// Leaves are soft: only the stalks and the heart of each bunch push against other vegetables.
hulls.carrot = Array.from({ length: 12 }, (_, j) => TIP + ((TOP - TIP) * j) / 11).flatMap((y) => Array.from({ length: 10 }, (_, i) => new THREE.Vector3(Math.cos((i / 10) * 6.283) * girth(y), y, Math.sin((i / 10) * 6.283) * girth(y))))
  .concat(Array.from({ length: 8 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.785) * 0.3, TOP + 1.5, Math.sin(i * 0.785) * 0.3))); // and its leafy top
const SOFT = ["spinach", "amaranth"];
for (const look of SOFT)
  hulls[look] = [[-1.95, 0.2], [-0.5, 0.28], [0.3, 0.5], [0.8, 0.35]].flatMap(([y, r]) => Array.from({ length: 10 }, (_, i) => new THREE.Vector3(Math.cos((i / 10) * 6.283) * r, y, Math.sin((i / 10) * 6.283) * r)));
for (const look of new Set(ITEMS.map((i) => i.look))) {
  if (hulls[look]) continue;
  const { size, turn = [0, 0, 0], model = look } = SCANS[look];
  const doc = await io.readBinary(new Uint8Array(readFileSync(path(`public/models/${model}.glb`))));
  const pts = [];
  for (const node of doc.getRoot().listNodes()) {
    const m = new THREE.Matrix4().fromArray(node.getWorldMatrix());
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      const a = prim.getAttribute("POSITION"), e = [];
      for (let i = 0; i < a.getCount(); i++) pts.push(new THREE.Vector3(...a.getElement(i, e)).applyMatrix4(m));
    }
  }
  const box = new THREE.Box3().setFromPoints(pts), d = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(d.x, d.y, d.z), e = new THREE.Euler(...turn);
  pts.forEach((p) => p.sub(c).multiplyScalar(k).applyEuler(e));
  const b2 = new THREE.Box3().setFromPoints(pts), top = b2.min.y + (b2.max.y - b2.min.y) * (BODY[look] ?? 1);
  hulls[look] = pts.filter((p) => p.y <= top);
  console.log(look.padEnd(14), "size", b2.getSize(new THREE.Vector3()).toArray().map((v) => v.toFixed(2)).join(" x "));
}

const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
world.timestep = STEP;
world.numSolverIterations = 12;
const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
world.createCollider(RAPIER.ColliderDesc.cuboid(4, 0.3, 4).setTranslation(0, FLOOR - 0.3, 0).setFriction(0.9), fixed);
// walls: slabs around the ellipse, following its slope; they continue above the rim, invisibly, to catch strays
for (let i = 0; i < 40; i++) {
  const a = (i / 40) * Math.PI * 2, bands = [0, 0.35, 0.75, 1.2, 1.7, H, H + 1.1];
  for (let j = 0; j < bands.length - 1; j++) {
    const p = (ang, y, o) => {
      const f = flare(Math.min(y, H)) + (y > H ? (y - H) * 0.06 : 0), n = new THREE.Vector3(Math.cos(ang) / RX, 0, Math.sin(ang) / RZ).normalize();
      return [Math.cos(ang) * RX * f + n.x * o, y, Math.sin(ang) * RZ * f + n.z * o];
    };
    const w = Math.PI / 38, v = [];
    for (const o of [-0.09, 0.5]) for (const y of [bands[j], bands[j + 1]]) for (const g of [a - w, a + w]) v.push(...p(g, y, o));
    world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(v)).setFriction(j === bands.length - 2 ? 0.1 : 0.5).setRestitution(0.1), fixed);
  }
}

const bodies = ITEMS.map((it, i) => {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...it.r)), wob = Math.sin(i * 12.9) * 1.6;
  const b = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(it.x, 9.5, it.z).setRotation(q).setAngvel({ x: wob * 0.5, y: wob, z: -wob * 0.4 }).setLinearDamping(0.05).setAngularDamping(1.4).setCcdEnabled(true).setEnabled(false)
  );
  world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(hulls[it.look].flatMap((p) => [p.x * it.s, p.y * it.s, p.z * it.s]))).setFriction(0.75).setRestitution(0.12).setDensity(1), b);
  // bunches are tucked in stalks first and stay standing
  if (SOFT.includes(it.look)) (b.setEnabledTranslations(false, true, false, true), b.setEnabledRotations(false, false, false, true), b.setAngvel({ x: 0, y: 0, z: 0 }, true), b.setEnabled(false));
  return b;
});

const frames = ITEMS.map(() => []), every = Math.round(1 / FPS / STEP), total = Math.round(LENGTH / STEP);
for (let n = 0; n <= total; n++) {
  const t = n * STEP;
  bodies.forEach((b, i) => {
    if (!b.isEnabled() && t >= i * GAP) b.setEnabled(true);
    // ease to a complete stop so the last frame is a true resting pose
    if (t > LENGTH - 1.2) (b.setLinearDamping(4), b.setAngularDamping(8));
    if (n % every === 0) {
      const p = b.translation(), r = b.rotation();
      frames[i].push([p.x, p.y, p.z].map((v) => Math.round(v * 500)).concat([r.x, r.y, r.z, r.w].map((v) => Math.round(v * 2000))));
    }
  });
  world.step();
}

const items = ITEMS.map((it, i) => {
  const f = frames[i], last = JSON.stringify(f.at(-1));
  let from = 0, to = f.length;
  while (from < f.length - 2 && String(f[from + 1]) === String(f[0])) from++;
  while (to > 1 && JSON.stringify(f[to - 2]) === last) to--;
  const p = f.at(-1);
  console.log(String(i).padStart(2), it.look.padEnd(14), "rests at", p.slice(0, 3).map((v) => (v / 500).toFixed(2)).join(", "), "| frames", from, "-", to, p[1] / 500 < 0.3 || Math.abs(p[0] / 500) > RX || Math.abs(p[2] / 500) > RZ ? "<-- OUTSIDE" : "");
  return { look: it.look, s: it.s, from, path: f.slice(from, to).flat() };
});
const out = JSON.stringify({ fps: FPS, items });
writeFileSync(path("src/three/heroDrop.json"), out);
console.log("saved", (out.length / 1024).toFixed(0) + " KB, runs", Math.max(...items.map((i) => (i.from + i.path.length / 7) / FPS)).toFixed(1) + " s");
