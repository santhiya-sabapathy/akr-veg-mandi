import { useDeferredValue, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { useCart } from "../hooks/useCart";
import { useAdd } from "../hooks/useAdd";
import { useCategories } from "../hooks/useCategories";
import { aliasOf, minFor } from "../data/products";
import { catsOf } from "../data/vegLibrary";
import { fill } from "../i18n/translations";
import { waLink, waReady } from "../lib/whatsapp";
import ProductCard from "./ProductCard";
import { Rise, Title, WhatsAppIcon } from "./ui";

const matches = (v, q) => !q || `${v.en} ${aliasOf(v)}`.toLowerCase().includes(q) || v.ta.includes(q);

// Order and symbols of the filter buttons; categories added in the admin follow.
const FILTERS = [["all", "🧺"], ["daily", "🍅"], ["root", "🥕"], ["leafy", "🥬"], ["seasonal", "🎃"], ["herbs", "🌶️"], ["fruits", "🍋"]];

export default function ProductGrid({ category, onSelect }) {
  const { t, name } = useLang();
  const { visible, store } = useStore();
  const { items } = useCart();
  const add = useAdd();
  const cats = useCategories();
  const label = (id) => cats.find((c) => c.id === id)?.label || t("c_all");
  const filters = [...FILTERS, ...cats.filter((c) => c.added).map((c) => [c.id, "🥗"])];
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("list");
  const [stockOnly, setStockOnly] = useState(false);
  const q = useDeferredValue(query.trim().toLowerCase());
  const inCart = useMemo(() => Object.fromEntries(items.map((i) => [i.v.id, i.q])), [items]);

  const list = useMemo(() => {
    const l = visible.filter((v) => (category === "all" || catsOf(v).includes(category)) && matches(v, q) && (!stockOnly || v.s >= minFor(v, store.min)));
    // products still waiting for a price go last, whichever way prices are sorted
    const by = { low: (a, b) => (a.p || Infinity) - (b.p || Infinity), high: (a, b) => b.p - a.p, name: (a, b) => name(a).localeCompare(name(b)) }[sort];
    return by ? [...l].sort(by) : l;
  }, [visible, category, q, sort, name, stockOnly, store.min]);

  return (
    <section id="products" className="market on-light">
      <div className="wrap">
        <div className="flex flex-col items-center text-center">
          <Rise as="p" className="chip flex items-center gap-2 text-[0.8rem]! tracking-wide"><span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" />{t("prodEyebrow")}</Rise>
          <Title as="h1" className="market-title mt-4">{t("prodTitle")}</Title>
          <Rise as="p" className="mt-3 text-lg lg:text-xl">{fill(t("prodText"), { n: store.min })}</Rise>
        </div>

        <Rise i={1} className="mt-10 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search size={20} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t("search")} placeholder={t("search")} className="field market-field pl-12!" />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t("sort")} className="field market-field market-select font-semibold! sm:w-auto!">
            {["list", "low", "high", "name"].map((s) => <option key={s} value={s}>{t("sort")}: {t("so_" + s)}</option>)}
          </select>
        </Rise>
        <Rise i={2} className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div role="group" aria-label={t("n_categories")} className="chip-row flex gap-2 sm:flex-wrap">
            {filters.map(([c, icon]) => (
              <button key={c} aria-pressed={category === c} onClick={() => onSelect(c)} className={`btn btn-sm shrink-0 border px-3.5! text-[0.95rem]! font-medium! ${category === c ? "border-forest bg-forest text-white!" : "border-forest/15 bg-white hover:border-forest/40"}`}><span aria-hidden>{icon}</span>{label(c)}</button>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-2.5 text-forest">
            <input type="checkbox" role="switch" checked={stockOnly} onChange={(e) => setStockOnly(e.target.checked)} className="switch" />{t("stockOnly")}
          </label>
        </Rise>

        {list.length ? (
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {list.map((v, i) => (
                <motion.li key={v.id} className="min-w-0" layout="position" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }} transition={{ duration: 0.5, delay: (i % 4) * 0.05, ease: [0.22, 1, 0.36, 1] }}>
                  <ProductCard v={v} first={i === 0} eager={i < 4} min={store.min} inCart={inCart[v.id]} onAdd={add} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <div className="mt-8 rounded-card bg-white px-6 py-14 text-center">
            <p className="text-2xl font-bold">{q || stockOnly ? t("noMatch") : t("catEmpty")}</p>
            {!q && !stockOnly && <p className="mt-2 text-lg">{t("catEmptyText")}</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {!q && !stockOnly && waReady(store.wa) && <a className="btn btn-primary" target="_blank" rel="noopener" href={waLink(store.wa, fill(t("askMsg"), { c: label(category) }))}><WhatsAppIcon />{t("askWa")}</a>}
              <button className="btn btn-line" onClick={() => (setQuery(""), setStockOnly(false), onSelect("all"))}>{t("clearFilters")}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
