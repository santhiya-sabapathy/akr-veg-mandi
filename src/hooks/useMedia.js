import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

export function useMedia(query) {
  const sub = useCallback(
    (cb) => {
      const m = matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    [query]
  );
  return useSyncExternalStore(sub, () => matchMedia(query).matches);
}

export const useStill = () => useMedia("(prefers-reduced-motion: reduce)");

/** [ref, seen, visible]: seen stays true after the first time, for lazy mounting. */
export function useInView(rootMargin = "0px") {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting);
        if (e.isIntersecting) setSeen(true);
      },
      { rootMargin }
    );
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [rootMargin]);
  return [ref, seen, visible];
}

/**
 * Lets decorations inside `ref` float while the page is being scrolled and for a
 * few seconds after, then come to rest, so nothing keeps moving beside text.
 */
export function useFloatWhileScrolling(ref, visible, rest = 4000) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !visible) return;
    let id;
    const move = () => {
      el.dataset.floating = "";
      clearTimeout(id);
      id = setTimeout(() => delete el.dataset.floating, rest);
    };
    move();
    addEventListener("scroll", move, { passive: true });
    return () => {
      removeEventListener("scroll", move);
      clearTimeout(id);
      delete el.dataset.floating;
    };
  }, [ref, visible, rest]);
}

let gl;
export function hasWebGL() {
  if (gl === undefined) {
    try {
      const ctx = document.createElement("canvas").getContext("webgl2");
      gl = !!ctx;
      ctx?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      gl = false;
    }
  }
  return gl;
}
