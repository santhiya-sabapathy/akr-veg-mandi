import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import Vegetable from "./Vegetable";
import Studio from "./Studio";
import WickerBasket from "./WickerBasket";
import { RX, RZ } from "./basketShape";
import drop from "./heroDrop.json"; // recorded by scripts/bake-hero-drop.mjs

const ITEMS = drop.items.map((it) => ({ ...it, kind: it.look.split("-")[0], frames: it.path.length / 7 }));
const END = Math.max(...ITEMS.map((it) => it.from + it.frames)) / drop.fps;
const LIFT = new THREE.Vector3(0, 1.5, 1.9); // a tapped vegetable rises out of the basket, towards the viewer
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), turn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

/** Reads one vegetable's recorded position and rotation at time t. */
function pose(it, t, pos, quat) {
  const f = THREE.MathUtils.clamp(t * drop.fps - it.from, 0, it.frames - 1), a = Math.floor(f), k = f - a, p = it.path;
  const i = a * 7, j = Math.min(a + 1, it.frames - 1) * 7, mix = (n) => (p[i + n] + (p[j + n] - p[i + n]) * k) / 500;
  pos.set(mix(0), mix(1), mix(2));
  q0.set(p[i + 3], p[i + 4], p[i + 5], p[i + 6]).normalize();
  q1.set(p[j + 3], p[j + 4], p[j + 5], p[j + 6]).normalize();
  quat.slerpQuaternions(q0, q1, k);
}

/** sold: only vegetables on the price list react to a tap; the rest are there to look at. */
function Item({ it, i, sold, active, onPick, time, still, shadows }) {
  const ref = useRef();
  const up = useRef(0);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [active, invalidate]);

  useFrame(({ clock }, dt) => {
    const g = ref.current, t = time.current;
    up.current = still ? +active : THREE.MathUtils.damp(up.current, +active, 5, Math.min(dt, 0.05));
    g.visible = t * drop.fps >= it.from;
    pose(it, t, g.position, g.quaternion);
    if (up.current < 0.001) return;
    if (!still) invalidate(); // still rising or sinking back
    g.position.addScaledVector(LIFT, up.current);
    if (!still) g.quaternion.premultiply(turn.setFromAxisAngle(UP, Math.sin(clock.elapsedTime * 0.8) * 0.5 * up.current));
  });

  return (
    <group
      ref={ref}
      scale={it.s}
      {...(sold && {
        onClick: (e) => (e.stopPropagation(), onPick(i)),
        onPointerOver: (e) => (e.stopPropagation(), (document.body.style.cursor = "pointer")),
        onPointerOut: () => (document.body.style.cursor = ""),
      })}
    >
      <Vegetable kind={it.look} shadows={shadows} />
    </group>
  );
}

/** Plays the drop once each time the hero comes into view. Once all is at rest nothing is redrawn, which spares the battery. */
function Clock({ time, still, running, active }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (running && !still) time.current = -0.35;
    invalidate();
  }, [running, still, time, invalidate]);
  useFrame((_, dt) => {
    time.current = still ? END : Math.min(END, time.current + Math.min(dt, 0.05));
    if (!still && (time.current < END || active)) invalidate();
  }, -1);
  return null;
}

function Rig({ children, scroll, still }) {
  const ref = useRef();
  const ptr = useRef({ x: 0, y: 0 });
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (still || !matchMedia("(pointer: fine)").matches) return;
    const on = (e) => {
      ptr.current.x = (e.clientX / innerWidth) * 2 - 1;
      ptr.current.y = (e.clientY / innerHeight) * 2 - 1;
      invalidate();
    };
    addEventListener("pointermove", on, { passive: true });
    return () => removeEventListener("pointermove", on);
  }, [still, invalidate]);
  useEffect(() => {
    if (still) return;
    const on = () => invalidate();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, [still, invalidate]);
  useFrame((_, dt) => {
    const g = ref.current, d = Math.min(dt, 0.05), away = scroll.current;
    const ry = ptr.current.x * 0.22 + away * 0.9, rx = ptr.current.y * 0.06;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, ry, 3, d);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, rx, 3, d);
    if (Math.abs(g.rotation.y - ry) + Math.abs(g.rotation.x - rx) > 0.0005) invalidate();
  });
  return <group ref={ref}>{children}</group>;
}

/** Soft shadow under the basket. */
function Ground() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
    [[0, 0.62], [0.5, 0.46], [0.72, 0.17], [1, 0]].forEach(([s, a]) => g.addColorStop(s, `rgba(38,55,40,${a})`));
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[-0.25, -0.02, 0]} scale={[RX * 3, RZ * 3, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Mounts once every scan has loaded, then compiles shaders off the main thread before the first frame is drawn. */
function Warm({ onDone }) {
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    let on = true;
    const done = () => on && (onDone(), requestAnimationFrame(() => invalidate()));
    gl.compileAsync(scene, camera).then(done, done);
    return () => (on = false);
  }, [gl, scene, camera, invalidate, onDone]);
  return null;
}

/** Fits the basket to the canvas so nothing is cropped at odd sizes. */
function Fit({ wide, children }) {
  const { width, height } = useThree((s) => s.viewport);
  const s = wide ? Math.min(1, width / 13.2, height / 7) : Math.min(1.1, width / 7.4, height / 6.9);
  return (
    <group scale={s} position={[wide ? width / 2 - 4.05 * s : 0, (wide ? -2.05 : -1.72) * s, 0]} rotation-x={0.34}>
      {children}
    </group>
  );
}

export default function HeroScene({ wide, still, lite, scroll, active, kinds, onPick, running, onReady }) {
  const [slow, setSlow] = useState(false);
  const [warm, setWarm] = useState(false);
  const [which, setWhich] = useState(null);
  const time = useRef(still ? END : -0.35);
  const onWarm = useCallback(() => {
    setWarm(true);
    onReady();
  }, [onReady]);
  const pick = (i) => {
    const next = i === which && active ? null : i;
    setWhich(next);
    onPick(next === null ? null : ITEMS[next].kind);
  };
  return (
    <Canvas
      shadows={lite ? false : "percentage"}
      dpr={slow ? 1 : lite ? [1, 1.5] : [1, 1.8]}
      frameloop={warm && running ? "demand" : "never"}
      camera={{ position: [0, 0, 13], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
      onPointerMissed={() => onPick(null)}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => setSlow(true)} />
      <Studio shadows={!lite} rim="#fff4d6" />
      <Clock time={time} still={still} running={running && warm} active={!!active} />
      <Fit wide={wide}>
        <Suspense fallback={null}>
          <Rig scroll={scroll} still={still}>
            <Ground />
            <WickerBasket lite={lite} />
            {ITEMS.map((it, i) => (
              <Item key={i} it={it} i={i} sold={kinds.includes(it.kind)} active={!!active && which === i} onPick={pick} time={time} still={still} shadows={!lite} />
            ))}
            <Warm onDone={onWarm} />
          </Rig>
        </Suspense>
      </Fit>
    </Canvas>
  );
}
