import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import Vegetable from "./Vegetable";
import Studio from "./Studio";

const TAU = Math.PI * 2, H = 1.7, STAKES = 28;
const radiusAt = (y) => 1.75 + 0.5 * Math.pow(y / H, 0.8); // basket flares toward the rim

class Loop extends THREE.Curve {
  constructor(f) {
    super();
    this.f = f;
  }
  getPoint(t, o = new THREE.Vector3()) {
    return this.f(t, o);
  }
}

/** Woven cane: horizontal strands pass in front of and behind upright stakes. */
function weave() {
  const g = [], rows = 13;
  for (let j = 0; j < rows; j++) {
    const y = 0.08 + (j / (rows - 1)) * (H - 0.16), r = radiusAt(y);
    const c = new Loop((t, o) => {
      const a = t * TAU, w = r + 0.055 * Math.cos((a * STAKES) / 2 + j * Math.PI);
      return o.set(Math.cos(a) * w, y, Math.sin(a) * w);
    });
    g.push(new THREE.TubeGeometry(c, STAKES * 6, 0.066, 6, true));
  }
  for (let i = 0; i < STAKES; i++) {
    const a = ((i + 0.0) / STAKES) * TAU;
    const c = new THREE.LineCurve3(new THREE.Vector3(Math.cos(a) * radiusAt(0), 0, Math.sin(a) * radiusAt(0)), new THREE.Vector3(Math.cos(a) * radiusAt(H), H, Math.sin(a) * radiusAt(H)));
    g.push(new THREE.TubeGeometry(c, 4, 0.045, 5));
  }
  return mergeGeometries(g);
}
function rim() {
  const g = [];
  for (let k = 0; k < 3; k++) {
    const c = new Loop((t, o) => {
      const a = t * TAU, p = a * 18 + (k / 3) * TAU, w = radiusAt(H) + 0.07 * Math.cos(p);
      return o.set(Math.cos(a) * w, H + 0.03 + 0.07 * Math.sin(p), Math.sin(a) * w);
    });
    g.push(new THREE.TubeGeometry(c, 300, 0.075, 6, true));
  }
  for (const side of [-1, 1]) {
    const c = new Loop((t, o) => {
      const a = t * Math.PI, x = side * (radiusAt(H) + 0.06 + Math.sin(a) * 0.42);
      return o.set(x, H - 0.1 + Math.sin(a) * 0.32, Math.cos(a) * 0.62);
    });
    g.push(new THREE.TubeGeometry(c, 30, 0.085, 8));
  }
  return mergeGeometries(g);
}

function Basket() {
  const [w, r, base] = useMemo(() => [weave(), rim(), new THREE.CylinderGeometry(radiusAt(0) + 0.03, radiusAt(0), 0.1, 48)], []);
  useEffect(() => () => [w, r, base].forEach((g) => g.dispose()), [w, r, base]);
  return (
    <group>
      <mesh geometry={w} castShadow receiveShadow><meshStandardMaterial color="#b98545" roughness={0.72} /></mesh>
      <mesh geometry={r} castShadow receiveShadow><meshStandardMaterial color="#8a5a2b" roughness={0.65} /></mesh>
      <mesh geometry={base} receiveShadow position-y={0.05}><meshStandardMaterial color="#7a5128" roughness={0.9} /></mesh>
    </group>
  );
}

// Resting places: filled from the bottom layer up.
const SLOTS = [
  ...ring(5, 1.1, 1.05, 0), [0, 1.15, 0],
  ...ring(6, 1.4, 1.75, 0.5), ...ring(3, 0.55, 1.95, 0.2),
  ...ring(4, 0.95, 2.5, 0.9), [0, 2.75, 0],
];
function ring(n, r, y, off) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + off;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
}
const SIZE = { cabbage: 0.78, broccoli: 0.7, tomato: 0.64, onion: 0.62, potato: 0.62, pepper: 0.66, carrot: 0.66, brinjal: 0.62, okra: 0.62, beans: 0.62 };
const LONG = new Set(["carrot", "okra", "beans", "brinjal"]);

function Dropped({ kind, slot, still, quality }) {
  const ref = useRef();
  const vel = useRef(0);
  const [x, y, z] = SLOTS[slot];
  const rot = useMemo(() => {
    const a = slot * 2.4;
    if (kind === "carrot") return [0.12, a, 0.3]; // upright, so the leaves stay above the rim
    return LONG.has(kind) ? [0.35, a, 0.95] : [0.3 * Math.cos(a), a, 0.3 * Math.sin(a)];
  }, [kind, slot]);

  useFrame((_, dt) => {
    if (still) return;
    const g = ref.current, d = Math.min(dt, 0.033);
    if (g.position.y === y && vel.current === 0) return;
    vel.current -= 26 * d;
    let ny = g.position.y + vel.current * d;
    if (ny <= y) {
      ny = y;
      vel.current = Math.abs(vel.current) > 1.6 ? -vel.current * 0.28 : 0;
    }
    g.position.y = ny;
    g.rotation.z = rot[2] + (ny - y) * 0.3;
  });

  return (
    <group ref={ref} position={[x, still ? y : y + 5, z]} rotation={rot} scale={SIZE[kind] || 0.5}>
      <Vegetable kind={kind} quality={quality} />
    </group>
  );
}

function Turntable({ still, children }) {
  const ref = useRef();
  const drag = useRef({ on: false, x: 0, v: 0.12 });
  const { gl, viewport } = useThree();
  const fit = Math.min(1, viewport.width / 6.3); // keep the handles in frame on phones
  useEffect(() => {
    if (still) return;
    const el = gl.domElement, d = drag.current;
    const down = (e) => ((d.on = true), (d.x = e.clientX));
    const move = (e) => {
      if (!d.on) return;
      ref.current.rotation.y += (e.clientX - d.x) * 0.008;
      d.v = (e.clientX - d.x) * 0.25;
      d.x = e.clientX;
    };
    const up = () => (d.on = false);
    el.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [gl, still]);
  useFrame((_, dt) => {
    const d = drag.current;
    if (still || d.on) return;
    d.v = THREE.MathUtils.damp(d.v, 0.12, 1.5, Math.min(dt, 0.05));
    ref.current.rotation.y += d.v * Math.min(dt, 0.05);
  });
  return <group ref={ref} scale={fit}>{children}</group>;
}

function Redraw({ on }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [on, invalidate]);
  return null;
}

/** contents: [{id, kind}], in the order they were added. */
export default function BasketScene({ contents, still, lite, running }) {
  return (
    <Canvas
      shadows={lite ? false : "percentage"}
      dpr={lite ? [1, 1.5] : [1, 1.8]}
      frameloop={still ? "demand" : running ? "always" : "never"}
      camera={{ position: [0, 4.9, 8.6], fov: 34 }}
      style={{ touchAction: "pan-y", cursor: still ? "auto" : "grab" }}
      onCreated={({ camera }) => camera.lookAt(0, 1.25, 0)}
    >
      <Studio shadows={!lite} rim="#fff2c4" />
      <Turntable still={still}>
        <Basket />
        {contents.slice(0, SLOTS.length).map((c, i) => (
          <Suspense key={c.id} fallback={null}><Dropped kind={c.kind} slot={i} still={still} quality={0.5} /></Suspense>
        ))}
      </Turntable>
      <ContactShadows position={[0, -0.01, 0]} scale={10} blur={2.4} opacity={0.55} far={3} resolution={512} color="#1d3a14" frames={1} />
      <Redraw on={contents} />
    </Canvas>
  );
}
