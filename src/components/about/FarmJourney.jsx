import { useLayoutEffect, useRef, useState } from "react";
import { useLang } from "../../context/LangContext";
import { gsap, useScrollMotion } from "../../animations/scrollAnimations";

const STOPS = [
  { id: "farmer", label: "jFarmer", alt: "altFarmer", src: "/img/story-2.webp", w: 1200, h: 571 },
  { id: "mandi", label: "jMandi", alt: "altMandi", src: "/img/story-4.webp", w: 1200, h: 571 },
  { id: "buyers", label: "jBuyers", alt: "altMarket", src: "/img/market-1200.webp", srcSet: "/img/market-640.webp 640w, /img/market-1200.webp 1200w", w: 1200, h: 800 },
];

/** A smooth line that leaves each photo and enters the next, whatever the layout. */
function route(boxes, across) {
  const at = (b, x, y) => [b.x + b.w * x, b.y + b.h * y];
  const [f, m, b] = boxes;
  const pts = across
    ? [at(f, 0.6, 0.82), at(m, 0.3, 0.2), at(m, 0.7, 0.84), at(b, 0.4, 0.2)]
    : [at(f, 0.6, 0.8), at(m, 0.55, 0.2), at(m, 0.4, 0.8), at(b, 0.45, 0.2)];
  return pts.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = pts[i], k = 0.62;
    const c = across ? [px + (x - px) * k, py, x - (x - px) * k, y] : [px, py + (y - py) * k, x, y - (y - py) * k];
    return `${d} C${c.map(Math.round).join(" ")} ${Math.round(x)} ${Math.round(y)}`;
  }, `M${pts[0].map(Math.round).join(" ")}`);
}

/** Farmer → AKR Veg Mandi → buyers. A tomato travels the line as the page scrolls. */
export default function FarmJourney() {
  const { t, lang } = useLang();
  const ref = useRef(null);
  const [line, setLine] = useState(null); // { w, h, d } in real pixels

  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => {
      const o = el.getBoundingClientRect();
      const boxes = [...el.querySelectorAll("[data-photo]")].map((p) => {
        // offset sizes ignore any animation in progress
        let x = 0, y = 0;
        for (let n = p; n && n !== el; n = n.offsetParent) (x += n.offsetLeft), (y += n.offsetTop);
        return { x, y, w: p.offsetWidth, h: p.offsetHeight };
      });
      const next = { w: Math.round(o.width), h: Math.round(o.height), d: route(boxes, boxes[1].x > boxes[0].x + boxes[0].w) };
      setLine((l) => (l && l.d === next.d && l.w === next.w && l.h === next.h ? l : next));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lang]);

  useScrollMotion(ref, (el) => {
    if (!line) return;
    const path = el.querySelector("[data-line]"), tomato = el.querySelector("[data-traveller]");
    const len = path.getTotalLength(), go = { p: 0 };
    const set = gsap.quickSetter(tomato, "css");
    const draw = () => {
      const { x, y } = path.getPointAtLength(go.p * len);
      set({ x, y, rotation: go.p * 540 });
      path.style.strokeDashoffset = len * (1 - go.p);
    };
    path.style.strokeDasharray = len;
    draw();
    gsap.to(go, { p: 1, ease: "none", onUpdate: draw, scrollTrigger: { trigger: el, start: "top 62%", end: "bottom 78%", scrub: 0.8 } });
    return () => (path.style.strokeDasharray = path.style.strokeDashoffset = "");
  }, [line]);

  useScrollMotion(ref, (el) => {
    el.querySelectorAll("[data-stop]").forEach((s) =>
      gsap.from(s, { y: 56, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: s, start: "top 88%", once: true } })
    );
  }, []);

  return (
    <div ref={ref} className="journey">
      {line && (
        <svg aria-hidden="true" width={line.w} height={line.h} viewBox={`0 0 ${line.w} ${line.h}`} className="journey-line">
          <path d={line.d} className="journey-track" />
          <path d={line.d} data-line className="journey-ink" />
        </svg>
      )}
      <div data-traveller aria-hidden="true" className="journey-traveller"><img src="/img/cut-tomato.webp" width="220" height="259" alt="" /></div>
      <ol className="journey-stops">
        {STOPS.map((s) => (
          <li key={s.id} data-stop className={`journey-stop is-${s.id}`}>
            <div data-photo className="journey-photo">
              <img data-drift="5" src={s.src} srcSet={s.srcSet} sizes={s.srcSet && "(min-width: 768px) 28vw, 64vw"} width={s.w} height={s.h} loading="lazy" alt={t(s.alt)} />
            </div>
            <h3 className="journey-label display">{t(s.label)}</h3>
          </li>
        ))}
      </ol>
    </div>
  );
}
