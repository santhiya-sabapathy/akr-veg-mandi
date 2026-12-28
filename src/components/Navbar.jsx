import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Menu, ShoppingBasket as BasketIcon, X } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useCart } from "../hooks/useCart";
import { MENU, pathOf } from "../routes";
import { useRoute } from "../router";
import { Drawer } from "./ui";

function LangSwitch() {
  const { lang, setLang, t } = useLang();
  const other = lang === "en" ? "ta" : "en";
  return (
    <>
    <button lang={other} onClick={() => setLang(other)} className="min-h-11 rounded-full border border-forest/30 px-3.5 text-[0.95rem] leading-none font-semibold sm:hidden">{other === "ta" ? "தமிழ்" : "English"}</button>
    <div role="group" aria-label={t("langLabel")} className="hidden sm:flex rounded-full border border-forest/30 p-0.5">
      {[["en", "English", "EN"], ["ta", "தமிழ்", "தமிழ்"]].map(([l, full, short]) => (
        <button key={l} lang={l} aria-pressed={lang === l} aria-label={full} onClick={() => setLang(l)} className={`min-h-10 rounded-full px-3 text-[0.95rem] leading-none font-semibold transition-colors ${lang === l ? "bg-primary text-white" : "hover:text-primary"}`}>
          <span className="max-xl:hidden">{full}</span><span className="xl:hidden">{short}</span>
        </button>
      ))}
    </div>
    </>
  );
}

export default function Navbar() {
  const { t } = useLang();
  const { count, setOpen } = useCart();
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState(false);
  const here = useRoute().route.id;

  useEffect(() => {
    const on = () => setSolid(scrollY > 40);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  return (
    <header className={`site-header fixed inset-x-0 top-0 z-50 text-forest transition-[background-color] duration-300 ${solid ? "glass" : ""}`}>
      <div className="wrap flex h-18 items-center gap-2 sm:gap-3">
        <a href={pathOf("home")} className="mr-auto flex items-center gap-2.5 whitespace-nowrap">
          <img src="/img/logo.webp" alt="" width="44" height="44" className="size-11 rounded-full object-cover" />
          <span className="text-[1.05rem] leading-none font-bold tracking-tight max-sm:w-20 max-sm:whitespace-normal max-[23rem]:hidden" lang="en">AKR VEG MANDI</span>
        </a>
        <nav aria-label="Main" className="hidden nav:block">
          <ul className="flex">
            {MENU.map(({ id, path, nav }) => (
              <li key={id}>
                <a href={path} aria-current={here === id ? "page" : undefined} className={`relative block px-2.5 py-3 text-base leading-none font-medium whitespace-nowrap transition-colors hover:text-primary xl:px-3 ${here === id ? "text-primary underline decoration-2 underline-offset-8" : ""}`}>{t(nav)}</a>
              </li>
            ))}
          </ul>
        </nav>
        <LangSwitch />
        <button data-basket-target onClick={() => setOpen(true)} aria-label={`${t("basket")} (${count})`} className="relative grid size-11 shrink-0 place-items-center rounded-full bg-primary text-white transition-transform active:scale-90">
          <motion.span key={count} initial={count ? { scale: 1.5, rotate: -14 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 12 }}><BasketIcon size={22} aria-hidden /></motion.span>
          {count > 0 && <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-lime px-1 text-sm leading-none font-bold text-forest">{count}</span>}
        </button>
        <button onClick={() => setMenu(true)} aria-label={t("menu")} aria-haspopup="dialog" className="grid size-11 shrink-0 place-items-center rounded-full border border-forest/30 nav:hidden"><Menu size={22} aria-hidden /></button>
      </div>
      <Drawer open={menu} onClose={() => setMenu(false)} label={t("menu")} className="menu">
        <div className="flex h-18 items-center justify-end px-5">
          <button onClick={() => setMenu(false)} aria-label={t("close")} className="grid size-11 place-items-center rounded-full border border-forest/30"><X size={22} aria-hidden /></button>
        </div>
        <nav aria-label={t("menu")} className="px-7 pb-10">
          <ul>
            {MENU.map(({ id, path, nav }) => (
              <li key={id}><a href={path} aria-current={here === id ? "page" : undefined} onClick={() => setMenu(false)} className={`display block py-3 text-4xl hover:text-primary ${here === id ? "text-primary!" : ""}`}>{t(nav)}</a></li>
            ))}
          </ul>
        </nav>
      </Drawer>
    </header>
  );
}
