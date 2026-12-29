import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, Carrot, Download, Eye, EyeOff, IndianRupee, Languages, LayoutDashboard, LayoutGrid, LogOut, Megaphone, Menu, MessageSquare, PanelLeft, Pencil, Plus, RefreshCw, Search, Settings as Gear, ShoppingBasket, Sprout, Table2, Tags, Trash2, TrendingUp, Truck, Upload, Weight, X } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { KINDS, productImage, readPriceFile, rupees, UNITS } from "../data/products";
import { catsOf, libFind, VEG_LIB } from "../data/vegLibrary";
import { fill } from "../i18n/translations";
import { api } from "../lib/api";
import { openTab, pricesMessage } from "../lib/whatsapp";
import { BACK_URL, pathOf } from "../routes";
import { useRoute } from "../router";
import { Drawer, useToast } from "../components/ui";
import EnquiryTable, { OrderLines } from "./enquiries";
import { CARD, Field, Form, MultiSelect, NumberField, PHONE, SaveButton, Section, useA } from "./forms";
import { useNameCats } from "../hooks/useCategories";
import { useSaved } from "../hooks/useSaved";
import { OTHER, Pie, SalesChart, SLICES } from "./charts";
import DataTable, { ICON, NUM, usePages } from "./table";
import { before, PERIODS, report, series, since } from "./report";

const SMALL = "field min-h-11! px-2.5! py-1.5! text-base!";
const TABS = { sales: LayoutDashboard, orders: ShoppingBasket, farmers: Sprout, buyers: MessageSquare, veg: Carrot, cats: Tags, settings: Gear };
const KEY = { order: "orders", farmer: "farmers", buyer: "buyers" };
const amount = (n) => Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
/** Indian numbers are often typed without the country code, which WhatsApp needs. */
const waNumber = (ph) => ((d) => (d.length === 10 ? "91" + d : d.replace(/^0(?=\d{10}$)/, "91")))(ph.replace(/\D/g, ""));
const errorText = (a, e) => (["wrong", "locked", "setup", "noServer", "offline", "login", "database"].includes(e.message) ? a("e_" + e.message) : a("e_other"));

function Login({ onIn, note }) {
  const { t } = useLang();
  const a = useA();
  const [show, setShow] = useState(false), [err, setErr] = useState(note);
  const submit = async ({ username, password }) => {
    setErr("");
    try {
      await api("login", "POST", { username, password });
      await onIn();
    } catch (x) {
      setErr(errorText(a, x));
    }
  };
  return (
    <Form onSubmit={submit} className={`m-auto grid w-full max-w-md gap-5 sm:p-8 ${CARD}`}>
      <img src="/img/logo.webp" alt="" width="64" height="64" className="size-16 rounded-full object-cover" />
      <div><h1 className="display text-4xl">{t("adminT")}</h1><p className="mt-2 text-lg">{a("loginText")}</p></div>
      {err && <p role="alert" className="rounded-xl bg-danger/8 px-4 py-3 font-medium text-danger">{err}</p>}
      <Field label={a("user")} name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" required />
      <Field
        label={t("pw")} name="password" type={show ? "text" : "password"} autoComplete="current-password" enterKeyHint="go" required
        end={<button type="button" aria-pressed={show} aria-label={a("showPw")} title={a("showPw")} onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-forest">{show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}</button>}
      />
      <SaveButton>{t("login")}</SaveButton>
    </Form>
  );
}

/** How a figure compares with the same stretch of the period before. */
function Trend({ now, was, period }) {
  const a = useA();
  if (period === "all" || !(was > 0)) return null;
  const n = Math.round(((now - was) / was) * 1000) / 10, up = n >= 0;
  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5 text-[0.95rem]">
      <span className={`font-semibold ${up ? "text-[#17703a]" : "text-danger"}`}><span aria-hidden className="text-[0.7em]">{up ? "▲" : "▼"}</span><span className="sr-only">{up ? "+" : "−"}</span> {Math.abs(n)}%</span>{a("vs_" + period)}
    </p>
  );
}

