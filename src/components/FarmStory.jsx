import { motion } from "motion/react";
import { useLang } from "../context/LangContext";
import { Rise, Title } from "./ui";

const STAGES = [{ alt: "altField", at: "50% 50%" }, { alt: "altFarmer", at: "90% 50%" }, { alt: "altDelivery", at: "60% 50%" }];
const EASE = [0.22, 1, 0.36, 1];

/** Field to mandi in three stages, on alternating sides of a dotted line that draws itself. */
export default function FarmStory() {
  const { t } = useLang();
  return (
    <section id="story" className="on-light overflow-clip bg-ivory py-20 lg:py-28">
      <div className="wrap">
        <div className="text-center">
          <Title className="h2-compact">{t("storyTitle")}</Title>
          <Rise as="p" className="mt-3 text-lg text-forest lg:text-xl">{t("storySub")}</Rise>
        </div>
        <ol className="mt-12 lg:mt-16">
          {STAGES.map(({ alt, at }, i) => {
            const n = i + 1, flip = i % 2;
            return (
              <li key={n}>
                {i > 0 && (
                  <div aria-hidden="true" className="relative mx-auto h-24 w-0 lg:h-36">
                    <motion.span className="absolute inset-y-0 -left-px origin-top border-l-2 border-dashed border-[#8db396]" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE }} />
                    <span className="absolute top-1/2 left-0 -translate-1/2">
                      <motion.span className="block size-6 rounded-full border-5 border-mint bg-primary" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 240, damping: 14, delay: 0.4 }} />
                    </span>
                  </div>
                )}
                <div className={`grid items-center gap-6 lg:gap-14 ${flip ? "lg:grid-cols-[1fr_57%]" : "lg:grid-cols-[57%_1fr]"}`}>
                  <motion.div className={`overflow-hidden rounded-2xl shadow-xl shadow-forest/15 ${flip ? "lg:order-2" : ""}`} initial={{ opacity: 0, y: 48 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.8, ease: EASE }}>
                    <motion.img src={`/img/story-${n}.webp`} width="1200" height="571" loading="lazy" alt={t(alt)} style={{ objectPosition: at }} className="aspect-[12/7] w-full object-cover" initial={{ scale: 1.15 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease: EASE }} />
                  </motion.div>
                  <Rise i={1}>
                    <p aria-hidden="true" className="text-2xl text-primary lg:text-3xl">0{n} /</p>
                    <h3 className="mt-1 text-3xl leading-tight font-bold lg:text-4xl lang-ta:text-2xl lg:lang-ta:text-3xl">{t("st" + n)}</h3>
                    <p className="mt-3 max-w-[44ch] text-lg text-forest lg:text-xl">{t(`st${n}d`)}</p>
                    <p className="chip mt-4">{t(`st${n}tag`)}</p>
                  </Rise>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
