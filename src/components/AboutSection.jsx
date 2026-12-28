import { useEffect, useRef, useState } from "react";
import { ArrowUp, Calendar, CircleCheck, Clock, IndianRupee, Sparkles, Sprout, Truck, Users } from "lucide-react";
import "@fontsource/dm-serif-display/400.css";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { useInView, useStill } from "../hooks/useMedia";
import { fill } from "../i18n/translations";
import { Rise, Title } from "./ui";

const STEPS = [
  { src: "/img/story-2.webp", alt: "altFarmer", at: "76% 50%", Note: Users },
  { src: "/img/story-4.webp", alt: "altMandi", at: "38% 50%", Note: CircleCheck },
  { src: "/img/story-3.webp", alt: "altDelivery", at: "72% 50%", Note: Clock },
];
const STEP_MS = 4500;

/** The line from one step to the next: an S-curve between columns, a short drop when stacked. */
const Connector = ({ on }) => (
  <span aria-hidden="true" className={`process-link ${on ? "is-on" : ""}`}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path vectorEffect="non-scaling-stroke" d="M0 100C60 100 40 0 100 0" /></svg>
    <i /><i /><i />
  </span>
);

/** How produce gets from the farmer to a business, with the mandi's key figures. */
export default function AboutSection() {
  const { t } = useLang();
  const { store } = useStore();
  const still = useStill();
  const [view, setView] = useState("process");
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true); // walks through the steps once, until the visitor takes over
  const [stepsRef, , visible] = useInView("-25% 0px");
  const stats = useRef(null);
  const running = auto && visible && !still && view === "process";

  useEffect(() => {
    if (!running || step === STEPS.length - 1) return;
    const id = setTimeout(() => setStep(step + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [running, step]);

  const pick = (i) => {
    setAuto(false);
    setView("process");
    setStep(i);
  };
  const show = (v) => {
    setView(v);
    if (v === "impact") stats.current.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  };

  const figures = [
    [Users, "100+", "i1", t("i1up")],
    [IndianRupee, "10%+", "i2"],
    [Calendar, `${store.min} ${t("u_kg")}`, "i3"],
    [Truck, t("i4v"), "i4"],
  ];

  return (
    <section id="journey" className="process on-light py-20 lg:py-28">
      <div className="wrap">
        <Rise as="p" className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/25 bg-white px-4 py-1.5 text-sm font-bold text-forest uppercase shadow-sm"><Sparkles size={16} aria-hidden className="shrink-0 text-primary" />{t("pEyebrow")}</Rise>
        <Title className="process-title mt-5">{t("slogan")}</Title>
        <Rise as="p" i={1} className="mt-4 max-w-[60ch] text-lg text-forest lg:text-xl">{t("pBody")}</Rise>
        <Rise i={2} role="group" aria-label={t("pView")} className="mt-7 flex w-fit rounded-full border border-primary/25 bg-white/70 p-1">
          {[["process", "pProcess"], ["impact", "pImpact"]].map(([v, k]) => (
            <button key={v} aria-pressed={view === v} onClick={() => show(v)} className={`min-h-11 rounded-full px-5 font-semibold transition-colors ${view === v ? "bg-primary text-white" : "text-forest hover:bg-mint/40"}`}>{t(k)}</button>
          ))}
        </Rise>

        <ol ref={stepsRef} className="process-steps mt-10">
          {STEPS.map(({ src, alt, at, Note }, i) => {
            const n = i + 1, active = view === "process" && step === i;
            return (
              <Rise as="li" i={i * 2} key={n} onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)} className={`process-card ${active ? "is-active" : ""}`}>
                <div className="relative overflow-hidden rounded-[1rem]">
                  <img src={src} width="1200" height="571" loading="lazy" alt={t(alt)} style={{ objectPosition: at }} className="aspect-[8/5] w-full object-cover" />
                  {active && (
                    <span className="absolute top-3 left-3 rounded-lg bg-white/95 px-3 py-1.5 text-sm font-semibold text-forest shadow">
                      <span className="flex items-center gap-1.5"><Sprout size={15} aria-hidden className="text-primary" />{fill(t("pStep"), { n })}</span>
                      <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-full bg-mint/60"><span className={`block h-full origin-left bg-primary ${running ? "process-bar" : ""}`} style={{ animationDuration: `${STEP_MS}ms` }} /></span>
                    </span>
                  )}
                  <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-lg bg-white/90 px-3 py-1.5 text-sm font-medium text-forest"><Note size={16} aria-hidden className="shrink-0 text-primary" />{t(`p${n}note`)}</span>
                </div>
                <div className="px-2 pt-4 pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
                    <h3 className="text-xl leading-tight font-bold">
                      <button aria-current={active ? "step" : undefined} onClick={() => pick(i)} className="text-left after:absolute after:inset-0 after:rounded-[inherit]"><span className="font-medium text-primary">0{n} / </span>{t("p" + n)}</button>
                    </h3>
                    <span className="rounded-full bg-mint/45 px-2 py-1 text-xs font-bold text-forest uppercase">{t(`p${n}tag`)}</span>
                  </div>
                  <p className="mt-2.5 leading-snug text-forest">{t(`p${n}d`)}</p>
                </div>
                {i < 2 && <Connector on={step >= i} />}
              </Rise>
            );
          })}
        </ol>

        <ul ref={stats} className="mt-10 grid scroll-m-24 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {figures.map(([Icon, value, k, up], i) => (
            <Rise as="li" i={i} key={k} className={`process-stat ${view === "impact" ? "is-active" : ""}`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Icon size={28} strokeWidth={1.7} aria-hidden className="shrink-0 text-primary" />
                <strong className="text-3xl leading-none font-bold">{value}</strong>
                {up && <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-mint/45 px-2.5 py-1 text-sm font-medium text-forest"><ArrowUp size={14} aria-hidden />{up}</span>}
              </div>
              <h3 className="mt-3 text-lg leading-tight font-bold">{t(k)}</h3>
              <p className="mt-1.5 leading-snug text-forest">{t(k + "d")}</p>
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}
