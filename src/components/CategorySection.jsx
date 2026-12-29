import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { productImage } from "../data/products";
import { catsOf } from "../data/vegLibrary";
import { useCategories } from "../hooks/useCategories";
import { pathOf } from "../routes";
import { Rise, Title } from "./ui";

export default function CategorySection() {
  const { t } = useLang();
  const { visible } = useStore();
  const cats = useCategories();
  /** An added category shows its own photo, else that of its first vegetable. */
  const picture = (c) => {
    if (!c.added) {
      const [s, l] = c.sizes || [640, 1200];
      return { src: `${c.img}-${s}.webp`, srcSet: `${c.img}-${s}.webp ${s}w, ${c.img}-${l}.webp ${l}w` };
    }
    const v = !c.img && visible.find((x) => catsOf(x).includes(c.id));
    return v ? productImage(v) : { src: c.img || "/img/field-640.webp" };
  };
  return (
    <section id="categories" className="on-light bg-ivory">
      <div className="wrap">
        <Title className="h2-compact">{t("catTitle")}</Title>
        <Rise as="p" className="mt-3 max-w-[60ch] text-lg lg:text-xl">{t("catText")}</Rise>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:mt-12 lg:grid-cols-3">
          {cats.map((c, i) => {
            return (
              <Rise as="li" i={i} key={c.id}>
                <a href={`${pathOf("products")}?c=${c.id}`} className="group relative block aspect-[7/6] overflow-hidden rounded-2xl shadow-md">
                  <span className="absolute inset-0 transition-transform duration-700 ease-out-soft group-hover:scale-106">
                    <motion.span className="block size-full" initial={{ scale: 1.25 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, delay: (i % 3) * 0.08, ease: [0.22, 1, 0.36, 1] }}>
                      <img {...picture(c)} sizes={c.zoom ? "(min-width: 1024px) 80vw, 130vw" : "(min-width: 1024px) 42vw, 70vw"} loading="lazy" alt="" style={c.zoom && { scale: c.zoom, transformOrigin: c.at, objectPosition: c.at }} className="size-full object-cover" />
                    </motion.span>
                  </span>
                  <span className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 sm:inset-x-5 sm:bottom-5">
                    <span className="rounded-full bg-ivory/95 px-3 py-1.5 text-sm leading-tight font-semibold text-forest sm:px-4 sm:text-lg">{c.label}</span>
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ivory/95 text-forest opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 max-sm:hidden"><ArrowRight size={20} aria-hidden /></span>
                  </span>
                </a>
              </Rise>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
