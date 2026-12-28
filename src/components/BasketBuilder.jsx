import { useMemo, useRef } from "react";
import { ArrowRight, Check, ShoppingBasket, X } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { useCart } from "../hooks/useCart";
import { useAdd } from "../hooks/useAdd";
import { useInView, useStill } from "../hooks/useMedia";
import { hasPrice, minFor, productImage, rupees, stepFor } from "../data/products";
import { fill } from "../i18n/translations";
import { newId, saveEnquiry } from "../lib/api";
import { orderMessage, waLink, waReady } from "../lib/whatsapp";
import VegetableScene from "./VegetableScene";
import { Rise, Stepper, Title, WhatsAppIcon } from "./ui";

/* Colour dot beside each line of the bill. */
const DOT = { tomato: "#d8342a", onion: "#a63a5e", potato: "#b98d4f", carrot: "#ee7d22", brinjal: "#5b2a5e", broccoli: "#2f7a3a", pepper: "#e8b120", okra: "#5f8f3a", cabbage: "#8cc872", beans: "#4c9a3f" };

export default function BasketBuilder() {
  const { t, name, unit } = useLang();
  const { visible, store } = useStore();
  const { items, count, total, set, remove, setOpen } = useCart();
  const add = useAdd();
  const still = useStill();
  const [ref, seen, running] = useInView("300px");

  // More kilos, more vegetables in the basket (up to three of each).
  const contents = useMemo(
    () => items.flatMap(({ v, q, min }) => Array.from({ length: Math.min(3, Math.max(1, Math.round(q / min))) }, (_, i) => ({ id: `${v.id}-${i}`, kind: v.k, i }))).sort((a, b) => a.i - b.i),
    [items]
  );
  const picks = visible.filter((v) => hasPrice(v) && v.s >= minFor(v, store.min));

  const tap = (v, el) => {
    const inCart = items.find((i) => i.v.id === v.id);
    add(v, inCart ? stepFor(v) * (minFor(v, store.min) > stepFor(v) ? 2 : 1) : minFor(v, store.min), el);
  };

  const orderId = useRef(null);
  const record = () => saveEnquiry("order", { id: (orderId.current ??= newId()), items: items.map(({ v, q }) => ({ id: v.id, q })) });
  const kilos = items.reduce((a, { v, q }) => a + ((v.u || "kg") === "kg" ? q : 0), 0);
  const message = () => orderMessage({ name: "-", phone: "-", items: items.map(({ v, q }) => ({ n: v.en, q, p: v.p, u: v.u || "kg" })), total });

  return (
    <section id="basket" ref={ref} className="market market-deep on-light py-12 lg:py-16">
      <div className="wrap">
        <div className="grid overflow-clip rounded-3xl bg-[#f7fbf7] shadow-[0_18px_50px_rgb(20_56_31/0.14)] lg:grid-cols-2">
          <div className="min-w-0 p-5 sm:p-8 lg:p-10">
            <Title className="text-[clamp(2.1rem,3.6vw,3.2rem)]!">{t("buildTitle")}</Title>
            <Rise as="p" className="mt-3 max-w-[44ch] text-lg">{t("buildText")}</Rise>
            <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(5.2rem,1fr))] gap-x-2 gap-y-5 lang-ta:grid-cols-[repeat(auto-fill,minmax(6.4rem,1fr))]">
              {picks.map((v, i) => {
                const on = items.some((i) => i.v.id === v.id);
                return (
                  <Rise as="li" i={i} key={v.id} className="min-w-0">
                    <button onClick={(e) => tap(v, e.currentTarget.querySelector("img"))} aria-label={`${t("addBasket")}: ${name(v)}, ${rupees(v.p)} / ${unit(v)}`} className="group w-full text-center leading-tight">
                      <span className="relative mx-auto block size-17">
                        <img src={productImage(v).src} alt="" loading="lazy" width="68" height="68" className={`size-full rounded-full border-3 border-white object-cover shadow-md ring-primary transition-all duration-300 group-hover:-translate-y-1 group-active:scale-90 ${on ? "ring-2" : "ring-0"}`} />
                        <span className="absolute -top-1 -right-3 rounded-full bg-primary px-2 py-1 text-sm leading-none font-bold text-white tabular-nums">{rupees(v.p)}</span>
                      </span>
                      <span className="mt-2 block text-[0.95rem] font-medium wrap-break-word text-forest">{name(v)}</span>
                    </button>
                  </Rise>
                );
              })}
            </ul>
            <Rise className="@container mt-7 rounded-2xl border border-forest/12 bg-white p-4 shadow-sm sm:p-6">
              {items.length ? (
                <>
                  <ul className="grid gap-1.5 @max-sm:gap-3">
                    {items.map(({ v, q, sum, min, step }) => (
                      <li key={v.id} className="grid grid-cols-[1fr_auto] items-center gap-x-2 @sm:grid-cols-[1fr_auto_4.4rem_auto]">
                        <span className="flex min-w-0 items-center gap-2.5 leading-tight font-medium text-forest"><i aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: DOT[v.k] }} />{name(v)}</span>
                        <Stepper compact boxed value={q} min={min} max={v.s} step={step} label={name(v)} onChange={(n) => set(v, n)} />
                        <span className="text-right @max-sm:pr-2 font-semibold text-forest tabular-nums">{rupees(sum)}</span>
                        <button onClick={() => remove(v.id)} aria-label={fill(t("removeV"), { v: name(v) })} className="grid size-9 place-items-center justify-self-end rounded-full hover:bg-forest/10 @max-sm:col-start-2 @max-sm:row-start-1"><X size={16} aria-hidden /></button>
                      </li>
                    ))}
                  </ul>
                  <p aria-live="polite" className="mt-4 flex items-baseline justify-between border-t border-forest/15 pt-4 text-xl font-bold text-forest"><span>{t("total")}:</span><span className="text-2xl tabular-nums">{rupees(total)}</span></p>
                  <button className="btn btn-primary mt-4 w-full rounded-xl!" onClick={() => setOpen(true)}>{t("reviewPlace")}<ArrowRight size={18} aria-hidden /></button>
                  {waReady(store.wa) && <a className="btn btn-sm mt-1 w-full text-primary! hover:underline" target="_blank" rel="noopener" onClick={record} href={waLink(store.wa, message())}><WhatsAppIcon size={18} />{t("basketWa")}</a>}
                </>
              ) : (
                <p className="py-3 text-lg">{t("buildEmpty")}</p>
              )}
            </Rise>
          </div>

          <div className="basket-stage relative min-h-[28rem] max-lg:order-first sm:min-h-[32rem]">
            <div role="img" aria-label={items.length ? fill(t("build3d"), { v: items.map((i) => name(i.v)).join(", ") }) : t("build3dEmpty")} className="absolute inset-x-0 top-0 bottom-32 lg:bottom-20">
              {seen && <VegetableScene scene="basket" contents={contents} still={still} running={running} fallback={<img src="/img/hero-tall.webp" alt="" className="size-full object-contain" />} />}
            </div>
            <div className="absolute inset-x-5 bottom-5 mx-auto max-w-sm rounded-2xl bg-white/90 p-4 shadow-lg backdrop-blur-md sm:bottom-8">
              <p className="flex items-center gap-2 font-semibold text-forest"><ShoppingBasket size={19} aria-hidden />{t("myBasket")} • {kilos || !count ? `${kilos.toLocaleString("en-IN")} ${t("u_kg")}` : `${count} ${t("items")}`}</p>
              <div aria-hidden className="my-2.5 h-1.5 overflow-hidden rounded-full bg-forest/15"><div className="h-full origin-left rounded-full bg-primary transition-transform duration-500" style={{ transform: `scaleX(${count ? 1 : 0})` }} /></div>
              <p className="flex items-center gap-1.5 text-[0.95rem] leading-snug">{fill(t(count ? "minMet" : "minHint"), { n: store.min })}{count > 0 && <Check size={17} aria-hidden className="shrink-0 text-primary" />}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
