import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Download, LogOut, Megaphone, Pencil, Phone, Plus, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { CATEGORIES, KINDS, productImage, readPriceFile, rupees, UNITS } from "../data/products";
import { catsOf, libFind, VEG_LIB } from "../data/vegLibrary";
import { fill } from "../i18n/translations";
import { api } from "../lib/api";
import { openTab, pricesMessage, waLink } from "../lib/whatsapp";
import { BACK_URL, pathOf } from "../routes";
import { navigate, useRoute } from "../router";
import { Drawer, Field, useToast, WhatsAppIcon } from "../components/ui";
import { profitOf, report, since } from "./report";
import { adminText } from "./text";

const CARD = "rounded-2xl border border-forest/10 bg-white p-5 shadow-sm";
const SMALL = "field min-h-11! px-2.5! py-1.5! text-base!";
const TABS = ["sales", "orders", "farmers", "buyers", "veg", "settings"];
const STATUS = { order: ["new", "conf", "del", "can"], farmer: ["new", "done"], buyer: ["new", "done"] };
const KEY = { order: "orders", farmer: "farmers", buyer: "buyers" };
const useA = () => adminText(useLang().lang);
const useDate = () => {
  const { lang } = useLang();
  return (iso) => new Date(iso).toLocaleString(lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
};
const amount = (n) => Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
/** Indian numbers are often typed without the country code, which WhatsApp needs. */
const waNumber = (ph) => ((d) => (d.length === 10 ? "91" + d : d.replace(/^0(?=\d{10}$)/, "91")))(ph.replace(/\D/g, ""));
const errorText = (a, e) => (["wrong", "locked", "setup", "noServer", "offline", "login", "database"].includes(e.message) ? a("e_" + e.message) : a("e_other"));

function Login({ onIn, note }) {
  const { t } = useLang();
  const a = useA();
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(note);
  const submit = async (e) => {
    e.preventDefault();
    const { username, password } = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setErr("");
    try {
      await api("login", "POST", { username, password });
      await onIn();
    } catch (x) {
      setErr(errorText(a, x));
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className={`mx-auto mt-6 grid max-w-md gap-5 sm:p-8 lg:mt-16 ${CARD}`}>
      <img src="/img/logo.webp" alt="" width="64" height="64" className="size-16 rounded-full object-cover" />
      <div><h1 className="display text-4xl">{t("adminT")}</h1><p className="mt-2 text-lg">{a("loginText")}</p></div>
      <Field label={a("user")} name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      <Field label={t("pw")} name="password" type={show ? "text" : "password"} autoComplete="current-password" required error={err} />
      <label className="flex min-h-10 items-center gap-2"><input type="checkbox" className="size-4.5 accent-primary" checked={show} onChange={(e) => setShow(e.target.checked)} />{a("showPw")}</label>
      <button disabled={busy} className="btn btn-primary rounded-xl! disabled:opacity-60">{t("login")}</button>
    </form>
  );
}

function Sales({ data }) {
  const { t, lang } = useLang();
  const a = useA();
  const [period, setPeriod] = useState("month");
  const r = report(data.orders, since(period));
  const names = new Map(data.catalog.veg.map((v) => [String(v.id), v]));
  const qty = Object.entries(r.qty).map(([u, q]) => `${amount(q)} ${t("u_" + u)}`);
  const fresh = (k) => data[k].filter((x) => x.st === "new").length;
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {["day", "week", "month", "all"].map((p) => <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)} className={`btn btn-sm ${period === p ? "bg-forest text-white!" : "border border-forest/15 bg-white"}`}>{a(p)}</button>)}
        <p className="sm:ml-auto">{fill(a("waiting"), { o: fresh("orders"), f: fresh("farmers"), b: fresh("buyers") })}</p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[["qtySold", qty.length ? qty.join(" + ") : `0 ${t("u_kg")}`], ["sold", rupees(r.sales)], ["profit", rupees(r.profit)], ["delivered", r.count]].map(([k, v]) => (
          <div key={k} className={`flex flex-col gap-1 ${CARD} ${k === "profit" ? "bg-[#e4f3e6]!" : ""}`}><dt>{a(k)}</dt><dd className={`text-3xl leading-tight font-bold tabular-nums ${k === "profit" && r.profit < 0 ? "text-danger!" : ""}`}>{v}</dd></div>
        ))}
      </dl>
      <div className={CARD}>
        <h2 className="text-xl font-bold">{a("byVeg")}</h2>
        {r.list.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-md text-left text-forest tabular-nums">
              <thead><tr className="border-b-2 border-forest/20">{[t("veg"), a("qty"), a("sold"), a("profit")].map((h, i) => <th key={h} scope="col" className={`py-2 font-semibold ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
              <tbody>{r.list.map((x) => (
                <tr key={x.k} className="border-b border-forest/10"><th scope="row" className="py-2.5 font-medium">{(lang === "ta" && names.get(String(x.id))?.ta) || x.n}</th><td className="text-right">{amount(x.q)} {t("u_" + x.u)}</td><td className="text-right">{rupees(x.sales)}</td><td className={`text-right font-semibold ${x.profit < 0 ? "text-danger" : ""}`}>{rupees(x.profit)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="mt-3">{a("noSales")}</p>}
        <p className="mt-4 text-[0.95rem]">{fill(a("profitNote"), { n: data.catalog.commission })}</p>
      </div>
    </div>
  );
}

/** Buttons shared by every order and enquiry. */
function Actions({ kind, r, act, children }) {
  const a = useA();
  const { t } = useLang();
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <select aria-label={t("status")} className={`${SMALL} w-auto!`} value={r.st} onChange={(e) => act.record(kind, r.id, { st: e.target.value })}>{STATUS[kind].map((s) => <option key={s} value={s}>{a("st_" + s)}</option>)}</select>
      {r.ph && <a className="btn btn-sm btn-primary" target="_blank" rel="noopener" href={waLink(waNumber(r.ph))}><WhatsAppIcon size={18} />{a("reply")}</a>}
      {r.ph && <a className="btn btn-sm btn-line" href={"tel:" + r.ph.replace(/[^\d+]/g, "")}><Phone size={17} aria-hidden />{a("call")}</a>}
      {children}
      <button className="btn btn-sm text-danger! sm:ml-auto" onClick={() => confirm(a("delRec")) && act.remove(kind, r.id)}><Trash2 size={17} aria-hidden />{a("del")}</button>
    </div>
  );
}
const Head = ({ r, children }) => {
  const a = useA(), date = useDate();
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <h2 className="text-xl font-bold">{r.n || a("noName")}{r.st === "new" && <span className="ml-2 inline-block rounded-full bg-lime px-2.5 py-0.5 align-middle text-sm text-forest">{a("st_new")}</span>}</h2>
      <time dateTime={r.d}>{date(r.d)}</time>
      <p className="w-full">{children}</p>
    </div>
  );
};

function Order({ o, act }) {
  const { t } = useLang();
  const a = useA();
  const [draft, setDraft] = useState(null);
  const change = (i, k, x) => setDraft(draft.map((l, j) => (j === i ? { ...l, [k]: x } : l)));
  return (
    <li className={CARD}>
      <Head r={o}>{[o.shop, o.ph, o.addr].filter(Boolean).join(" · ")}</Head>
      {draft ? (
        <form onSubmit={async (e) => { e.preventDefault(); if (await act.record("order", o.id, { items: draft })) setDraft(null); }} className="mt-3 grid gap-3">
          {draft.map((x, i) => (
            <fieldset key={i} className="grid grid-cols-3 gap-2 sm:max-w-xl"><legend className="font-semibold">{x.n}</legend>
              {[["q", `${a("qty")} (${t("u_" + x.u)})`], ["p", a("sell")], ["c", a("buy")]].map(([k, l]) => <label key={k} className="text-sm">{l}<input required type="number" min="0" step="any" inputMode="decimal" className={SMALL} value={x[k]} onChange={(e) => change(i, k, e.target.value)} /></label>)}
            </fieldset>
          ))}
          <div className="flex gap-2"><button className="btn btn-sm btn-primary">{t("save")}</button><button type="button" className="btn btn-sm btn-line" onClick={() => setDraft(null)}>{a("cancel")}</button></div>
        </form>
      ) : (
        <>
          <ul className="mt-3 text-forest">{o.items.map((x, i) => <li key={i} className="flex max-w-xl justify-between gap-4 border-b border-forest/10 py-1.5"><span>{x.n} <span className="text-muted">{amount(x.q)} {t("u_" + x.u)} × {rupees(x.p)}</span></span><span className="tabular-nums">{rupees(x.q * x.p)}</span></li>)}</ul>
          <p className="mt-2 flex max-w-xl justify-between text-lg font-bold text-forest"><span>{t("total")}</span><span className="tabular-nums">{rupees(o.tot)}</span></p>
          <p className="flex max-w-xl justify-between"><span>{a("profit")}</span><span className="tabular-nums">{rupees(profitOf(o))}</span></p>
        </>
      )}
      <Actions kind="order" r={o} act={act}>{!draft && <button className="btn btn-sm btn-line" onClick={() => setDraft(o.items)}><Pencil size={16} aria-hidden />{a("editLines")}</button>}</Actions>
    </li>
  );
}

function AddOrder({ data, act, close }) {
  const { t, name } = useLang();
  const a = useA();
  const priced = data.catalog.veg.filter((v) => v.p > 0);
  const [rows, setRows] = useState([{ id: priced[0]?.id, q: "" }]);
  const set = (i, patch) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const submit = async (e) => {
    e.preventDefault();
    const { n, ph } = Object.fromEntries(new FormData(e.currentTarget));
    if (await act.run(() => api("admin/order", "POST", { n, ph, items: rows }))) close();
  };
  return (
    <form onSubmit={submit} className="grid gap-4 p-5">
      <p>{a("addOrderText")}</p>
      <Field label={t("name")} name="n" optional />
      <Field label={t("phone")} name="ph" type="tel" optional />
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[1fr_6rem_auto] items-end gap-2">
          <Field as="select" label={t("veg")} value={r.id} onChange={(e) => set(i, { id: e.target.value })}>{priced.map((v) => <option key={v.id} value={v.id}>{name(v)} – {rupees(v.p)}</option>)}</Field>
          <Field label={a("qty")} type="number" min="0.1" step="any" inputMode="decimal" required value={r.q} onChange={(e) => set(i, { q: e.target.value })} />
          <button type="button" disabled={rows.length === 1} aria-label={a("del")} className="grid size-12 place-items-center rounded-full disabled:opacity-30" onClick={() => setRows(rows.filter((_, j) => j !== i))}><X size={18} aria-hidden /></button>
        </div>
      ))}
      <button type="button" className="btn btn-sm btn-line justify-self-start" onClick={() => setRows([...rows, { id: priced[0]?.id, q: "" }])}><Plus size={17} aria-hidden />{a("addLine")}</button>
      <button className="btn btn-primary">{t("save")}</button>
    </form>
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

function VegForm({ v, act, close }) {
  const { t } = useLang();
  const a = useA();
  const toast = useToast();
  const [f, setF] = useState({ id: 0, en: "", ta: "", p: "", c: "", s: "", u: "kg", k: "tomato", on: true, ...v, cats: v ? catsOf(v) : ["daily"] });
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const bind = (k) => ({ value: f[k] ?? "", onChange: (e) => set({ [k]: e.target.value }) });
  const rename = (en) => {
    const x = libFind(en); // a known vegetable fills in its Tamil name, picture and category
    set(x ? { en, ta: x[1], k: x[2], cats: [x[3]] } : { en });
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!f.en.trim()) return setErr(a("needEn"));
    setBusy(true);
    if (await act.run(() => api("admin/veg", "PUT", f))) close();
    else setBusy(false);
  };
  const photo = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      set({ img: await uploadPhoto(file) });
    } catch (x) {
      toast(x instanceof DOMException ? a("badPhoto") : errorText(a, x));
    }
    setBusy(false);
  };
  return (
    <form noValidate onSubmit={submit} className="grid gap-4 p-5">
      <div className="flex items-center gap-4">
        <img src={productImage(f).src} alt="" className="size-20 rounded-2xl object-cover" />
        <label className="btn btn-sm btn-line has-focus-visible:outline-3">{a("changePhoto")}<input type="file" accept="image/*" className="sr-only" onChange={(e) => photo(e.target.files[0])} /></label>
      </div>
      <Field label={t("nEn")} list="veg-names" autoComplete="off" value={f.en} onChange={(e) => rename(e.target.value)} error={err} />
      <datalist id="veg-names">{VEG_LIB.map((x) => <option key={x[0]} value={x[0]}>{x[1]}</option>)}</datalist>
      <Field label={t("nTa")} {...bind("ta")} />
      <div className="grid grid-cols-2 gap-3">
        <Field label={a("sell")} type="number" min="0" step="any" inputMode="decimal" {...bind("p")} />
        <Field label={a("buy")} type="number" min="0" step="any" inputMode="decimal" {...bind("c")} />
        <p className="col-span-2 -mt-2 text-[0.95rem]">{a("buyHint")}</p>
        <Field label={a("stock")} type="number" min="0" step="any" inputMode="decimal" {...bind("s")} />
        <Field as="select" label={t("unitL")} {...bind("u")}>{UNITS.map((u) => <option key={u} value={u}>{t("u_" + u)}</option>)}</Field>
      </div>
      {!f.img && <Field as="select" label={t("look")} {...bind("k")}>{KINDS.map((k) => <option key={k}>{k}</option>)}</Field>}
      <fieldset><legend className="label">{t("catL")}</legend>
        <div className="grid grid-cols-2 gap-x-3">{CATEGORIES.map(({ id }) => <label key={id} className="flex min-h-10 items-center gap-2"><input type="checkbox" className="size-4.5 accent-primary" checked={f.cats.includes(id)} onChange={(e) => set({ cats: e.target.checked ? [...f.cats, id] : f.cats.filter((c) => c !== id) })} />{t("c_" + id)}</label>)}</div>
      </fieldset>
      <label className="flex min-h-10 items-center gap-2.5 font-semibold text-forest"><input type="checkbox" role="switch" className="switch" checked={f.on !== false} onChange={(e) => set({ on: e.target.checked })} />{a("showSite")}</label>
      <button disabled={busy} className="btn btn-primary disabled:opacity-60">{t("save")}</button>
    </form>
  );
}

function Vegetables({ data, act, edit }) {
  const { t, name, altName, unit } = useLang();
  const a = useA();
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {data.catalog.veg.map((v) => (
        <li key={v.id} className={`flex flex-wrap items-center gap-4 ${CARD} p-4!`}>
          <img src={productImage(v).src} alt="" width="64" height="64" loading="lazy" className="size-16 rounded-xl object-cover" />
          <div className="min-w-40 flex-1 leading-snug">
            <h2 className="text-lg font-bold">{name(v)} <span className="font-normal text-muted">{altName(v)}</span>{v.on === false && <span className="ml-2 rounded-full bg-forest/10 px-2 text-sm">{a("hidden")}</span>}</h2>
            <p>{v.p ? <strong>{rupees(v.p)}</strong> : t("noPrice")} / {unit(v)}{v.c ? ` · ${a("buy")}: ${v.c}` : ""}</p>
            <p>{a("stock")}: {amount(v.s)} {unit(v)}</p>
          </div>
          <button className="btn btn-sm btn-line" onClick={() => edit(v)}><Pencil size={16} aria-hidden />{a("edit")}<span className="sr-only"> {name(v)}</span></button>
          <button aria-label={`${a("del")}: ${name(v)}`} className="grid size-11 place-items-center rounded-full text-danger hover:bg-danger/10" onClick={() => confirm(fill(t("delConf"), { v: name(v) })) && act.run(() => api("admin/veg", "DELETE", { id: v.id }))}><Trash2 size={18} aria-hidden /></button>
        </li>
      ))}
    </ul>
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
  const submit = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    act.run(() => api("admin/settings", "PUT", d));
  };
  const download = () => {
    const { c: _, ...rest } = { veg: c.veg.map(({ c: __, ...v }) => v), min: c.min, updated: c.updated, contact: c.contact };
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
      return api("admin/catalog", "PUT", { veg });
    });
  };
  const pick = async (f) => f && load(await f.text().then((s) => readPriceFile(JSON.parse(s))).catch(() => null));
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <form onSubmit={submit} className={`grid gap-4 ${CARD}`}>
        <Field label={t("minQ")} name="min" type="number" min="1" defaultValue={c.min} />
        <Field label={a("commission")} name="commission" type="number" min="0" max="100" step="any" defaultValue={c.commission} />
        <Field label={t("phone")} name="phone" defaultValue={c.contact.phone} />
        <Field label={t("wa") + " (91xxxxxxxxxx)"} name="wa" defaultValue={c.contact.wa} />
        <Field label={t("grpL")} name="grp" defaultValue={c.contact.grp} />
        <Field label={t("email")} name="mail" defaultValue={c.contact.mail} />
        <Field label={t("addrL")} name="addr" defaultValue={c.contact.addr} />
        <button className="btn btn-primary">{t("save")}</button>
      </form>
      <div className={`grid gap-3 ${CARD}`}>
        <button className="btn btn-mint" onClick={download}><Download size={18} aria-hidden />{a("export")}</button>
        <button className="btn btn-line" onClick={() => file.current.click()}><Upload size={18} aria-hidden />{a("import")}</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => (pick(e.target.files[0]), (e.target.value = ""))} />
        {old && <button className="btn btn-line" onClick={() => load(old)}>{a("oldDevice")}</button>}
        <p className="mt-2">{a("pwNote")}</p>
      </div>
    </div>
  );
}

function Panel({ data, reload, onOut }) {
  const { t } = useLang();
  const { refresh } = useStore();
  const a = useA();
  const toast = useToast();
  const wanted = new URLSearchParams(useRoute().route.search).get("tab");
  const tab = TABS.includes(wanted) ? wanted : "sales"; // each section has its own address, e.g. /admin?tab=farmers
  const [drawer, setDrawer] = useState(null);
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
  const fresh = (k) => data[k]?.filter?.((x) => x.st === "new").length;
  const { veg, min } = data.catalog;
  const list = (kind, row) => (data[KEY[kind]].length ? <ul className="grid gap-3">{data[KEY[kind]].map(row)}</ul> : <p className={`${CARD} py-10 text-center text-lg`}>{a("none")}</p>);

  return (
    <>
      <nav aria-label={t("adminT")} className="mb-6 flex flex-wrap gap-2">
        {TABS.map((k) => (
          <button key={k} aria-current={tab === k ? "page" : undefined} onClick={() => navigate(`${pathOf("admin")}?tab=${k}`, { quiet: true })} className={`btn btn-sm rounded-xl! ${tab === k ? "bg-forest text-white!" : "border border-forest/15 bg-white"}`}>{a(k)}{fresh(k) > 0 && <span className="rounded-full bg-lime px-2 text-sm leading-6 text-forest">{fresh(k)}</span>}</button>
        ))}
      </nav>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="display mr-auto text-[clamp(1.9rem,4vw,2.8rem)]">{a(tab)}</h1>
        {tab === "veg" && <button className="btn btn-line btn-sm" onClick={() => openTab("https://wa.me/?text=" + encodeURIComponent(pricesMessage(veg.filter((v) => v.p > 0 && v.on !== false), min, t("priceHd"), t("minTxt"))))}><Megaphone size={18} aria-hidden />{t("shareP")}</button>}
        {tab === "veg" && <button className="btn btn-primary btn-sm" onClick={() => setDrawer({ veg: null })}><Plus size={18} aria-hidden />{a("addVeg")}</button>}
        {tab === "orders" && <button className="btn btn-primary btn-sm" onClick={() => setDrawer({ order: true })}><Plus size={18} aria-hidden />{a("addOrder")}</button>}
        {tab !== "settings" && tab !== "veg" && <button className="btn btn-line btn-sm" onClick={() => reload().catch((e) => (e.message === "login" ? onOut(a("e_login")) : toast(errorText(a, e))))}><RefreshCw size={17} aria-hidden />{a("refresh")}</button>}
      </div>
      {tab === "sales" && <Sales data={data} />}
      {tab === "orders" && <><p className="mb-4 max-w-[75ch]">{a("waNote")}</p>{list("order", (o) => <Order key={o.id} o={o} act={act} />)}</>}
      {tab === "farmers" && list("farmer", (r) => (
        <li key={r.id} className={CARD}><Head r={r}>{[r.vil, r.ph].filter(Boolean).join(" · ")}</Head><p className="mt-2 text-lg font-semibold text-forest">{r.veg} · {amount(r.q)} {t("u_kg")}{r.ep > 0 && ` · ${a("wants")} ${rupees(r.ep)} / ${t("u_kg")}`}</p><Actions kind="farmer" r={r} act={act} /></li>
      ))}
      {tab === "buyers" && list("buyer", (r) => (
        <li key={r.id} className={CARD}><Head r={r}>{r.ph}</Head><p className="mt-2 max-w-[75ch] whitespace-pre-line text-lg text-forest wrap-break-word">{r.m}</p><Actions kind="buyer" r={r} act={act} /></li>
      ))}
      {tab === "veg" && <Vegetables data={data} act={act} edit={(v) => setDrawer({ veg: v })} />}
      {tab === "settings" && <Settings key={data.catalog.updated} data={data} act={act} />}
      <Drawer open={!!drawer} onClose={close} label={drawer?.order ? a("addOrder") : a("addVeg")}>
        {drawer && (
          <div className="market min-h-full overflow-y-auto">
            <div className="flex items-center justify-between px-5 pt-4"><h2 className="text-2xl font-bold">{drawer.order ? a("addOrder") : a(drawer.veg ? "editVeg" : "addVeg")}</h2><button onClick={close} aria-label={t("close")} className="grid size-11 place-items-center rounded-full hover:bg-forest/10"><X size={22} aria-hidden /></button></div>
            {drawer.order ? <AddOrder data={data} act={act} close={close} /> : <VegForm v={drawer.veg} act={act} close={close} />}
          </div>
        )}
      </Drawer>
    </>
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
    <main className="market on-light min-h-svh py-6">
      <div className="wrap">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <p className="mr-auto flex items-center gap-2.5 font-bold text-forest"><img src="/img/logo.webp" alt="" width="40" height="40" className="size-10 rounded-full object-cover" />{t("adminT")}</p>
          <button className="btn btn-line btn-sm" lang={lang === "en" ? "ta" : "en"} onClick={() => setLang(lang === "en" ? "ta" : "en")}>{lang === "en" ? "தமிழ்" : "English"}</button>
          {BACK_URL && <a className="btn btn-line btn-sm" href={BACK_URL}><ArrowLeft size={18} aria-hidden />{t("backSite")}</a>}
          {data && <button className="btn btn-line btn-sm" onClick={logout}><LogOut size={18} aria-hidden />{t("logout")}</button>}
        </div>
        {data ? <Panel data={data} reload={load} onOut={leave} /> : out === null ? <p className="py-20 text-center text-lg">{a("loading")}</p> : <Login onIn={load} note={out} />}
      </div>
    </main>
  );
}
