import { createContext, useContext, useId, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { useLang } from "../context/LangContext";
import { fill } from "../i18n/translations";
import { adminText } from "./text";

/* The admin's forms: one look, and one way of checking what was typed. */
export const CARD = "rounded-xl border border-forest/15 bg-white p-5";
export const useA = () => adminText(useLang().lang);
export const PHONE = "[^0-9]*(?:[0-9][^0-9]*){10,13}"; // the server accepts 10 to 13 digits

const FormCtx = createContext({ errors: {}, busy: false });

function problem(a, el) {
  const v = el.validity;
  if (v.valid) return "";
  if (v.badInput) return a("v_num");
  if (v.valueMissing) return a("v_need");
  if (v.rangeUnderflow) return fill(a("v_min"), { n: el.min });
  if (v.rangeOverflow) return fill(a("v_max"), { n: el.max });
  return a({ tel: "v_phone", email: "v_mail", url: "v_url" }[el.type] || "v_need");
}

/**
 * Checks each field once it has been filled in and left, and all of them on save,
 * when the first one with a problem gets the focus. onSubmit receives the values.
 */
export function Form({ onSubmit, children, ...props }) {
  const a = useA();
  const [errors, setErrors] = useState({}), [busy, setBusy] = useState(false);
  const typed = useRef(new Set());
  const mark = (name, text) => setErrors((x) => ((x[name] || "") === text ? x : { ...x, [name]: text }));
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const bad = [...form.elements].filter((el) => el.name && el.willValidate && !el.validity.valid);
    setErrors(Object.fromEntries(bad.map((el) => [el.name, problem(a, el)])));
    if (bad.length) return bad[0].focus();
    setBusy(true);
    try {
      await onSubmit(Object.fromEntries(new FormData(form)));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      noValidate onSubmit={submit} {...props}
      onInput={({ target: el }) => (typed.current.add(el.name), errors[el.name] && el.validity.valid && mark(el.name, ""))}
      onBlur={({ target: el }) => el.willValidate && typed.current.has(el.name) && mark(el.name, problem(a, el))}
    >
      <FormCtx value={{ errors, busy }}>{children}</FormCtx>
    </form>
  );
}

export function Field({ label, hint, error, as: As = "input", className = "", inputClass = "", end, children, ...props }) {
  const id = useId();
  const { errors } = useContext(FormCtx);
  const err = error || errors[props.name];
  return (
    <div className={`form-field ${className}`}>
      <label className="label" htmlFor={id}>{label}{props.required && <span aria-hidden className="text-danger"> *</span>}</label>
      {hint && <p id={id + "h"} className="form-hint mb-1.5 text-[0.95rem] leading-snug">{hint}</p>}
      <div className="form-input relative">
        <As id={id} className={`field ${As === "select" ? "market-select" : ""} ${end ? "pr-12!" : ""} ${inputClass}`} aria-invalid={!!err} aria-describedby={[hint && id + "h", err && id + "e"].filter(Boolean).join(" ") || undefined} {...props}>{children}</As>
        {end}
      </div>
      {err && <p id={id + "e"} className="form-error mt-1.5 flex items-start gap-1.5 leading-snug font-medium text-danger"><CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />{err}</p>}
    </div>
  );
}

/** A dropdown list where several choices can be ticked. options: [{ id, label }]; children go below them. */
export function MultiSelect({ label, hint, error, options, value, onChange, children }) {
  const id = useId();
  const chosen = options.filter((o) => value.includes(o.id));
  return (
    <div className="form-field">
      <p id={id + "l"} className="label text-forest">{label}<span aria-hidden className="text-danger"> *</span></p>
      {hint && <p id={id + "h"} className="form-hint mb-1.5 text-[0.95rem] leading-snug">{hint}</p>}
      <button type="button" popoverTarget={id} aria-labelledby={`${id}l ${id}v`} aria-describedby={[hint && id + "h", error && id + "e"].filter(Boolean).join(" ") || undefined} className={`field market-select h-auto! min-h-12 text-left leading-snug ${error ? "border-danger! bg-[#fdf1ef]!" : ""}`}>
        <span id={id + "v"} className={chosen.length ? "" : "text-muted"}>{chosen.map((o) => o.label).join(", ") || "–"}</span>
      </button>
      <div id={id} popover="auto" role="group" aria-labelledby={id + "l"} className="pick-list">
        <div className="grid min-h-0 gap-0.5 overflow-y-auto overscroll-contain">
        {options.map((o) => (
          <label key={o.id} className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-1.5 leading-tight text-forest hover:bg-forest/5 has-checked:bg-[#e4f3e6]">
            <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />{o.label}
          </label>
        ))}
        </div>
        {children}
      </div>
      {error && <p id={id + "e"} role="alert" className="form-error mt-1.5 flex items-start gap-1.5 leading-snug font-medium text-danger"><CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />{error}</p>}
    </div>
  );
}

/** Money, weights and other amounts. */
export const NumberField = (props) => <Field type="number" min="0" step="any" inputMode="decimal" {...props} />;

/** A titled group of fields, in two columns where there is room. */
export const Section = ({ title, text, children, className = "", columns = true }) => (
  <fieldset className={`min-w-0 ${className}`}>
    <legend className="float-left w-full text-xl font-bold text-forest">{title}</legend>
    {text && <p className="clear-both pt-0.5">{text}</p>}
    <div className={`clear-both pt-4 ${columns ? "form-grid" : "grid gap-5"}`}>{children}</div>
  </fieldset>
);

export function SaveButton({ children, busy, className = "" }) {
  const a = useA();
  const form = useContext(FormCtx);
  const wait = busy || form.busy;
  return <button disabled={wait} className={`btn btn-primary rounded-xl! disabled:opacity-60 ${className}`}>{wait ? a("saving") : children || a("saveCh")}</button>;
}
