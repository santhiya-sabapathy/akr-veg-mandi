import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { useCart } from "../hooks/useCart";
import { rupees } from "../data/products";
import { waLink, waReady } from "../lib/whatsapp";
import { useEffect, useState } from "react";
import { useRoute } from "../router";
import { WhatsAppIcon } from "./ui";

/** Phones: a basket bar once something is added. Otherwise the original WhatsApp button. */
export default function QuickBar() {
  const { t } = useLang();
  const { store } = useStore();
  const { count, total, setOpen } = useCart();
  const home = useRoute().route.id === "home"; // the hero has its own buttons
  const [past, setPast] = useState(false);
  useEffect(() => {
    const on = () => setPast(scrollY > innerHeight * 0.7);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  if (home && !past) return null;
  return (
    <>
      {count > 0 && (
        <button onClick={() => setOpen(true)} className="fixed inset-x-4 bottom-4 z-40 flex min-h-14 items-center justify-between rounded-full bg-primary px-6 text-lg font-semibold text-white shadow-2xl ring-1 ring-white/40 lg:hidden">
          <span>{t("review")} ({count})</span><span className="text-xl font-bold tabular-nums">{rupees(total)}</span>
        </button>
      )}
      {waReady(store.wa) && (
        <a href={waLink(store.wa)} target="_blank" rel="noopener" aria-label={`${t("wa")}: ${t("chatWa")}`} className={`fixed right-5 bottom-5 z-40 grid size-14 place-items-center rounded-full bg-primary text-white shadow-2xl ring-1 ring-white/40 transition-transform hover:scale-108 ${count ? "max-lg:hidden" : ""}`}><WhatsAppIcon size={28} /></a>
      )}
    </>
  );
}
