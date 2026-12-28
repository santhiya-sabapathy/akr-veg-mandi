import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pointer, Plus } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { useAdd } from "../hooks/useAdd";
import { hasWebGL, useInView, useMedia, useStill } from "../hooks/useMedia";
import { ScrollTrigger, useScrollMotion } from "../animations/scrollAnimations";
import { hasPrice, inStock, minFor, rupees } from "../data/products";
import { fill } from "../i18n/translations";
import { pathOf } from "../routes";
import VegetableScene from "./VegetableScene";

export default function Hero() {
  const { t, lang, name, altName, altLang, unit } = useLang();
  const { visible, store } = useStore();
  const add = useAdd();
  const wide = useMedia("(min-width: 1024px)");
  const still = useStill();
  const [ref, , running] = useInView();
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [pick, setPick] = useState(null);
  const scroll = useRef(0);
  const tag = useRef(null);
  const rest = still || !hasWebGL() ? "" : "-empty"; // the vegetables are about to fall in, so start from the empty basket
  const v = pick && visible.find((x) => x.k === pick);

  // Text paints first; the 3D bundle follows once the browser is free.
  useEffect(() => {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    const id = idle(() => setLoad(true), { timeout: 1200 });
    return () => (window.cancelIdleCallback || clearTimeout)(id);
  }, []);

  useScrollMotion(ref, (el) => {
    ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom top", scrub: true, onUpdate: (s) => (scroll.current = s.progress) });
    return () => (scroll.current = 0);
  });

  useEffect(() => {
    if (!running) setPick(null); // the drop replays when the hero comes back into view
  }, [running]);

  const onReady = useCallback(() => setReady(true), []);
  const words = t("h1").split(" ");

  return (
    <section id="home" ref={ref} className="relative flex min-h-[max(100svh,40rem)] flex-col overflow-clip on-tint bg-sage lg:block" style={{ backgroundImage: "radial-gradient(56rem 40rem at 74% 50%, var(--color-ivory) 0%, transparent 72%)" }}>
      <div className="wrap pointer-events-none relative z-10 pt-28 lg:flex lg:min-h-[max(100svh,40rem)] lg:flex-col lg:justify-center lg:pb-20">
        <p className="mb-4 font-semibold tracking-[0.14em] text-primary uppercase lang-ta:tracking-normal">{t("eb")}</p>
        <h1 key={lang} className="display text-[clamp(2.7rem,min(6.6vw,9svh),6.4rem)] lg:max-w-[6.2em] lg:text-wrap lang-ta:text-[clamp(1.9rem,min(4vw,5.8svh),3.9rem)] lang-ta:lg:max-w-[8.5em]">
          {words.map((w, i) => (
            <span key={i}>
              <motion.span className="inline-block" initial={{ y: "0.4em" }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.05 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}>{w}</motion.span>{" "}
            </span>
          ))}
        </h1>
        <p className="mt-6 max-w-[42ch] text-lg leading-normal lg:max-w-[35vw] xl:max-w-[min(38vw,40ch)] lg:text-xl lg:leading-normal lang-ta:lg:text-lg">{t("hp")}</p>
        <div className="pointer-events-auto mt-8 flex w-fit flex-wrap gap-3">
          <a href={pathOf("products")} className="btn btn-primary">{t("imBuyer")}</a>
          <a href={pathOf("farmers")} className="btn btn-line">{t("imFarmer")}</a>
        </div>
      </div>

      <div className="relative min-h-[23rem] flex-1 lg:absolute lg:inset-0 lg:min-h-0">
        {/* A picture of the same basket shows at once and the live 3D fades in over it. Without WebGL or motion it is the full basket, and it stays. */}
        <picture>
          <source media="(min-width: 1024px)" srcSet={`/img/hero-wide${rest}.webp`} width="1400" height="1250" />
          <img src={`/img/hero-tall${rest}.webp`} width="780" height="792" fetchPriority="high" alt={t("heroAlt")} className={`absolute inset-0 size-full object-contain transition-opacity duration-700 lg:left-auto lg:w-[70vw] lg:object-right ${ready ? "opacity-0" : ""}`} />
        </picture>
        <div className={`absolute inset-0 transition-opacity duration-500 max-lg:mask-t-from-85% ${ready ? "" : "opacity-0"}`}>
          {load && (
            <VegetableScene
              key={wide ? "w" : "t"} scene="hero" wide={wide} still={still} scroll={scroll} active={pick} kinds={visible.map((x) => x.k)} running={running} onReady={onReady}
              onPick={(k) => setPick((p) => (p === k ? null : k))}
            />
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center px-5 lg:right-10 lg:bottom-8 lg:left-auto" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {v ? (
            <motion.div key={v.id} ref={tag} initial={{ y: 24, opacity: 0, rotate: -4 }} animate={{ y: 0, opacity: 1, rotate: -1.5 }} exit={{ opacity: 0, y: 12 }} transition={{ type: "spring", stiffness: 320, damping: 22 }} className="flex items-center gap-5 rounded-2xl bg-white p-3 pl-5 text-forest shadow-2xl">
              <div>
                <p className="text-lg leading-tight font-bold">{name(v)} <span lang={altLang} className="font-normal text-muted">{altName(v)}</span></p>
                <p className="text-2xl leading-tight font-bold tabular-nums">{hasPrice(v) ? <>{rupees(v.p)} <span className="text-base font-medium text-muted">/ {unit(v)}</span></> : <span className="text-base">{t("noPrice")}</span>}</p>
              </div>
              {hasPrice(v) && inStock(v) && (
                <button className="btn btn-primary btn-sm" onClick={() => add(v, minFor(v, store.min), tag.current)}><Plus size={18} aria-hidden />{fill(t("addQty"), { n: minFor(v, store.min), u: unit(v) })}</button>
              )}
            </motion.div>
          ) : (
            ready && <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="glass flex items-center gap-2 rounded-full px-4 py-2.5 text-forest"><Pointer size={18} aria-hidden />{t("heroHint")}</motion.p>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
