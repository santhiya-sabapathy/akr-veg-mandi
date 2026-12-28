import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
let lenis = null;

/** Smooth scrolling, driven by GSAP's clock so both stay in step. */
export function useSmoothScroll() {
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(MOTION_OK, () => {
      lenis = new Lenis({ lerp: 0.12 });
      const tick = (t) => lenis.raf(t * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      return () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenis = null;
      };
    });
    // Filtering products or switching language changes the page height.
    let id;
    const ro = new ResizeObserver(() => {
      clearTimeout(id);
      id = setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    const main = document.getElementById("main");
    if (main) ro.observe(main);
    return () => {
      ro.disconnect();
      clearTimeout(id);
      mm.revert();
    };
  }, []);
}

export const pauseScroll = () => lenis?.stop();
export const resumeScroll = () => lenis?.start();

/** Jumps straight to a height on the page, as when a new page opens. */
export function scrollToY(y) {
  lenis?.resize(); // the page may just have changed length
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else scrollTo(0, y);
}

/** Runs a GSAP setup inside `ref`, only when motion is welcome, and cleans up. */
export function useScrollMotion(ref, setup, deps = []) {
  useEffect(() => {
    const mm = gsap.matchMedia(ref);
    mm.add(MOTION_OK, () => setup(ref.current));
    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** A headline rises into place word by word when it scrolls into view. */
export const revealWords = (root) =>
  gsap.from(root.querySelectorAll("[data-word]"), { yPercent: 115, rotation: 4, duration: 1, stagger: 0.07, ease: "power4.out", scrollTrigger: { trigger: root.querySelector("[data-words]"), start: "top 82%", once: true } });

/** Supporting text fades in with a small upward movement. */
export const fadeUp = (root) =>
  root.querySelectorAll("[data-up]").forEach((el, i) => gsap.from(el, { y: 28, autoAlpha: 0, duration: 0.9, delay: 0.15 + i * 0.12, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 86%", once: true } }));

export const parallax = (root) =>
  root.querySelectorAll("[data-drift]").forEach((el) =>
    gsap.fromTo(el, { yPercent: -el.dataset.drift }, { yPercent: +el.dataset.drift, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } })
  );
