import { motion } from "motion/react";

/*
 * Line drawings behind the footer, and the basket mark of its logo.
 * Every shape is filled with the footer colour so that the ones in front hide
 * the ones behind; the whole drawing is then faded as one.
 */
const line = { fill: "var(--color-mint)", stroke: "var(--color-primary)", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" };
const at = (x, y, s = 1, r = 0) => ({ transform: `translate(${x} ${y}) rotate(${r}) scale(${s})` });

/** Grows upwards from its stalk at 0,0. */
const Leaf = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <path d="M0 0C-20-14-22-44 0-70 22-44 20-14 0 0Z" />
    <path fill="none" d="M0 10V-60M0-12l-11-10M0-12l11-10M0-26l-13-11M0-26l13-11M0-40l-9-9M0-40l9-9" />
  </g>
);

const Sprig = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <path fill="none" d="M0 20C4-30-4-70 0-118" />
    <Leaf x={0} y={-108} s={0.6} />
    {[[-78, 0.52], [-46, 0.6], [-12, 0.66]].map(([y, s]) => <g key={y}><Leaf x={0} y={y} s={s} r={-58} /><Leaf x={0} y={y} s={s} r={58} /></g>)}
  </g>
);

const Tomato = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <path d="M0-27C14-36 38-28 38-2 38 24 20 36 0 36S-38 24-38-2C-38-28-14-36 0-27Z" />
    <path fill="none" d="M-28 4c1 10 6 17 13 21M28-10c3 9 1 20-5 27M18 24c-3 2-6 4-9 4" />
    <path d="M0-25C-7-31-15-31-22-25-15-24-12-21-11-13-7-17-4-19 0-19 3-14 5-10 10-7 11-14 12-18 23-19 17-27 9-30 0-25Z" />
    <path fill="none" d="M0-25C-1-33 2-38 7-42" />
  </g>
);

const TomatoHalf = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <circle r="44" /><circle r="37" />
    {[0, 72, 144, 216, 288].map((r) => (
      <g key={r} transform={`rotate(${r})`}>
        <path d="M0-10C-14-14-19-24-13-31-5-35 5-35 13-31 19-24 14-14 0-10Z" />
        <path fill="none" d="M-8-25l1 3M0-28v3M8-25l-1 3M-4-19l1 2M4-19l-1 2" />
      </g>
    ))}
  </g>
);

const Brinjal = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <path d="M52-20C28-22 6-6-20-4-52-2-70 14-64 32-56 52-16 50 16 36 44 24 66 6 66-8Z" />
    <path fill="none" d="M-52 28c8 10 26 9 44 4M-44 12c10-6 22-6 34-9M20 24c10-5 18-10 24-16" />
    <path d="M44-24C54-34 70-32 76-20 82-8 76 6 66 10 66 2 62 0 54 2 58-6 54-10 44-10 48-14 48-18 44-24Z" />
    <path d="M73-25c5-7 11-10 18-11l3 7c-7 1-12 4-16 10Z" />
  </g>
);

const Lettuce = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <path d="M-8 50C-14 30-32 24-34 8-46 2-42-12-36-16-44-28-34-40-26-40-26-54-10-60-2-54 8-62 24-54 24-42 36-40 40-26 34-18 44-10 42 4 32 8 30 26 14 32 10 50Z" />
    <path fill="none" d="M-4 50C-4 20-6-10-2-44M4 50C6 20 6-10 2-44M-4 20C-14 14-22 8-26-2M-5 0C-14-6-20-14-24-24M-4-18c-6-4-10-10-12-18M5 20C14 14 22 8 25-2M5 0c8-6 14-12 18-22M4-18c6-4 9-10 11-16" />
  </g>
);

const Parsley = (p) => {
  const frond = "M0 0C-6-8-20-4-24-14-34-16-32-28-26-30-32-40-20-46-14-42-16-54-4-60 0-66 4-60 16-54 14-42 20-46 32-40 26-30 32-28 34-16 24-14 20-4 6-8 0 0Z";
  return (
    <g {...at(p.x, p.y, p.s, p.r)}>
      <path fill="none" d="M0 90C6 50-4 20 0-10M2 56C-14 44-26 38-36 32M2 40C16 28 26 22 36 14" />
      {[[-34, 34, -58, 0.8], [34, 16, 52, 0.8], [0, 0, 0, 1]].map(([x, y, r, s]) => (
        <g key={x} {...at(x, y, s, r)}><path d={frond} /><path fill="none" d="M0 0V-52M0-14l-16-8M0-14l16-8M0-30l-10-7M0-30l10-7" /></g>
      ))}
    </g>
  );
};

const Carrot = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <path fill="none" d="M0-32C-4-46-12-52-18-56M0-32C0-48 2-56 0-66M0-32C5-44 12-50 20-54" />
    <path d="M-14-26C-8-36 8-36 14-26 16-4 8 30 0 50-8 30-16-4-14-26Z" />
    <path fill="none" d="M-13-14h9M13-6H5M-10 6h7M8 16H3" />
  </g>
);

