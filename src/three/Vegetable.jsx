import { useMemo } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { vegetableParts } from "./geometry";
import { leafyParts, isLeafy } from "./greens";

// Scans of real vegetables. turn: stands the scan upright. size: longest side, in scene units.
const SCANS = {
  tomato: { size: 2.4, tint: "#ffb3a6" },
  onion: { size: 2.2 },
  potato: { size: 2.1 },
  brinjal: { size: 3.3, turn: [Math.PI / 2, 0, 0] },
  broccoli: { size: 2.7 },
  cabbage: { size: 2.3 },
  pepper: { size: 2.4 },
  "pepper-green": { size: 2.2 },
  "pepper-yellow": { size: 2.4, model: "pepper", skin: "/models/pepper-yellow.webp" }, // same scan, recoloured
};
const GLOSS = { tomato: 0.28, pepper: 0.26, "pepper-green": 0.24, "pepper-yellow": 0.26, brinjal: 0.25, onion: 0.42, potato: 0.7, cabbage: 0.6, broccoli: 0.9 };
const url = (kind) => `/models/${SCANS[kind].model || kind}.glb`;

const ready = new Map();
/** Centres, scales and stands up a scan once; copies share its geometry and textures. */
function prepare(kind, scene, skin) {
  if (!ready.has(kind)) {
    const { size, tint, turn = [0, 0, 0] } = SCANS[kind];
    const root = scene.clone(true);
    const box = new THREE.Box3().setFromObject(root, true), d = box.getSize(new THREE.Vector3());
    root.position.sub(box.getCenter(new THREE.Vector3()));
    const upright = new THREE.Group();
    upright.add(root);
    upright.rotation.set(...turn);
    upright.scale.setScalar(size / Math.max(d.x, d.y, d.z));
    root.traverse((o) => {
      if (!o.isMesh) return;
      const { normalMap, color } = o.material;
      const map = skin || o.material.map;
      if (map) map.anisotropy = 8;
      o.material = new THREE.MeshStandardMaterial({ map, normalMap, color: tint || color, roughness: GLOSS[kind], metalness: 0, side: o.material.side });
    });
    ready.set(kind, upright);
  }
  return ready.get(kind);
}

function Skinned(props) {
  const skin = useTexture(SCANS[props.kind].skin, (t) => {
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
  });
  return <Scan {...props} skin={skin} />;
}

function Scan({ kind, shadows, skin }) {
  const { scene } = useGLTF(url(kind), false, true);
  const copy = useMemo(() => {
    const c = prepare(kind, scene, skin).clone(true);
    c.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = shadows));
    return c;
  }, [kind, scene, shadows, skin]);
  return <primitive object={copy} />;
}

function Modelled({ kind, quality, shadows }) {
  return (isLeafy(kind) ? leafyParts(kind) : vegetableParts(kind, quality)).map((p, i) => <mesh key={i} geometry={p.geometry} material={p.material} castShadow={shadows} receiveShadow={shadows} />);
}

export default function Vegetable({ kind, quality = 1, shadows = true, ...props }) {
  const Real = SCANS[kind]?.skin ? Skinned : Scan;
  return (
    <group {...props} dispose={null}>
      {SCANS[kind] ? <Real kind={kind} shadows={shadows} /> : <Modelled kind={kind} quality={quality} shadows={shadows} />}
    </group>
  );
}
