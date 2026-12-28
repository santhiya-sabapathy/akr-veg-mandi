import { Component, lazy, Suspense } from "react";
import { hasWebGL, useMedia } from "../hooks/useMedia";

const scenes = { hero: lazy(() => import("../three/HeroScene")), basket: lazy(() => import("../three/BasketScene")) };

class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Loads a 3D scene on demand; without WebGL it shows `fallback` instead. */
export default function VegetableScene({ scene, fallback = null, ...props }) {
  const lite = useMedia("(max-width: 1023px), (pointer: coarse)");
  if (!hasWebGL()) return fallback;
  const Scene = scenes[scene];
  return (
    <Guard fallback={fallback}>
      <Suspense fallback={null}><Scene lite={lite} {...props} /></Suspense>
    </Guard>
  );
}
