import { motion } from "motion/react";
import { MessageSquare, ShieldCheck, Sprout, Tag } from "lucide-react";
import { useLang } from "../context/LangContext";
import { Rise, Title } from "./ui";

const ICONS = [Sprout, ShieldCheck, Tag, MessageSquare];

export default function WhyChooseUs() {
  const { t } = useLang();
  return (
    <section id="why" className="on-light on-tint bg-sage py-20 lg:py-28">
      <div className="wrap">
        <Title className="h2-compact">{t("whyTitle")}</Title>
        <Rise as="p" className="mt-3 max-w-[60ch] text-lg lg:text-xl">{t("whySub")}</Rise>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:mt-12">
          {ICONS.map((Icon, i) => (
            <Rise as="li" i={i} key={i} className="rounded-2xl bg-white p-6 shadow-sm lg:p-8">
              <motion.span initial={{ scale: 0, rotate: -40 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 220, damping: 15, delay: 0.25 + (i % 2) * 0.1 }} className="grid size-16 place-items-center rounded-xl bg-sage text-primary"><Icon size={32} strokeWidth={1.8} aria-hidden /></motion.span>
              <h3 className="mt-6 text-2xl leading-tight font-bold">{t("y" + (i + 1))}</h3>
              <p className="mt-2 max-w-[52ch] text-lg leading-snug">{t(`y${i + 1}d`)}</p>
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}
