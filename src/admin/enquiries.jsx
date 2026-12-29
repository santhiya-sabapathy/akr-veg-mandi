import { useState } from "react";
import { Pencil, Phone, Trash2 } from "lucide-react";
import { WhatsAppIcon } from "../components/ui";
import { useLang } from "../context/LangContext";
import { rupees } from "../data/products";
import { waLink } from "../lib/whatsapp";
import { NumberField, Section, useA } from "./forms";
import { profitOf } from "./report";
import DataTable, { ICON, NUM } from "./table";

const STATUS = { order: ["new", "conf", "del", "can"], farmer: ["new", "done"], buyer: ["new", "done"] };
/** WhatsApp orders, farmer enquiries or buyer enquiries. */
export default function EnquiryTable({ kind, label, rows, act, edit, waNumber, amount }) {
  const { t, lang } = useLang();
  const a = useA();
  const who = (r) => r.n || a("noName");
  const person = (r) => <><span className="font-semibold">{who(r)}</span>{[r.ph, r.vil, r.shop, r.addr].filter(Boolean).map((x, i) => <span key={i} className="block text-muted">{x}</span>)}</>;
  const part = (r, f) => <span className="inline-block whitespace-nowrap">{new Date(r.d).toLocaleString(lang === "ta" ? "ta-IN" : "en-IN", f)}</span>;
  const date = { h: a("date"), sort: (r) => +new Date(r.d), cell: (r) => <time dateTime={r.d}>{part(r, { day: "numeric", month: "short", year: "numeric" })} {part(r, { hour: "numeric", minute: "2-digit" })}</time> };
  const cols = {
    order: [
      { h: a("customer"), sort: who, cell: person },
      date,
      { h: a("items"), cell: (r) => <ul>{r.items.map((x, i) => <li key={i}>{x.n} <span className="whitespace-nowrap text-muted">{amount(x.q)} {t("u_" + x.u)} × {rupees(x.p)}</span></li>)}</ul>, c: "min-w-44" },
      { h: t("total"), sort: (r) => r.tot, cell: (r) => <strong>{rupees(r.tot)}</strong>, c: NUM },
      { h: a("profit"), sort: profitOf, cell: (r) => rupees(profitOf(r)), c: NUM },
    ],
    farmer: [
      { h: t("name"), sort: who, cell: person },
      date,
      { h: t("veg"), sort: (r) => r.veg || "", cell: (r) => r.veg || "–" },
      { h: a("qty"), sort: (r) => r.q || 0, cell: (r) => (r.q > 0 ? `${amount(r.q)} ${t("u_kg")}` : "–"), c: NUM },
      { h: a("expected"), sort: (r) => r.ep || 0, cell: (r) => (r.ep > 0 ? `${rupees(r.ep)} / ${t("u_kg")}` : "–"), c: NUM },
    ],
    buyer: [
      { h: t("name"), sort: who, cell: person },
      date,
      { h: a("message"), cell: (r) => <span className="block max-w-[60ch] whitespace-pre-line wrap-anywhere">{r.m || "–"}</span>, c: "min-w-56" },
    ],
  }[kind];
  cols.push(
    { h: t("status"), sort: (r) => STATUS[kind].indexOf(r.st), cell: (r) => <select aria-label={`${t("status")}: ${who(r)}`} className="field market-select min-h-10! w-auto! max-w-full rounded-lg! py-1! pr-9! pl-3!" value={r.st} onChange={(e) => act.record(kind, r.id, { st: e.target.value })}>{STATUS[kind].map((s) => <option key={s} value={s}>{a("st_" + s)}</option>)}</select> },
    { h: a("actions"), cell: (r) => (
      <div className="flex">
        {r.ph && <a className={`${ICON} text-primary hover:bg-primary/10`} target="_blank" rel="noopener" href={waLink(waNumber(r.ph))} title={a("reply")} aria-label={`${a("reply")}: ${who(r)}`}><WhatsAppIcon size={20} /></a>}
        {r.ph && <a className={`${ICON} hover:bg-forest/10`} href={"tel:" + r.ph.replace(/[^\d+]/g, "")} title={a("call")} aria-label={`${a("call")}: ${who(r)}`}><Phone size={18} aria-hidden /></a>}
        {kind === "order" && <button className={`${ICON} hover:bg-forest/10`} onClick={() => edit(r)} title={a("editLines")} aria-label={`${a("editLines")}: ${who(r)}`}><Pencil size={18} aria-hidden /></button>}
        <button className={`${ICON} text-danger hover:bg-danger/10`} onClick={() => confirm(a("delRec")) && act.remove(kind, r.id)} title={a("del")} aria-label={`${a("del")}: ${who(r)}`}><Trash2 size={18} aria-hidden /></button>
      </div>
    ) },
  );
  return <DataTable label={label} cols={cols} rows={rows} tint={(r) => r.st === "new"} />;
}

/** Final weights and rates, as agreed on WhatsApp. */
export function OrderLines({ o, act, close, PanelForm }) {
  const { t } = useLang();
  const a = useA();
  const [draft, setDraft] = useState(o.items);
  const change = (i, k, x) => setDraft(draft.map((l, j) => (j === i ? { ...l, [k]: x } : l)));
  const total = draft.reduce((n, x) => n + (+x.q || 0) * (+x.p || 0), 0);
  return (
    <PanelForm onSubmit={async () => (await act.record("order", o.id, { items: draft })) && close()} close={close} note={`${t("total")}: ${rupees(total)}`}>
      {draft.map((x, i) => (
        <Section key={i} title={x.n}>
          {[["q", `${a("qty")} (${t("u_" + x.u)})`], ["p", a("sell")], ["c", a("buy")]].map(([k, l]) => <NumberField key={k} label={l} name={k + i} required value={x[k]} onChange={(e) => change(i, k, e.target.value)} />)}
        </Section>
      ))}
    </PanelForm>
  );
}
