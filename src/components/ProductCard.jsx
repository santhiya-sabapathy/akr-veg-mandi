import { memo, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { Check } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStill } from "../hooks/useMedia";
import { aliasOf, hasPrice, minFor, productImage, rupees, stepFor } from "../data/products";
import { fill } from "../i18n/translations";
import { Stepper } from "./ui";

function ProductCard({ v, min: baseMin, inCart, onAdd, first, eager }) {
  const { t, lang, name, unit } = useLang();
  const min = minFor(v, baseMin), step = stepFor(v);
  const [q, setQ] = useState(min);
  const img = useRef(null);
  const still = useStill();
  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 }), ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });
  const title = lang === "en" && aliasOf(v) ? `${v.en} (${aliasOf(v)})` : name(v);
  const priced = hasPrice(v), stocked = v.s >= min;

  const tilt = (e) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 7);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 7);
  };

  return (
    <motion.article onPointerMove={tilt} onPointerLeave={() => (rx.set(0), ry.set(0))} style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }} className="group flex h-full min-w-0 flex-col rounded-2xl border border-forest/10 bg-white p-2.5 shadow-[0_4px_16px_rgb(20_56_31/0.08)] sm:p-3">
      <div className="relative">
        <div ref={img} className="aspect-square overflow-hidden rounded-xl bg-sage">
          <img {...productImage(v)} sizes="(min-width: 1280px) 24vw, (min-width: 768px) 32vw, 46vw" width="400" height="400" loading={eager ? undefined : "lazy"} fetchPriority={first ? "high" : undefined} alt={name(v)} className="size-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-106" />
        </div>
        <p className="price-tag absolute -bottom-4 left-2 px-3 py-2 leading-none sm:left-3">
          {priced ? <><span className="text-xl font-bold tabular-nums sm:text-2xl">{rupees(v.p)}</span> <span className="text-base">/ {unit(v)}</span></> : <span className="text-base font-semibold">{t("noPrice")}</span>}
        </p>
      </div>
      <div className="flex flex-1 flex-col px-1 pt-7 pb-1 sm:px-1.5">
        <h3 className="text-lg leading-tight font-bold wrap-break-word sm:text-xl">{title}</h3>
        <p className="mt-1 mb-3 text-[0.95rem] leading-snug text-muted">{stocked ? fill(t("stockMin"), { n: min, u: unit(v) }) : t("soldOut")}</p>
        <div className="mt-auto flex flex-wrap items-center gap-2">
          <Stepper value={q} min={min} max={Math.max(min, v.s)} step={step} label={name(v)} unit={unit(v)} onChange={setQ} compact grow boxed />
          <button disabled={!priced || !stocked} onClick={() => onAdd(v, q, img.current)} aria-label={`${t("addBasket")}: ${name(v)}${inCart ? `. ${fill(t("inBasket"), { n: inCart, u: unit(v) })}` : ""}`} className={`btn btn-sm grow gap-1! rounded-xl! px-2! text-[0.95rem]! max-sm:px-1! disabled:opacity-40 ${inCart ? "text-primary! hover:bg-primary/10" : "bg-forest text-white! hover:bg-primary"}`}>
            {inCart ? <>{fill(t("addedN"), { n: inCart, u: unit(v) })}<Check size={17} aria-hidden /></> : t("addBasket")}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
export default memo(ProductCard);