function Dashboard({ data, period }) {
  const { t, lang } = useLang();
  const a = useA();
  const r = report(data.orders, since(period)), old = before(period), was = old && report(data.orders, ...old);
  const points = useMemo(() => series(data.orders, period, lang === "ta" ? "ta-IN" : "en-IN"), [data.orders, period, lang]);
  const names = new Map(data.catalog.veg.map((v) => [String(v.id), v]));
  const label = (x) => (lang === "ta" && names.get(String(x.id))?.ta) || x.n;
  const units = Object.keys(r.qty), one = units.length < 2 && (units[0] || "kg");
  const qty = units.length ? units.map((u) => `${amount(r.qty[u])} ${t("u_" + u)}`).join(" + ") : `0 ${t("u_kg")}`;
  // The best sellers of all time keep their colour whichever period is shown.
  const ever = report(data.orders).list.slice(0, SLICES.length).map((x) => x.k), top = r.list.filter((x) => x.sales > 0).slice(0, SLICES.length);
  const free = SLICES.filter((_, i) => !top.some((x) => x.k === ever[i]));
  const parts = top.map((x) => ({ name: label(x), value: x.sales, color: SLICES[ever.indexOf(x.k)] || free.shift() }));
  const rest = r.sales - top.reduce((n, x) => n + x.sales, 0);
  if (rest > 0.5) parts.push({ name: a("others"), value: rest, color: OTHER });
  const empty = <p className="grid min-h-60 place-items-center px-4 text-center text-lg">{a("noSales")}</p>;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <dl className="grid gap-4 sm:grid-cols-2 xl:col-span-3 xl:grid-cols-4">
        {[
          ["sold", IndianRupee, "#1f8a4c", rupees(Math.round(r.sales)), r.sales, was?.sales],
          ["profit", TrendingUp, "#a86400", rupees(Math.round(r.profit)), r.profit, was?.profit],
          ["qtySold", Weight, "#2a6bc0", qty, one ? r.qty[one] || 0 : 0, one ? was?.qty[one] : 0],
          ["delivered", Truck, "#7a4fc0", r.count, r.count, was?.count],
        ].map(([k, Icon, color, value, now, then]) => (
          <div key={k} className={CARD}>
            <dt className="flex items-center gap-2.5 text-lg"><span className="grid size-10 shrink-0 place-items-center rounded-lg border border-forest/15" style={{ color }}><Icon size={21} aria-hidden /></span>{a(k)}</dt>
            <dd className="mt-3 grid gap-1"><span className={`text-[1.75rem] leading-tight font-bold wrap-break-word ${now < 0 ? "text-danger" : ""}`}>{value}</span><Trend now={now} was={then} period={period} /></dd>
          </div>
        ))}
      </dl>
      <section className={`flex min-w-0 flex-col xl:col-span-2 ${CARD}`}>
        <h2 className="mb-4 text-xl font-bold">{a("overTime")}</h2>
        {r.count ? <SalesChart points={points} title={`${a("overTime")}: ${a(period)}`} money={rupees} words={{ sales: a("sold").toLowerCase(), profit: a("profit").toLowerCase() }} /> : empty}
      </section>
      <section className={`min-w-0 ${CARD}`}>
        <h2 className="mb-4 text-xl font-bold">{a("byVeg")}</h2>
        {parts.length ? <Pie parts={parts} title={`${a("byVeg")}: ${a(period)}`} money={rupees} /> : empty}
      </section>
      {r.list.length > 0 && (
        <section className={`min-w-0 xl:col-span-3 ${CARD}`}>
          <h2 className="text-xl font-bold">{a("allVeg")}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-md text-left text-forest tabular-nums">
              <thead><tr className="border-b border-forest/20">{[t("veg"), a("qty"), a("sold"), a("profit")].map((h, i) => <th key={h} scope="col" className={`py-2 font-semibold ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
              <tbody>{r.list.map((x) => (
                <tr key={x.k} className="border-b border-forest/10"><th scope="row" className="py-2.5 font-medium">{label(x)}</th><td className="text-right">{amount(x.q)} {t("u_" + x.u)}</td><td className="text-right">{rupees(x.sales)}</td><td className={`text-right font-semibold ${x.profit < 0 ? "text-danger" : ""}`}>{rupees(x.profit)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}
      <p className="text-[0.95rem] xl:col-span-3">{fill(a("profitNote"), { n: data.catalog.commission })}</p>
    </div>
  );
}

const sum = (rows) => rows.reduce((n, x) => n + (+x.q || 0) * (+x.p || 0), 0);

/** The side panel's form: the fields scroll, the buttons stay in view. */
function PanelForm({ onSubmit, close, busy, note, children }) {
  const { t } = useLang();
  const a = useA();
  return (
    <Form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="grid flex-1 content-start gap-8 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">{children}</div>
      <div className="flex flex-wrap items-center gap-2 border-t border-forest/10 bg-white px-5 py-4 sm:px-7">
        {note && <p className="w-full text-lg font-bold text-forest">{note}</p>}
        <SaveButton busy={busy} className="flex-1">{t("save")}</SaveButton><button type="button" onClick={close} className="btn btn-line rounded-xl!">{a("cancel")}</button>
      </div>
    </Form>
  );
}

function AddOrder({ data, act, close }) {
  const { t, name } = useLang();
  const a = useA();
  const priced = data.catalog.veg.filter((v) => v.p > 0);
  const next = useRef(1);
  const [rows, setRows] = useState([{ key: 0, id: priced[0]?.id, q: "" }]);
  const veg = (id) => priced.find((v) => String(v.id) === String(id));
  const set = (key, patch) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const submit = async ({ n, ph }) => (await act.run(() => api("admin/order", "POST", { n, ph, items: rows.map(({ id, q }) => ({ id, q })) }))) && close();
  return (
    <PanelForm onSubmit={submit} close={close} note={`${t("total")}: ${rupees(sum(rows.map((r) => ({ q: r.q, p: veg(r.id)?.p }))))}`}>
      <Section title={a("secCustomer")} text={a("addOrderText")}>
        <Field label={`${t("name")} (${t("optional")})`} name="n" maxLength={80} autoComplete="off" />
        <Field label={`${t("phone")} (${t("optional")})`} name="ph" type="tel" pattern={PHONE} autoComplete="off" />
      </Section>
      <Section title={a("veg")} columns={false}>
        {rows.map((r) => (
          <div key={r.key} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-start gap-2">
            <Field as="select" label={t("veg")} value={r.id} onChange={(e) => set(r.key, { id: e.target.value })}>{priced.map((v) => <option key={v.id} value={v.id}>{name(v)} – {rupees(v.p)}</option>)}</Field>
            <NumberField label={`${a("qty")} (${t("u_" + (veg(r.id)?.u || "kg"))})`} name={"q" + r.key} min="0.1" required value={r.q} onChange={(e) => set(r.key, { q: e.target.value })} />
            <button type="button" disabled={rows.length === 1} aria-label={`${a("del")}: ${veg(r.id) ? name(veg(r.id)) : ""}`} className="mt-7.5 grid size-12 place-items-center rounded-full text-danger hover:bg-danger/10 disabled:invisible" onClick={() => setRows(rows.filter((x) => x.key !== r.key))}><Trash2 size={18} aria-hidden /></button>
          </div>
        ))}
        <button type="button" className="btn btn-sm btn-line justify-self-start" onClick={() => setRows([...rows, { key: next.current++, id: priced[0]?.id, q: "" }])}><Plus size={17} aria-hidden />{a("addLine")}</button>
      </Section>
    </PanelForm>
  );
}

/** A square photo, small enough to load quickly, saved on the server. */
async function uploadPhoto(source) {
  const im = await createImageBitmap(source);
  const c = Object.assign(document.createElement("canvas"), { width: 640, height: 640 }), m = Math.min(im.width, im.height);
  c.getContext("2d").drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, 640, 640);
  return (await api("admin/photo", "POST", { data: c.toDataURL("image/jpeg", 0.85) })).img;
}
const fromDataUrl = (url) => {
  const [head, data] = url.split(",");
  return new Blob([Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0))], { type: head.slice(5).split(";")[0] });
};

/** A square picture with a button to replace it. */
function PhotoField({ src, onPhoto, setBusy }) {
  const a = useA();
  const toast = useToast();
  const photo = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      onPhoto(await uploadPhoto(file));
    } catch (x) {
      toast(x instanceof DOMException ? a("badPhoto") : errorText(a, x));
    }
    setBusy(false);
  };
  return (
    <div className="flex items-center gap-4">
      <img src={src} alt="" className="size-24 rounded-2xl object-cover" />
      <div><label className="btn btn-sm btn-line has-focus-visible:outline-3"><Upload size={17} aria-hidden />{a("changePhoto")}<input type="file" accept="image/*" className="sr-only" onChange={(e) => photo(e.target.files[0])} /></label><p className="mt-2 text-[0.95rem] leading-snug">{a("photoHint")}</p></div>
    </div>
  );
}

const sameName = (cats, en, id) => cats.some((c) => c.id !== id && [c.label, c.en].some((x) => x?.toLowerCase() === en.trim().toLowerCase()));

/** Adds a category without leaving the vegetable being edited. */
function QuickCat({ cats, act, onAdd }) {
  const a = useA();
  const id = useId();
  const [en, setEn] = useState(""), [busy, setBusy] = useState(false);
  const taken = sameName(cats, en);
  const add = async () => {
    if (!en.trim() || taken || busy) return;
    setBusy(true);
    let saved;
    if (await act.run(async () => (saved = await api("admin/cat", "PUT", { en })))) {
      onAdd(saved.cats.at(-1).id);
      setEn("");
    }
    setBusy(false);
  };
  return (
    <div className="mt-1 border-t border-forest/15 p-2 pt-3">
      <label className="label" htmlFor={id}>{a("newCat")}</label>
      <div className="flex gap-2">
        <input id={id} className="field min-w-0 flex-1" maxLength={40} autoComplete="off" value={en} aria-describedby={taken ? id + "e" : undefined} onChange={(e) => setEn(e.target.value)} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && (e.preventDefault(), add())} />
        <button type="button" onClick={add} disabled={busy} className="btn btn-line rounded-xl! disabled:opacity-60"><Plus size={18} aria-hidden />{a("add")}</button>
      </div>
      {taken && <p id={id + "e"} role="alert" className="mt-1.5 font-medium text-danger">{a("catTaken")}</p>}
    </div>
  );
}

function CatForm({ c, cats, act, close }) {
  const { t } = useLang();
  const a = useA();
  const [f, setF] = useState({ en: "", ta: "", ...c }), [busy, setBusy] = useState(false);
  const taken = sameName(cats, f.en, f.id);
  const submit = async () => !taken && (await act.run(() => api("admin/cat", "PUT", { id: f.id, en: f.en, ta: f.ta, img: f.img }))) && close();
  return (
    <PanelForm onSubmit={submit} close={close} busy={busy}>
      <Section title={t("name")}>
        <Field label={t("nEn")} name="en" autoComplete="off" maxLength={40} pattern=".*\S.*" required error={taken && a("catTaken")} value={f.en} onChange={(e) => setF({ ...f, en: e.target.value })} />
        <Field label={t("nTa")} name="ta" lang="ta" autoComplete="off" maxLength={60} value={f.ta} onChange={(e) => setF({ ...f, ta: e.target.value })} />
      </Section>
      <Section title={a("secPhoto")} text={a("catPhoto")} columns={false}>
        <PhotoField src={f.img || "/img/field-640.webp"} onPhoto={(img) => setF((x) => ({ ...x, img }))} setBusy={setBusy} />
      </Section>
    </PanelForm>
  );
}

function Categories({ cats, veg, act, edit }) {
  const a = useA();
  return (
    <>
      <p className="mb-5 max-w-[75ch]">{a("catsText")}</p>
      <ul className="grid gap-3 xl:grid-cols-2">
        {cats.map((c) => (
          <li key={c.id} className={`flex min-h-20 flex-wrap items-center gap-3 ${CARD} p-4!`}>
            <div className="min-w-40 flex-1 leading-snug"><h2 className="text-lg font-bold wrap-break-word">{c.label}</h2><p>{fill(a("catCount"), { n: veg.filter((v) => catsOf(v).includes(c.id)).length })}</p></div>
            {c.added ? (
              <>
                <button className="btn btn-sm btn-line" onClick={() => edit(c)}><Pencil size={16} aria-hidden />{a("edit")}<span className="sr-only"> {c.label}</span></button>
                <button aria-label={`${a("del")}: ${c.label}`} className="grid size-11 place-items-center rounded-full text-danger hover:bg-danger/10" onClick={() => confirm(fill(a("catDel"), { c: c.label })) && act.run(() => api("admin/cat", "DELETE", { id: c.id }))}><Trash2 size={18} aria-hidden /></button>
              </>
            ) : <span className="rounded-full bg-forest/10 px-2.5 text-sm">{a("builtIn")}</span>}
          </li>
        ))}
      </ul>
    </>
  );
}

function VegForm({ v, cats, act, close }) {
  const { t } = useLang();
  const a = useA();
  const [f, setF] = useState({ id: 0, en: "", ta: "", p: "", c: "", s: "", u: "kg", k: "tomato", on: true, ...v, cats: v ? catsOf(v) : ["daily"] });
  const [busy, setBusy] = useState(false); // while a photo uploads
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const bind = (k) => ({ name: k, value: f[k] ?? "", onChange: (e) => set({ [k]: e.target.value }) });
  const rename = (en) => {
    const x = libFind(en); // a known vegetable fills in its Tamil name, picture and category
    set(x ? { en, ta: x[1], k: x[2], cats: [x[3]] } : { en });
  };
  const submit = async () => {
    if (!f.cats.length) return document.querySelector(".drawer-form .form-error")?.scrollIntoView({ block: "center" });
    if (await act.run(() => api("admin/veg", "PUT", f))) close();
  };
  return (
    <PanelForm onSubmit={submit} close={close} busy={busy}>
      <Section title={a("secPhoto")} columns={false}>
        <PhotoField src={productImage(f).src} onPhoto={(img) => set({ img })} setBusy={setBusy} />
        {!f.img && <Field as="select" label={t("look")} inputClass="capitalize" {...bind("k")}>{KINDS.map((k) => <option key={k}>{k}</option>)}</Field>}
      </Section>
      <Section title={t("name")}>
        <Field label={t("nEn")} name="en" list="veg-names" autoComplete="off" maxLength={60} pattern=".*\S.*" required value={f.en} onChange={(e) => rename(e.target.value)} />
        <Field label={t("nTa")} lang="ta" autoComplete="off" maxLength={60} {...bind("ta")} />
        <datalist id="veg-names">{VEG_LIB.map((x) => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</datalist>
      </Section>
      <Section title={a("secPrice")}>
        <NumberField label={a("sell")} hint={a("sellHint")} {...bind("p")} />
        <NumberField label={a("buy")} hint={a("buyHint")} {...bind("c")} />
        <NumberField label={a("stock")} {...bind("s")} />
        <Field as="select" label={t("unitL")} {...bind("u")}>{UNITS.map((u) => <option key={u} value={u}>{t("u_" + u)}</option>)}</Field>
      </Section>
      <Section title={t("catL")} columns={false}>
        <MultiSelect label={a("pickCats")} options={cats} value={f.cats} onChange={(x) => set({ cats: x })} error={!f.cats.length && a("needCat")}>
          <QuickCat cats={cats} act={act} onAdd={(id) => setF((x) => ({ ...x, cats: [...x.cats, id] }))} />
        </MultiSelect>
        <label className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-sage/60 px-4 font-semibold text-forest">{a("showSite")}<input type="checkbox" role="switch" className="switch" checked={f.on !== false} onChange={(e) => set({ on: e.target.checked })} /></label>
      </Section>
    </PanelForm>
  );
}

function Vegetables({ veg, cats, act, edit, view }) {
  const { t, name, altName, unit } = useLang();
  const a = useA();
  const { shown, top, bar } = usePages(veg, [12, 24, 48], "akrAdminCards");
  const remove = (v) => confirm(fill(t("delConf"), { v: name(v) })) && act.run(() => api("admin/veg", "DELETE", { id: v.id }));
  const hidden = (v) => v.on === false && <span className="rounded-full bg-forest/10 px-2 text-sm whitespace-nowrap">{a("hidden")}</span>;
  const price = (v) => (v.p ? <strong>{rupees(v.p)} / {unit(v)}</strong> : t("noPrice"));
  const stock = (v) => `${amount(v.s)} ${unit(v)}`;
  if (view === "table") {
    return (
      <DataTable label={a("veg")} rows={veg} cols={[
        { h: t("veg"), sort: name, cell: (v) => <span className="flex items-center gap-3"><img src={productImage(v).src} alt="" width="48" height="48" loading="lazy" className="size-12 shrink-0 rounded-lg object-cover" /><span><span className="font-semibold">{name(v)}</span> {hidden(v)}<span className="block text-muted">{altName(v)}</span></span></span> },
        { h: a("cats"), cell: (v) => cats.filter((c) => catsOf(v).includes(c.id)).map((c) => c.label).join(", ") },
        { h: a("sell"), sort: (v) => v.p || 0, cell: price, c: NUM },
        { h: a("buy"), sort: (v) => v.c || 0, cell: (v) => (v.c ? rupees(v.c) : "–"), c: NUM },
        { h: a("stock"), sort: (v) => v.s || 0, cell: stock, c: NUM },
        { h: a("actions"), cell: (v) => (
          <div className="flex">
            <button className={`${ICON} hover:bg-forest/10`} onClick={() => edit(v)} title={a("edit")} aria-label={`${a("edit")}: ${name(v)}`}><Pencil size={18} aria-hidden /></button>
            <button className={`${ICON} text-danger hover:bg-danger/10`} onClick={() => remove(v)} title={a("del")} aria-label={`${a("del")}: ${name(v)}`}><Trash2 size={18} aria-hidden /></button>
          </div>
        ) },
      ]} />
    );
  }
  return (
    <div ref={top} className="grid scroll-mt-20 grid-cols-1 gap-4">
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14.5rem),1fr))] gap-4">
      {shown.map((v) => (
        <li key={v.id} className={`flex flex-col overflow-hidden p-0! ${CARD}`}>
          <img src={productImage(v).src} alt="" width="400" height="300" loading="lazy" className="aspect-4/3 w-full object-cover" />
          <div className="flex flex-1 flex-col p-4 leading-snug">
            <h2 className="text-lg font-bold wrap-break-word">{name(v)} {hidden(v)}</h2>
            <p>{altName(v)}</p>
            <p className="mt-2 text-lg text-forest">{price(v)}</p>
            <p>{a("stock")}: {stock(v)}</p>
            {v.c > 0 && <p>{a("buy")}: {rupees(v.c)}</p>}
            <div className="mt-auto flex items-center gap-2 pt-3">
              <button className="btn btn-sm btn-line flex-1 rounded-lg!" onClick={() => edit(v)}><Pencil size={16} aria-hidden />{a("edit")}<span className="sr-only"> {name(v)}</span></button>
              <button aria-label={`${a("del")}: ${name(v)}`} title={a("del")} className={`${ICON} text-danger hover:bg-danger/10`} onClick={() => remove(v)}><Trash2 size={18} aria-hidden /></button>
            </div>
          </div>
        </li>
      ))}
    </ul>
    {bar}
    </div>
  );
}

function Settings({ data, act }) {
  const { t } = useLang();
  const a = useA();
  const toast = useToast();
  const file = useRef(null);
  const { catalog: c } = data;
  const old = (() => {
    try {
      const s = JSON.parse(localStorage.getItem("akr2")); // where the earlier admin kept its list
      return s?.ph ? readPriceFile(s) : null;
    } catch {
      return null;
    }
  })();
  const submit = (d) => act.run(() => api("admin/settings", "PUT", d));
  const download = () => {
    const { c: _, ...rest } = { veg: c.veg.map(({ c: __, ...v }) => v), cats: c.cats, min: c.min, updated: c.updated, contact: c.contact };
    const url = URL.createObjectURL(new Blob([JSON.stringify(rest, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "prices.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const load = (d) => {
    if (!d) return toast(t("badFile"));
    if (!confirm(fill(a("importConf"), { n: d.veg.length }))) return;
    act.run(async () => {
      const veg = [];
      for (const v of d.veg) veg.push(v.img?.startsWith("data:") ? { ...v, img: await uploadPhoto(fromDataUrl(v.img)) } : v);
      return api("admin/catalog", "PUT", { veg, cats: d.cats });
    });
  };
  const pick = async (f) => f && load(await f.text().then((s) => readPriceFile(JSON.parse(s))).catch(() => null));
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <Form onSubmit={submit} className="grid gap-5">
        <Section title={a("secRules")} className={CARD}>
          <NumberField label={t("minQ")} hint={a("minHint")} name="min" min="1" required defaultValue={c.min} />
          <NumberField label={a("commission")} hint={a("commHint")} name="commission" max="100" required defaultValue={c.commission} />
        </Section>
        <Section title={a("secContact")} text={a("contactText")} className={CARD}>
          <Field label={t("phone")} hint={a("phoneHint")} name="phone" type="tel" pattern={PHONE} maxLength={30} required defaultValue={c.contact.phone} />
          <Field label={t("wa")} hint={a("waHint")} name="wa" type="tel" inputMode="numeric" pattern="[0-9]{11,15}" required defaultValue={c.contact.wa} />
          <Field label={t("email")} name="mail" type="email" maxLength={120} defaultValue={c.contact.mail} />
          <Field label={t("grpL")} name="grp" type="url" maxLength={200} placeholder="https://chat.whatsapp.com/…" defaultValue={c.contact.grp} />
          <Field as="textarea" rows={3} className="sm:col-span-2" label={t("addrL")} name="addr" maxLength={300} defaultValue={c.contact.addr} />
        </Section>
        <div className="sticky bottom-0 -mx-1 flex justify-end bg-linear-to-t from-white from-70% to-transparent px-1 pt-4 pb-4"><SaveButton className="max-sm:w-full sm:min-w-48" /></div>
      </Form>
      <div className="grid gap-5">
        <section className={`grid gap-3 ${CARD}`}>
          <h2 className="text-xl font-bold">{a("secFile")}</h2>
          <button className="btn btn-mint rounded-xl!" onClick={download}><Download size={18} aria-hidden />{a("export")}</button>
          <button className="btn btn-line rounded-xl!" onClick={() => file.current.click()}><Upload size={18} aria-hidden />{a("import")}</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => (pick(e.target.files[0]), (e.target.value = ""))} />
          {old && <button className="btn btn-line rounded-xl!" onClick={() => load(old)}>{a("oldDevice")}</button>}
        </section>
        <section className={CARD}><h2 className="text-xl font-bold">{t("login")}</h2><p className="mt-2 wrap-break-word">{a("pwNote")}</p></section>
      </div>
    </div>
  );
}

/** The menu: beside the page on a computer, where it can shrink to icons; in a slide-in panel on a phone. */
function Side({ tab, fresh, onOut, onPick, close, small, onSize, query, onQuery }) {
  const { t, lang, setLang } = useLang();
  const a = useA();
  const row = `relative flex min-h-11 w-full items-center gap-2.5 rounded-lg py-1.5 text-left leading-tight transition-colors ${small ? "justify-center" : "px-2.5"} ${lang === "ta" ? "text-[0.95rem]" : ""}`;
  const quiet = `${row} text-[#46564b] hover:bg-forest/5 hover:text-forest`;
  const Text = ({ children }) => <span className={small ? "sr-only" : "min-w-0 wrap-break-word"}>{children}</span>;
  const tip = (x) => (small ? x : undefined);
  const other = lang === "en" ? "தமிழ்" : "English";
  return (
    <div className={`flex min-h-full flex-col gap-4 bg-[#fafbfa] py-4 ${small ? "px-3" : "px-4"}`}>
      <div className={`flex items-center gap-2.5 ${small ? "flex-col" : ""}`}>
        <img src="/img/logo.webp" alt="" width="40" height="40" className="size-10 rounded-full object-cover" />
        {!small && <p lang="en" className="mr-auto leading-tight font-bold text-forest">AKR VEG MANDI</p>}
        {onSize && <button onClick={() => onSize(!small)} aria-expanded={!small} aria-label={a("size")} title={a("size")} className="grid size-10 shrink-0 place-items-center rounded-lg text-[#46564b] hover:bg-forest/5"><PanelLeft size={21} aria-hidden /></button>}
        {close}
      </div>
      {small ? (
        <button onClick={() => onSize(false, true)} aria-label={a("search")} title={a("search")} className={`${quiet} border border-[#7d8c81] bg-white`}><Search size={20} aria-hidden /></button>
      ) : (
        <search>
          <form onSubmit={(e) => (e.preventDefault(), onPick?.())} className="relative">
            <Search size={19} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2" />
            <input id="admin-search" type="search" name="q" enterKeyHint="search" autoComplete="off" value={query} onChange={(e) => onQuery(e.target.value)} aria-label={a("search")} placeholder={a("search")} className="field min-h-11! rounded-lg! py-1.5! pl-10!" />
          </form>
        </search>
      )}
      <nav aria-label={t("adminT")}>
        <ul className="grid grid-cols-1 gap-1">
          {Object.entries(TABS).map(([k, Icon]) => {
            const now = tab === k && !query.trim(), n = fresh(k);
            return (
              <li key={k}>
                <a href={`${pathOf("admin")}?tab=${k}`} title={tip(a(k))} onClick={() => (onQuery(""), onPick?.())} aria-current={now ? "page" : undefined} className={now ? `${row} bg-[#def3e4] font-semibold text-[#14632f]` : quiet}>
                  <Icon size={20} aria-hidden className="shrink-0" /><Text>{a(k)}</Text>
                  {n > 0 && <span className={small ? "absolute top-0 right-0 min-w-5 rounded-full bg-primary px-1 text-center text-xs leading-5 font-semibold text-white" : "ml-auto min-w-6 rounded-full bg-primary px-1.5 text-center text-sm leading-6 font-semibold text-white"}>{n}<span className="sr-only"> {a("st_new")}</span></span>}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto grid grid-cols-1 gap-1 border-t border-forest/10 pt-3">
        <button className={quiet} title={tip(other)} lang={lang === "en" ? "ta" : "en"} onClick={() => setLang(lang === "en" ? "ta" : "en")}><Languages size={20} aria-hidden className="shrink-0" /><Text>{other}</Text></button>
        {BACK_URL && <a className={quiet} title={tip(t("backSite"))} href={BACK_URL}><ArrowLeft size={20} aria-hidden className="shrink-0" /><Text>{t("backSite")}</Text></a>}
        <button className={quiet} title={tip(t("logout"))} onClick={onOut}><LogOut size={20} aria-hidden className="shrink-0" /><Text>{t("logout")}</Text></button>
      </div>
    </div>
  );
}

function Panel({ data, reload, onOut, logout }) {
  const { t } = useLang();
  const { refresh } = useStore();
  const a = useA();
  const toast = useToast();
  const wanted = new URLSearchParams(useRoute().route.search).get("tab");
  const tab = TABS[wanted] ? wanted : "sales"; // each section has its own address, e.g. /admin?tab=farmers
  const [drawer, setDrawer] = useState(null), [menu, setMenu] = useState(false);
  const [size, setSize] = useSaved("akrAdminMenu", "full"), [view, setView] = useSaved("akrAdminVeg", "grid"), small = size === "small";
  const [query, setQuery] = useState(""), [period, setPeriod] = useState("month");
  const resize = (to, search) => {
    flushSync(() => setSize(to ? "small" : "full"));
    if (search) document.getElementById("admin-search")?.focus();
  };
  const close = () => setDrawer(null);

  /** Saves, then shows the server's version. Returns whether it worked. */
  const run = async (job) => {
    try {
      await job();
    } catch (e) {
      if (e.message === "login") onOut(a("e_login"));
      else toast(errorText(a, e));
      return false;
    }
    await reload();
    refresh();
    toast(t("ok"));
    return true;
  };
  const act = { run, record: (kind, id, patch) => run(() => api("admin/record", "PATCH", { kind, id, ...patch })), remove: (kind, id) => run(() => api("admin/record", "DELETE", { kind, id })) };
  const fresh = (k) => (Array.isArray(data[k]) ? data[k].filter((x) => x.st === "new").length : 0);
  const waiting = fresh("orders") + fresh("farmers") + fresh("buyers");
  const side = { tab, fresh, onOut: logout, query, onQuery: setQuery };
  const { veg, min } = data.catalog;
  const cats = useNameCats()(data.catalog.cats);
  const list = (kind, rows = data[KEY[kind]]) => (rows.length ? <EnquiryTable kind={kind} label={a(KEY[kind])} rows={rows} act={act} edit={(o) => setDrawer({ lines: o })} waNumber={waNumber} amount={amount} /> : <p className={`${CARD} py-10 text-center text-lg`}>{a("none")}</p>);
  const vegList = (rows) => <Vegetables view={view} cats={cats} veg={rows} act={act} edit={(v) => setDrawer({ veg: v })} />;

  // Search looks through names, phones, places, messages and vegetables, in every section at once.
  const find = query.trim().toLowerCase(), digits = find.replace(/[\s+-]/g, "");
  const has = (...x) => x.some((v) => v && (String(v).toLowerCase().includes(find) || (/^\d{3,}$/.test(digits) && String(v).replace(/\D/g, "").includes(digits))));
  const found = find && [
    ["orders", data.orders.filter((o) => has(o.n, o.ph, o.shop, o.addr, ...o.items.map((x) => x.n))), (rows) => list("order", rows)],
    ["farmers", data.farmers.filter((r) => has(r.n, r.ph, r.vil, r.veg)), (rows) => list("farmer", rows)],
    ["buyers", data.buyers.filter((r) => has(r.n, r.ph, r.m)), (rows) => list("buyer", rows)],
    ["veg", veg.filter((v) => has(v.en, v.ta)), vegList],
  ].filter(([, rows]) => rows.length);

  const title = drawer && a(drawer.order ? "addOrder" : drawer.lines ? "editLines" : "cat" in drawer ? (drawer.cat ? "editCat" : "addCat") : drawer.veg ? "editVeg" : "addVeg");

  return (
    <div className={`lg:grid ${small ? "lg:grid-cols-[4.75rem_minmax(0,1fr)]" : "lg:grid-cols-[17rem_minmax(0,1fr)]"}`}>
      <div className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-forest/10 bg-[#fafbfa] lg:block"><Side {...side} small={small} onSize={resize} /></div>
      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-forest/10 bg-[#fafbfa] px-5 text-forest lg:hidden">
        <img src="/img/logo.webp" alt="" width="40" height="40" className="size-10 rounded-full object-cover" />
        <p lang="en" className="mr-auto font-bold">AKR VEG MANDI</p>
        <button onClick={() => setMenu(true)} aria-haspopup="dialog" className="flex min-h-11 items-center gap-2 rounded-lg border border-[#7d8c81] bg-white px-3 font-semibold"><Menu size={20} aria-hidden />{t("menu")}{waiting > 0 && <span className="min-w-6 rounded-full bg-primary px-1.5 text-sm leading-6 text-white">{waiting}<span className="sr-only"> {a("st_new")}</span></span>}</button>
      </header>
      <Drawer open={menu} onClose={() => setMenu(false)} label={t("menu")} className="drawer-left">
        {menu && <Side {...side} onPick={() => setMenu(false)} close={<button onClick={() => setMenu(false)} aria-label={t("close")} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-forest/5"><X size={22} aria-hidden /></button>} />}
      </Drawer>
      <main className="mx-auto w-full max-w-[96rem] px-5 py-6 lg:px-8">
        <div className="mb-6 flex min-h-11 flex-wrap items-center gap-3">
          <h1 className="mr-auto text-[2rem] leading-tight font-bold">{find ? a("results") : a(tab)}</h1>
          {find ? <button className="btn btn-line btn-sm rounded-lg!" onClick={() => setQuery("")}><X size={18} aria-hidden />{a("clear")}</button> : (
            <>
              {tab === "sales" && <select aria-label={a("period")} value={period} onChange={(e) => setPeriod(e.target.value)} className={`${SMALL} market-select w-auto! rounded-lg! pr-10!`}>{PERIODS.map((p) => <option key={p} value={p}>{a(p)}</option>)}</select>}
              {tab === "veg" && (
                <div role="group" aria-label={a("view")} className="flex gap-1 rounded-lg border border-[#7d8c81] p-0.5">
                  {[["grid", LayoutGrid], ["table", Table2]].map(([k, Icon]) => <button key={k} aria-pressed={view === k} onClick={() => setView(k)} className={`flex min-h-10 items-center gap-2 rounded-md px-3 font-semibold ${view === k ? "bg-[#def3e4] text-[#14632f]" : "text-[#46564b] hover:bg-forest/5"}`}><Icon size={18} aria-hidden />{a("v_" + k)}</button>)}
                </div>
              )}
              {tab === "veg" && <button className="btn btn-line btn-sm rounded-lg!" onClick={() => openTab("https://wa.me/?text=" + encodeURIComponent(pricesMessage(veg.filter((v) => v.p > 0 && v.on !== false), min, t("priceHd"), t("minTxt"))))}><Megaphone size={18} aria-hidden />{t("shareP")}</button>}
              {tab === "veg" && <button className="btn btn-primary btn-sm rounded-lg!" onClick={() => setDrawer({ veg: null })}><Plus size={18} aria-hidden />{a("addVeg")}</button>}
              {tab === "orders" && <button className="btn btn-primary btn-sm rounded-lg!" onClick={() => setDrawer({ order: true })}><Plus size={18} aria-hidden />{a("addOrder")}</button>}
              {tab === "cats" && <button className="btn btn-primary btn-sm rounded-lg!" onClick={() => setDrawer({ cat: null })}><Plus size={18} aria-hidden />{a("addCat")}</button>}
              {!["settings", "veg", "cats"].includes(tab) && <button className="btn btn-line btn-sm rounded-lg!" onClick={() => reload().catch((e) => (e.message === "login" ? onOut(a("e_login")) : toast(errorText(a, e))))}><RefreshCw size={17} aria-hidden />{a("refresh")}</button>}
            </>
          )}
        </div>
        {find ? (
          <div className="grid gap-8">
            <p role="status" className={found.length ? "sr-only" : `${CARD} py-10 text-center text-lg`}>{found.length ? found.reduce((n, [, rows]) => n + rows.length, 0) + " " + a("results") : a("noMatch")}</p>
            {found.map(([k, rows, show]) => <section key={k + find}><h2 className="mb-3 text-xl font-bold">{a(k)} ({rows.length})</h2>{show(rows)}</section>)}
          </div>
        ) : (
          <>
            {tab === "sales" && <Dashboard data={data} period={period} />}
            {tab === "orders" && <><p className="mb-5 max-w-[75ch]">{a("waNote")}</p>{list("order")}</>}
            {tab === "farmers" && list("farmer")}
            {tab === "buyers" && list("buyer")}
            {tab === "veg" && vegList(veg)}
            {tab === "cats" && <Categories cats={cats} veg={veg} act={act} edit={(c) => setDrawer({ cat: data.catalog.cats.find((x) => x.id === c.id) })} />}
            {tab === "settings" && <Settings key={data.catalog.updated} data={data} act={act} />}
          </>
        )}
      </main>
      <Drawer open={!!drawer} onClose={close} label={title || undefined} className="drawer-form">
        {drawer && (
          <div className="flex h-full flex-col bg-[#f8fbf8]">
            <div className="flex items-center justify-between border-b border-forest/10 bg-white px-5 py-3 sm:px-7"><h2 className="text-2xl font-bold">{title}</h2><button onClick={close} aria-label={t("close")} className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-forest/10"><X size={22} aria-hidden /></button></div>
            {drawer.order ? <AddOrder data={data} act={act} close={close} /> : drawer.lines ? <OrderLines o={drawer.lines} act={act} close={close} PanelForm={PanelForm} /> : "cat" in drawer ? <CatForm c={drawer.cat} cats={cats} act={act} close={close} /> : <VegForm v={drawer.veg} cats={cats} act={act} close={close} />}
          </div>
        )}
      </Drawer>
    </div>
  );
}

export default function AdminPanel() {
  const { t, lang, setLang } = useLang();
  const a = useA();
  const [data, setData] = useState(null);
  const [out, setOut] = useState(null); // null while checking; otherwise the message for the login form
  const load = useCallback(async () => setData(await api("admin/data")), []);
  useEffect(() => {
    load().catch((e) => setOut(e.message === "login" ? "" : errorText(a, e)));
  }, [load]);
  const leave = (note = "") => (setData(null), setOut(note));
  const logout = () => api("logout", "POST", {}).then(() => leave(), () => leave(a("e_offline")));
  return (
    <div className={`market admin on-light min-h-svh ${data ? "admin-in" : ""}`}>
      {data ? <Panel data={data} reload={load} onOut={leave} logout={logout} /> : (
        <main className="wrap flex min-h-svh flex-col gap-6 py-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {BACK_URL ? <a className="btn btn-line btn-sm" href={BACK_URL}><ArrowLeft size={18} aria-hidden />{t("backSite")}</a> : <span />}
            <button className="btn btn-line btn-sm" lang={lang === "en" ? "ta" : "en"} onClick={() => setLang(lang === "en" ? "ta" : "en")}>{lang === "en" ? "தமிழ்" : "English"}</button>
          </div>
          {out === null ? <p className="m-auto text-lg">{a("loading")}</p> : <Login onIn={load} note={out} />}
        </main>
      )}
    </div>
  );
}
