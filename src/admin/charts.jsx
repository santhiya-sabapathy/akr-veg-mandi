import { useEffect, useRef, useState } from "react";

/* The dashboard's two charts, drawn as SVG. Colours checked for colour-blind readers. */
export const SLICES = ["#a3c644", "#1f8a4c", "#eda100", "#2a78d6"];
export const OTHER = "#9aa79d";
const LINE = "#1f8a4c";

/** ₹ in the short form used here: 12.5K, 3.2L (lakh), 1.1Cr (crore). */
export const short = (n) => {
  const [d, s] = Math.abs(n) >= 1e7 ? [1e7, "Cr"] : Math.abs(n) >= 1e5 ? [1e5, "L"] : Math.abs(n) >= 1e4 ? [1e3, "K"] : [1, ""];
  return "₹" + (n / d).toLocaleString("en-IN", { maximumFractionDigits: s ? 1 : 0 }) + s;
};
/** Round steps for the left axis, from 0 to just above the highest value. */
export function ticks(max) {
  if (!(max > 0)) return [0];
  const raw = max / 4, size = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((x) => x * size).find((x) => x >= raw));
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

const Tip = ({ x, y, width, children }) => (
  <div role="status" className="pointer-events-none absolute z-10 rounded-lg border border-forest/15 bg-white px-3 py-2 text-[0.95rem] leading-snug whitespace-nowrap shadow-lg" style={{ left: x, top: y, transform: `translate(${x > width / 2 ? "calc(-100% - 12px)" : "12px"}, -50%)` }}>{children}</div>
);

/** points: [{ label, full, sales, profit }]; sales is null for days still to come. */
export function SalesChart({ points, title, money, words }) {
  const box = useRef(null);
  const [[width, H], setSize] = useState([0, 0]), [at, setAt] = useState(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setSize([Math.round(e.contentRect.width), Math.round(e.contentRect.height)]));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => setAt(null), [points]);
  const L = 58, R = 14, T = 12, B = 32;
  const known = points.filter((p) => p.sales !== null), last = known.length - 1;
  const steps = ticks(Math.max(...known.map((p) => p.sales))), top = steps.at(-1) || 1;
  const X = (i) => (points.length < 2 ? (L + width - R) / 2 : L + ((width - L - R) * i) / (points.length - 1));
  const Y = (v) => H - B - ((H - B - T) * v) / top;
  const line = known.map((p, i) => `${i ? "L" : "M"}${X(i)} ${Y(p.sales)}`).join("");
  const room = Math.max(...points.map((p) => p.label.length)) * 8.5 + 18;
  const every = Math.max(1, Math.ceil((room * points.length) / Math.max(1, width - L - R)));
  const near = (e) => {
    const x = e.clientX - box.current.getBoundingClientRect().left;
    setAt(Math.min(last, Math.max(0, Math.round(((x - L) / (width - L - R)) * (points.length - 1)) || 0)));
  };
  const keys = (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    setAt(Math.min(last, Math.max(0, (at ?? last) + move)));
  };
  const p = at === null ? null : known[at];
  return (
    <div ref={box} className="relative min-h-72 flex-1">
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label={title} tabIndex={0} className="absolute inset-0 touch-pan-y rounded-lg" onPointerMove={near} onPointerDown={near} onPointerLeave={() => setAt(null)} onFocus={(e) => e.target.matches(":focus-visible") && setAt(last)} onBlur={() => setAt(null)} onKeyDown={keys}>
          <defs><linearGradient id="sales-wash" x1="0" y1="0" x2="0" y2="1"><stop stopColor={LINE} stopOpacity="0.2" /><stop offset="1" stopColor={LINE} stopOpacity="0.02" /></linearGradient></defs>
          {steps.map((v) => <g key={v}><path d={`M${L} ${Y(v)}H${width - R}`} stroke="#dfe5e0" /><text x={L - 10} y={Y(v) + 4.5} textAnchor="end" fontSize="13.5" fill="#55655a">{short(v)}</text></g>)}
          {points.map((x, i) => i % every === 0 && <text key={i} x={X(i)} y={H - 8} textAnchor={i && i === points.length - 1 ? "end" : "middle"} dx={i && i === points.length - 1 ? R : 0} fontSize="13.5" fill="#55655a">{x.label}</text>)}
          <path d={`${line}L${X(last)} ${Y(0)}L${X(0)} ${Y(0)}Z`} fill="url(#sales-wash)" />
          <path d={line} fill="none" stroke={LINE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {p && <path d={`M${X(at)} ${T}V${H - B}`} stroke="#8a988e" />}
          <circle cx={X(p ? at : last)} cy={Y((p || known[last]).sales)} r="5" fill={LINE} stroke="#fff" strokeWidth="2" />
        </svg>
      )}
      {p && <Tip x={X(at)} y={Math.max(48, Y(p.sales))} width={width}><p>{p.full}</p><p><strong className="text-base">{money(p.sales)}</strong> {words.sales}</p><p><strong>{money(p.profit)}</strong> {words.profit}</p></Tip>}
      <table className="sr-only"><caption>{title}</caption><tbody>{known.map((x) => <tr key={x.full}><th scope="row">{x.full}</th><td>{money(x.sales)}</td><td>{money(x.profit)}</td></tr>)}</tbody></table>
    </div>
  );
}

/** parts: [{ name, value, color }], largest first; the list below carries the names and shares. */
export function Pie({ parts, title, money }) {
  const [on, setOn] = useState(null);
  const total = parts.reduce((n, p) => n + p.value, 0), share = (p) => `${Math.round((p.value / total) * 100)}%`;
  let turn = 0;
  const point = (f) => [100 + 96 * Math.sin(f * 2 * Math.PI), 100 - 96 * Math.cos(f * 2 * Math.PI)];
  return (
    <>
      <svg viewBox="0 0 200 200" role="img" aria-label={title} className="mx-auto block w-full max-w-52">
        {parts.map((p, i) => {
          const from = turn, size = p.value / total;
          turn += size;
          const props = { fill: p.color, stroke: "#fff", strokeWidth: 2, strokeLinejoin: "round", opacity: on === null || on === i ? 1 : 0.45, onPointerEnter: () => setOn(i), onPointerLeave: () => setOn(null) };
          if (parts.length === 1) return <circle key={i} cx="100" cy="100" r="96" {...props} />;
          return <path key={i} d={`M100 100L${point(from)}A96 96 0 ${size > 0.5 ? 1 : 0} 1 ${point(turn)}Z`} {...props} />;
        })}
      </svg>
      <ul className="mt-5 grid gap-1 text-forest">
        {parts.map((p, i) => (
          <li key={p.name} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)} className={`flex items-center gap-2.5 rounded-lg px-2 py-1 ${on === i ? "bg-forest/5" : ""}`}>
            <span className="size-3.5 shrink-0 rounded" style={{ background: p.color }} /><span className="mr-auto min-w-0 leading-tight wrap-break-word">{p.name}</span><span className="text-muted">{money(p.value)}</span><strong className="w-11 text-right tabular-nums">{share(p)}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}
