import { Environment, Lightformer } from "@react-three/drei";

/** Softbox lighting rendered locally, so no HDR file has to be downloaded. */
export default function Studio({ shadows = true, rim = "#b8ef78" }) {
  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight
        position={[4, 7, 6]}
        intensity={3.6}
        color="#fff3dc"
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-radius={6}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
      >
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 6, -6, 0.5, 24]} />
      </directionalLight>
      <pointLight position={[-5, 1.5, -3]} intensity={60} color={rim} />
      <Environment resolution={256} frames={1} environmentIntensity={1.7}>
        <color attach="background" args={["#0d2118"]} />
        <Lightformer intensity={5} position={[3, 5, 3]} scale={[5, 3, 1]} target={[0, 0, 0]} color="#fff6e6" />
        <Lightformer intensity={2.2} position={[-6, 1, 2]} scale={[2, 6, 1]} target={[0, 0, 0]} color="#dff5c4" />
        <Lightformer intensity={3} position={[0, 2, -6]} scale={[8, 2, 1]} target={[0, 0, 0]} color={rim} />
        <Lightformer intensity={0.8} position={[0, -5, 1]} scale={[8, 8, 1]} target={[0, 0, 0]} color="#5c7d4a" />
      </Environment>
    </>
  );
}