const Pepper = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <path d="M0-24C12-36 38-30 38-4 38 22 26 40 14 38 8 44-6 44-12 38-26 40-38 22-38-4-38-30-12-36 0-24Z" />
    <path fill="none" d="M-10-22C-20-6-18 20-12 38M10-22C20-6 20 20 14 38" />
    <path d="M-14-27C-6-20 6-20 14-27 8-32 5-34 5-46h-9C-4-36-7-32-14-27Z" />
  </g>
);

const weave = Array.from({ length: 13 }, (_, i) => i);
const Basket = (p) => (
  <g {...at(p.x, p.y, p.s, p.r)}>
    <path fill="none" d="M-118 0C-112-150 112-150 118 0M-106 0C-100-134 100-134 106 0" />
    <Leaf x={-70} y={-10} s={0.9} r={-28} /><Leaf x={78} y={-12} s={0.9} r={30} />
    <Carrot x={10} y={-34} r={200} s={0.9} />
    <Tomato x={-58} y={-22} s={0.95} /><Pepper x={56} y={-24} s={0.95} />
    <Tomato x={-4} y={-14} s={0.85} /><Brinjal x={30} y={-14} s={0.55} />
    <path d="M-116 8C-108 60-98 100-86 132H86C98 100 108 60 116 8Z" />
    {[34, 58, 82, 106].map((y, row) => {
      const w = 111 - row * 7.5, step = (2 * w) / 12;
      return <path key={y} fill="none" d={`M${-w} ${y}` + weave.slice(1).map((i) => `q${step / 2} ${(i + row) % 2 ? 9 : -9} ${step} 0`).join("")} />;
    })}
    {weave.slice(1, 12).map((i) => <path key={i} fill="none" d={`M${(i - 6) * 18.5} 18L${(i - 6) * 14} 132`} />)}
    <rect x="-124" y="-4" width="248" height="20" rx="10" />
    <path fill="none" d={weave.map((i) => `M${-108 + i * 18} 14l8-16`).join("")} />
  </g>
);

const grow = (x) => ({ initial: { opacity: 0, x, y: 24 }, whileInView: { opacity: 1, x: 0, y: 0 }, viewport: { once: true }, transition: { duration: 1.4, ease: [0.22, 1, 0.36, 1] } });

export function FooterArt() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30">
      <motion.svg {...line} {...grow(60)} viewBox="0 0 380 400" className="absolute top-0 right-0 w-44 sm:w-60 xl:w-[23.75rem]">
        <Sprig x={18} y={62} s={0.72} r={52} />
        <Tomato x={122} y={36} s={0.52} />
        <Lettuce x={186} y={46} s={0.95} r={14} />
        <Lettuce x={352} y={28} s={1.15} r={-24} />
        <path fill="none" d="M286 0C288 26 280 44 268 62M284 26C296 36 306 44 314 58M282 40C284 60 288 74 290 92" />
        <Tomato x={286} y={36} s={0.6} /><Tomato x={266} y={76} s={0.62} /><Tomato x={318} y={74} s={0.66} /><Tomato x={290} y={100} s={0.6} />
        <Brinjal x={330} y={142} s={0.85} r={-8} />
        <TomatoHalf x={358} y={220} />
        <Leaf x={266} y={262} s={0.8} r={24} /><Leaf x={262} y={226} s={0.45} r={-40} />
        <Parsley x={346} y={326} s={0.8} r={-10} />
      </motion.svg>
      <motion.svg {...line} {...grow(-60)} viewBox="0 0 410 330" className="absolute bottom-0 left-0 w-60 sm:w-80 xl:w-[25.6rem]">
        <Sprig x={24} y={96} s={0.72} r={16} />
        <Leaf x={78} y={92} s={0.95} r={42} />
        <Tomato x={28} y={122} s={0.85} />
        <Basket x={84} y={222} s={0.92} r={4} />
        <Leaf x={218} y={268} s={0.95} r={28} />
        <Pepper x={268} y={304} s={0.85} r={10} /><Tomato x={212} y={310} s={0.75} />
        <Tomato x={284} y={254} s={0.24} />
        <Carrot x={330} y={306} s={0.8} r={-70} />
        <Parsley x={384} y={302} s={0.55} r={24} />
      </motion.svg>
    </div>
  );
}

export const BasketMark = (props) => (
  <svg viewBox="0 0 72 70" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M12 32C12 14 22 3 36 3c10 0 17 5 21 12" />
    <path d="M44 32C42 21 50 12 67 11c1 13-7 21-23 21Zm0 0 13-12M42 32c1-9-3-14-13-15 0 9 4 15 13 15Zm0 0-7-9" />
    <rect x="2" y="32" width="68" height="8" rx="4" />
    <path d="M6 40c1 12 4 20 8 24 2 2 4 3 7 3h30c3 0 5-1 7-3 4-4 7-12 8-24" />
    <path strokeWidth="2.4" d="M9 50l10-10M13 62l22-22M25 67l27-27M42 67l22-22M63 50 53 40M59 62 37 40M47 67 20 40M30 67 8 45" />
  </svg>
);
