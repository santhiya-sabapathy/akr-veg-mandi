import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { useLang } from "../context/LangContext";
import { pauseScroll, resumeScroll } from "../animations/scrollAnimations";
import { fill } from "../i18n/translations";

/* Toast */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null);
  const timer = useRef();
  const toast = useCallback((text) => {
    clearTimeout(timer.current);
    setMsg({ text, id: Date.now() });
    timer.current = setTimeout(() => setMsg(null), 3200);
  }, []);
  // A popover sits in the top layer, so messages stay visible over the open basket.
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (msg) el.showPopover();
  }, [msg]);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div ref={box} popover="manual" role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-auto bottom-24 m-auto w-fit max-w-[calc(100%-2rem)] overflow-visible border-0 bg-transparent p-0">
        <AnimatePresence mode="wait">
          {msg && (
            <motion.p key={msg.id} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="rounded-full bg-lime px-5 py-3 text-center font-semibold text-forest shadow-xl">
              {msg.text}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* Drawer built on the native modal dialog: focus trap, Esc and inert page for free. */
export function Drawer({ open, onClose, label, className = "", children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) {
      d.showModal();
      pauseScroll();
    } else if (!open && d.open) d.close();
    if (!open) resumeScroll();
  }, [open]);
  useEffect(() => () => resumeScroll(), []);
  const onClick = (e) => {
    // Safari has no closedby support: treat a click outside the panel as dismiss.
    if ("closedBy" in HTMLDialogElement.prototype || e.target !== ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose();
  };
  return (
    <dialog ref={ref} closedby="any" aria-label={label} className={`drawer ${className}`} onClose={onClose} onClick={onClick} data-lenis-prevent>
      {children}
    </dialog>
  );
}

/* Quantity: buttons step, typing accepts any amount the wholesale rules allow. */
export function Stepper({ value, min, max, step, label, onChange, compact = false, grow = false, boxed = false, unit }) {
  const { t } = useLang();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = (n) => {
    const v = Math.min(max, Math.max(min, Math.round(n) || min));
    setText(String(v));
    if (v !== value) onChange(v);
  };
  const b = `grid ${compact ? "size-10 max-[24rem]:w-8" : "size-11"} shrink-0 place-items-center ${boxed ? "rounded-lg" : "rounded-full"} transition-colors disabled:opacity-30 enabled:hover:bg-forest/10`;
  return (
    <div className={`inline-flex ${grow ? `min-w-0 justify-between ${boxed ? "flex-[1_1_7.8rem]" : "flex-[1_1_8.4rem]"}` : "w-fit"} items-center ${boxed ? "rounded-xl border border-forest/20 bg-white" : "rounded-full border-[1.5px] border-forest/25"}`}>
      <button type="button" className={b} disabled={value <= min} onClick={() => commit(value - step)} aria-label={fill(t("less"), { v: label })}><Minus size={18} aria-hidden /></button>
      <span className="flex min-w-0 items-center justify-center">
      <input
        type="number" inputMode="numeric" min={min} max={max} value={text} aria-label={fill(t("qtyOf"), { v: label })}
        className={`shrink bg-transparent font-bold tabular-nums outline-offset-0 ${unit ? "field-sizing-content w-auto min-w-6 max-w-14 text-right" : boxed ? "w-10 min-w-8 text-center" : "w-12 min-w-8 text-center"}`}
        onChange={(e) => setText(e.target.value)} onBlur={() => commit(+text)} onKeyDown={(e) => e.key === "Enter" && commit(+text)}
      />
      {unit && <span aria-hidden className="ml-1 font-semibold text-forest max-sm:lang-ta:hidden">{unit}</span>}
      </span>
      <button type="button" className={b} disabled={value + step > max} onClick={() => commit(value + step)} aria-label={fill(t("more"), { v: label })}><Plus size={18} aria-hidden /></button>
    </div>
  );
}

export function Field({ label, optional, error, as: As = "input", children, ...props }) {
  const { t } = useLang();
  const id = useId();
  return (
    <div>
      <label className="label" htmlFor={id}>{label}{optional && <span className="font-normal opacity-70"> ({t("optional")})</span>}</label>
      <As id={id} className="field" aria-invalid={!!error} aria-describedby={error ? id + "e" : undefined} {...props}>{children}</As>
      {error && <p id={id + "e"} className="mt-1 font-medium text-danger">{error}</p>}
    </div>
  );
}

/* Entrance used by grids. `i` staggers within a row. */
export function Rise({ i = 0, as = "div", children, ...p }) {
  const M = useMemo(() => motion[as], [as]);
  return (
    <M initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -40px" }} transition={{ duration: 0.6, delay: (i % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }} {...p}>
      {children}
    </M>
  );
}

/* Headline whose lines slide up from behind an edge. */
export function Title({ children, className = "", as: As = "h2" }) {
  return (
    <As className={`display h2 ${className}`}>
      <motion.span className="block" initial={{ clipPath: "inset(0 0 100% 0)", y: "0.5em" }} whileInView={{ clipPath: "inset(-15% -5% -25% -5%)", y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </motion.span>
    </As>
  );
}

export const WhatsAppIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.300-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.200-.3.200-.5.100-1.500-.7-2.400-1.300-3.400-3-.3-.4.300-.4.700-1.300.1-.2 0-.3 0-.500l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.100-.7.300-.2.300-.9.900-.9 2.200s1 2.600 1.100 2.700c.1.200 1.900 2.900 4.600 4 1.700.7 2.300.8 3.200.7.500-.1 1.500-.6 1.700-1.200.2-.6.200-1.100.2-1.200-.1-.1-.3-.2-.500-.3Z" />
  </svg>
);

/** A copy of the product photo arcs into the basket icon. */
export function flyToBasket(from, src) {
  const to = document.querySelector("[data-basket-target]");
  if (!from || !to || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), s = 72;
  const el = Object.assign(document.createElement("img"), { src, alt: "" });
  Object.assign(el.style, { position: "fixed", left: 0, top: 0, width: s + "px", height: s + "px", objectFit: "cover", borderRadius: "50%", zIndex: 70, pointerEvents: "none", boxShadow: "0 10px 24px #263f3055" });
  document.body.append(el);
  const x0 = a.left + a.width / 2 - s / 2, y0 = a.top + a.height / 2 - s / 2, x1 = b.left + b.width / 2 - s / 2, y1 = b.top + b.height / 2 - s / 2;
  const at = (x, y, k) => `translate(${x}px, ${y}px) scale(${k})`;
  const anim = el.animate(
    [{ transform: at(x0, y0, 1) }, { transform: at((x0 + x1) / 2, Math.min(y0, y1) + Math.abs(y0 - y1) * 0.12, 0.9), offset: 0.5 }, { transform: at(x1, y1, 0.2), opacity: 0.6 }],
    { duration: 750, easing: "cubic-bezier(.45,.05,.35,1)" }
  );
  anim.onfinish = anim.oncancel = () => el.remove();
}
