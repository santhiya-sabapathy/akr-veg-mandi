import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Trash2, X } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { useCart } from "../hooks/useCart";
import { productImage, rupees } from "../data/products";
import { fill } from "../i18n/translations";
import { newId, saveEnquiry } from "../lib/api";
import { openTab, orderMessage, phoneOK, waLink, waReady } from "../lib/whatsapp";
import { pathOf } from "../routes";
import { Drawer, Field, Stepper, useToast, WhatsAppIcon } from "./ui";

export default function ShoppingBasket() {
  const { t, name, altName, altLang, unit } = useLang();
  const { store } = useStore();
  const { items, count, total, set, remove, clear, open, setOpen } = useCart();
  const toast = useToast();
  const [f, setF] = useState({ name: "", shop: "", phone: "", addr: "" });
  const [err, setErr] = useState({});
  const [sentUrl, setSentUrl] = useState(null);
  const orderId = useRef(null); // one id per basket, so sending again updates the same order
  const bind = (k) => ({ name: "o-" + k, value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }), error: err[k] });
  const close = () => setOpen(false);

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = t("needName");
    if (!phoneOK(f.phone)) er.phone = t("badPh");
    setErr(er);
    if (Object.keys(er).length) return e.currentTarget.querySelector(`[name=o-${Object.keys(er)[0]}]`)?.focus();
    if (!waReady(store.wa)) return toast(t("notSet"));
    const lines = items.map(({ v, q }) => ({ n: v.en, q, p: v.p, u: v.u || "kg" }));
    const url = waLink(store.wa, orderMessage({ name: f.name.trim(), shop: f.shop.trim(), phone: f.phone.trim(), addr: f.addr.trim(), items: lines, total }));
    openTab(url);
    orderId.current ??= newId();
    saveEnquiry("order", { id: orderId.current, n: f.name, shop: f.shop, ph: f.phone, addr: f.addr, items: items.map(({ v, q }) => ({ id: v.id, q })) });
    setSentUrl({ url });
  };

  // The basket is only emptied once the customer says the order was sent.
  const confirmSent = () => {
    orderId.current = null;
    setSentUrl(null);
    clear();
    close();
    toast(t("ok"));
  };

  return (
    <Drawer open={open} onClose={close} label={t("cart")}>
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-forest/15 px-5 py-4">
          <h2 className="text-2xl font-bold">{t("cart")}{count > 0 && <span className="font-medium text-muted"> ({count})</span>}</h2>
          <button onClick={close} aria-label={t("close")} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-forest/10"><X size={22} aria-hidden /></button>
        </div>

        {sentUrl ? (
          <div className="grid flex-1 content-center gap-3 p-7 text-center">
            <span className="mx-auto grid size-20 place-items-center rounded-full bg-mint text-forest"><WhatsAppIcon size={38} /></span>
            <h3 className="display mt-3 text-4xl">{t("sentTitle")}</h3>
            <p className="mb-4 text-xl">{t("sentText")}</p>
            <button className="btn btn-primary" onClick={confirmSent}>{t("sentYes")}</button>
            <a className="btn btn-line" href={sentUrl.url} target="_blank" rel="noopener">{t("sentAgain")}</a>
            <button className="btn" onClick={() => setSentUrl(null)}>{t("sentBack")}</button>
          </div>
        ) : !items.length ? (
          <div className="grid flex-1 content-center justify-items-center gap-6 p-7 text-center">
            <p className="text-2xl font-semibold">{t("empty")}</p>
            <a href={pathOf("products")} onClick={close} className="btn btn-primary">{t("startShop")}</a>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto overscroll-contain" data-lenis-prevent>
            <ul className="px-5">
              <AnimatePresence initial={false}>
                {items.map(({ v, q, sum, min, step }) => (
                  <motion.li key={v.id} layout="position" exit={{ opacity: 0, x: 60 }} transition={{ duration: 0.25 }} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-x-4 gap-y-2 border-b border-forest/15 py-4">
                    <img src={productImage(v).src} alt="" width="72" height="72" className="row-span-2 size-18 rounded-2xl object-cover" />
                    <p className="text-lg leading-tight font-bold">{name(v)} <span lang={altLang} className="font-normal text-muted">{altName(v)}</span><br /><span className="text-base font-medium text-muted tabular-nums">{rupees(v.p)} / {unit(v)}</span></p>
                    <button onClick={() => remove(v.id)} aria-label={fill(t("removeV"), { v: name(v) })} className="grid size-11 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"><Trash2 size={20} aria-hidden /></button>
                    <Stepper compact value={q} min={min} max={v.s} step={step} label={name(v)} onChange={(n) => set(v, n)} />
                    <strong className="text-right text-xl tabular-nums">{rupees(sum)}</strong>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <dl className="px-5 py-4 text-lg">
              <div className="flex justify-between"><dt>{t("subtotal")}</dt><dd className="tabular-nums">{rupees(total)}</dd></div>
              <div className="flex items-baseline justify-between font-bold"><dt className="text-2xl">{t("total")}</dt><dd className="text-3xl tabular-nums" aria-live="polite">{rupees(total)}</dd></div>
              <p className="mt-1 text-base text-muted">{t("delivNote")}</p>
            </dl>
            <form noValidate onSubmit={submit} className="grid gap-4 bg-sage px-5 pt-5 pb-8">
              <h3 className="text-xl font-bold">{t("checkout")}</h3>
              <Field label={t("name")} autoComplete="name" {...bind("name")} />
              <Field label={t("phone")} type="tel" inputMode="tel" autoComplete="tel" maxLength={15} {...bind("phone")} />
              <Field label={t("shop")} autoComplete="organization" optional {...bind("shop")} />
              <Field as="textarea" rows={2} label={t("addr")} autoComplete="street-address" optional {...bind("addr")} />
              <button className="btn btn-primary min-h-14! text-lg"><WhatsAppIcon size={22} />{t("sendOrder")}</button>
            </form>
          </div>
        )}
      </div>
    </Drawer>
  );
}
