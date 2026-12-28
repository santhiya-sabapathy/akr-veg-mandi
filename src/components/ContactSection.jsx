import { useState } from "react";
import { ArrowUpRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { useCart } from "../hooks/useCart";
import { useInView } from "../hooks/useMedia";
import { saveEnquiry } from "../lib/api";
import { contactMessage, groupReady, mapsEmbed, mapsLink, openTab, phoneOK, waLink, waReady } from "../lib/whatsapp";
import { pathOf } from "../routes";
import { Field, Rise, Title, useToast, WhatsAppIcon } from "./ui";

/** The form is for buyers only; farmers have their own on the Farmers page. */
export default function ContactSection() {
  const { t } = useLang();
  const { store } = useStore();
  const { count, setOpen } = useCart();
  const toast = useToast();
  const [mapRef, seen] = useInView("400px");
  const [m, setM] = useState({ n: "", ph: "", m: "" });
  const [err, setErr] = useState({});
  const bind = (k) => ({ value: m[k], onChange: (e) => setM({ ...m, [k]: e.target.value }), error: err[k] });

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!m.n.trim()) er.n = t("needName");
    if (!phoneOK(m.ph)) er.ph = t("badPh");
    if (!m.m.trim()) er.m = t("needMsg");
    setErr(er);
    if (Object.keys(er).length) return e.currentTarget.querySelector(`[name=${Object.keys(er)[0]}]`)?.focus();
    if (!waReady(store.wa)) return toast(t("notSet"));
    openTab(waLink(store.wa, contactMessage(m)));
    saveEnquiry("buyer", m);
    setM({ n: "", ph: "", m: "" });
    toast(t("sent"));
  };

  // Each card is one big link, so it is easy to tap on a phone.
  const ways = [
    /[1-9]/.test(store.phone) && [Phone, t("call"), store.phone, { href: "tel:" + store.phone.replace(/\s/g, "") }],
    waReady(store.wa) && [WhatsAppIcon, t("wa"), t("chatWa"), { href: waLink(store.wa), target: "_blank", rel: "noopener" }],
    store.mail && [Mail, t("email"), <>{store.mail.split("@")[0]}<wbr />@{store.mail.split("@")[1]}</>, { href: "mailto:" + store.mail }],
  ].filter(Boolean);

  return (
    <section id="contact" className="market on-light pt-28 pb-16 lg:pt-36 lg:pb-24">
      <div className="wrap">
        <div className="flex flex-col items-center text-center">
          <Rise as="p" className="chip flex items-center gap-2 text-[0.8rem]! tracking-wide"><MapPin size={15} aria-hidden className="shrink-0 text-primary" />{t("cEyebrow")}</Rise>
          <Title as="h1" className="market-title mt-4">{t("cTitle")}</Title>
          <Rise as="p" className="mt-3 max-w-[50ch] text-lg lg:text-xl">{t("cSub")}</Rise>
          <Rise i={1} className="mt-6 flex flex-wrap justify-center gap-3">
            {count > 0
              ? <button className="btn btn-primary rounded-xl!" onClick={() => setOpen(true)}><WhatsAppIcon />{t("orderWa")}</button>
              : <a className="btn btn-primary rounded-xl!" href={pathOf("products")}><WhatsAppIcon />{t("orderWa")}</a>}
            {groupReady(store.grp) && <a className="btn btn-line rounded-xl!" target="_blank" rel="noopener" href={store.grp}>{t("joinGrp")}</a>}
          </Rise>
        </div>

        <ul className="mt-10 grid gap-3 sm:gap-5 md:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] lg:mt-12">
          {ways.map(([Icon, label, value, link], i) => (
            <Rise as="li" i={i} key={label} className="min-w-0">
              <a {...link} className="group flex h-full items-center gap-4 rounded-2xl border border-forest/10 bg-white p-4 shadow-[0_4px_16px_rgb(20_56_31/0.08)] transition-[border-color,box-shadow] duration-300 hover:border-primary/50 hover:shadow-[0_10px_28px_rgb(20_56_31/0.14)] sm:p-5">
                <span className="grid size-13 shrink-0 place-items-center rounded-xl bg-[#e4f3e6] text-primary transition-colors group-hover:bg-primary group-hover:text-white"><Icon size={24} aria-hidden /></span>
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block text-[0.95rem]">{label}</span>
                  <span className="block text-lg font-semibold text-forest [overflow-wrap:anywhere]">{value}</span>
                </span>
                <ArrowUpRight size={20} aria-hidden className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 md:max-xl:hidden" />
              </a>
            </Rise>
          ))}
        </ul>

        <div className="mt-5 grid grid-cols-1 overflow-clip rounded-3xl bg-white shadow-[0_18px_50px_rgb(20_56_31/0.14)] lg:mt-6 lg:grid-cols-2">
          <Rise as="form" noValidate onSubmit={submit} className="grid content-start gap-5 p-5 sm:grid-cols-2 sm:p-8 lg:p-10">
            <h2 className="display text-[clamp(1.9rem,3vw,2.7rem)] sm:col-span-2">{t("enqTitle")}</h2>
            <Field label={t("name")} name="n" autoComplete="name" {...bind("n")} />
            <Field label={t("phone")} name="ph" type="tel" inputMode="tel" autoComplete="tel" maxLength={15} {...bind("ph")} />
            <div className="sm:col-span-2"><Field as="textarea" rows={5} label={t("msg")} name="m" {...bind("m")} /></div>
            <button className="btn btn-primary min-h-13! rounded-xl! sm:col-span-2"><WhatsAppIcon />{t("enqSend")}</button>
          </Rise>

          <div className="flex min-w-0 flex-col bg-forest text-white">
            <div ref={mapRef} className="relative min-h-72 flex-1 bg-[#dfe9e0] sm:min-h-96">
              {seen && <iframe title={t("mapTitle")} src={mapsEmbed(store.addr)} className="absolute inset-0 size-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
            </div>
            <div className="on-dark p-5 sm:p-8">
              <dl className="grid gap-5 sm:grid-cols-2">
                {[[MapPin, t("addrL"), store.addr], [Clock, t("hours"), t("hrs")]].map(([Icon, k, v]) => (
                  <div key={k} className="grid grid-cols-[1.5rem_1fr] content-start gap-x-3 leading-snug">
                    <Icon size={22} aria-hidden className="row-span-2 mt-0.5 text-lime" />
                    <dt className="text-[0.95rem] opacity-80">{k}</dt>
                    <dd className="mt-0.5 font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
              <a className="btn mt-6 w-full rounded-xl! bg-white hover:bg-[#e4f3e6]" target="_blank" rel="noopener" href={mapsLink(store.addr)}><MapPin size={19} aria-hidden />{t("openMaps")}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
