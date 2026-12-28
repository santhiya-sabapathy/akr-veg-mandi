import { useState } from "react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { saveEnquiry } from "../lib/api";
import { openTab, phoneOK, supplyMessage, waLink, waReady } from "../lib/whatsapp";
import { Field, Rise, Title, useToast, WhatsAppIcon } from "./ui";

const BLANK = { n: "", vil: "", ph: "", veg: "", q: "", ep: "" };

export default function FarmerSection() {
  const { t, lang } = useLang();
  const { visible, store } = useStore();
  const toast = useToast();
  const [f, setF] = useState(BLANK);
  const [err, setErr] = useState({});
  const bind = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }), error: err[k] });

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.n.trim()) er.n = t("needName");
    if (!phoneOK(f.ph)) er.ph = t("badPh");
    if (!(+f.q > 0)) er.q = t("needQty");
    setErr(er);
    if (Object.keys(er).length) return e.currentTarget.querySelector(`[name=${Object.keys(er)[0]}]`)?.focus();
    if (!waReady(store.wa)) return toast(t("notSet"));
    const s = { ...f, n: f.n.trim(), veg: f.veg || visible[0]?.en || "" };
    openTab(waLink(store.wa, supplyMessage(s)));
    saveEnquiry("farmer", s);
    setF(BLANK);
    toast(t("sent"));
  };

  return (
    <section id="farmer" className="on-light on-tint bg-sage py-24 lg:py-32">
      <div className="wrap grid grid-cols-1 gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Title as="h1">{t("farmerCta")}</Title>
          <Rise as="p" className="mt-6 max-w-[46ch] text-xl leading-relaxed">{t("fSub")}</Rise>
          <Rise as="ul" i={1} className="mt-8 max-w-[46ch] divide-y divide-forest/20 border-y border-forest/20 text-xl">
            {["f2", "f3"].map((k) => <li key={k} className="py-3">{t(k)}</li>)}
          </Rise>
        </div>
        <Rise as="form" i={2} noValidate onSubmit={submit} className="grid content-start gap-4 rounded-card bg-white p-6 sm:grid-cols-2 sm:p-8">
          <Field label={t("name")} name="n" autoComplete="name" {...bind("n")} />
          <Field label={t("village")} name="vil" optional {...bind("vil")} />
          <div className="sm:col-span-2"><Field label={t("phone")} name="ph" type="tel" inputMode="tel" autoComplete="tel" maxLength={15} {...bind("ph")} /></div>
          <div className="sm:col-span-2">
            <Field as="select" label={t("veg")} name="veg" {...bind("veg")}>
              {visible.map((v) => <option key={v.id} value={v.en}>{lang === "ta" ? `${v.ta} / ${v.en}` : `${v.en} / ${v.ta}`}</option>)}
            </Field>
          </div>
          <Field label={t("qty")} name="q" type="number" min="1" inputMode="numeric" {...bind("q")} />
          <Field label={t("expPrice")} name="ep" type="number" min="1" inputMode="decimal" optional {...bind("ep")} />
          <button className="btn btn-primary mt-2 sm:col-span-2"><WhatsAppIcon />{t("submit")}</button>
        </Rise>
      </div>
    </section>
  );
}
