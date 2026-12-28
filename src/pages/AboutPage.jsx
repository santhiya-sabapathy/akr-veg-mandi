import {
  Award,
  BookOpen,
  Calendar,
  HandCoins,
  MapPin,
  RefreshCw,
  ShieldCheck,
  ShoppingBasket,
  Target,
  Users,
} from "lucide-react";
import { useLang } from "../context/LangContext";
import { Rise, Title } from "../components/ui";
import FarmStory from "../components/FarmStory";

const FACTS = [Users, MapPin, RefreshCw, Calendar];
const COMMITMENTS = [HandCoins, ShoppingBasket, Award, ShieldCheck];
const CARD =
  "rounded-2xl border border-primary/20 bg-white/80 p-6 shadow-sm transition-[box-shadow,border-color] duration-300 hover:border-primary/40 hover:shadow-lg";

const IconTile = ({ icon: Icon }) => (
  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-mint/45 text-forest">
    <Icon size={25} strokeWidth={1.8} aria-hidden />
  </span>
);

export default function AboutPage() {
  const { t } = useLang();
  return (
    <>
      <section className="on-light bg-sage pt-32 pb-14 text-forest lg:pt-40 lg:pb-20">
        <div className="wrap">
          <Rise as="p" className="chip">
            {t("aEyebrow")}
          </Rise>
          <Title
            as="h1"
            className="mt-4 max-w-[20ch] text-[clamp(2.8rem,5.6vw,4.8rem)]! lang-ta:max-w-none lang-ta:text-[clamp(1.9rem,4vw,3.4rem)]!"
          >
            {t("aTitle")}
          </Title>
          <Rise
            as="p"
            i={1}
            className="mt-5 max-w-[62ch] text-xl leading-snug lg:text-2xl lg:leading-snug"
          >
            {t("a1")}
          </Rise>
          <div className="mt-10 grid gap-4 sm:gap-6 lg:mt-14 lg:grid-cols-2">
            {[
              [BookOpen, "aStory", "a2"],
              [Target, "mission", "a3"],
            ].map(([icon, title, text], i) => (
              <Rise i={i} key={title} className={`flex gap-4 ${CARD}`}>
                <IconTile icon={icon} />
                <div>
                  <h2 className="text-2xl leading-tight font-bold">
                    {t(title)}
                  </h2>
                  <p className="mt-2 text-lg leading-normal">{t(text)}</p>
                </div>
              </Rise>
            ))}
          </div>
          <ul className="mt-10 grid gap-x-6 gap-y-4 border-t border-forest/15 pt-8 text-lg font-semibold sm:grid-cols-2 lg:mt-14 lg:flex lg:justify-around">
            {FACTS.map((Icon, i) => (
              <Rise as="li" i={i} key={i} className="flex items-center gap-2.5">
                <Icon
                  size={24}
                  strokeWidth={1.8}
                  aria-hidden
                  className="shrink-0 text-primary"
                />
                {t("af" + (i + 1))}
              </Rise>
            ))}
          </ul>
        </div>
      </section>

      <FarmStory />

      <section
        id="commitments"
        className="on-light bg-sage py-20 text-forest lg:py-24"
      >
        <div className="wrap">
          <div className="text-center">
            <Title className="h2-compact">{t("coTitle")}</Title>
            <Rise as="p" className="mt-3 text-lg lg:text-xl">
              {t("coSub")}
            </Rise>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4 lg:gap-6">
            {COMMITMENTS.map((icon, i) => (
              <Rise as="li" i={i} key={i} className={CARD}>
                <IconTile icon={icon} />
                <h3 className="mt-5 text-xl leading-tight font-bold">
                  {t("co" + (i + 1))}
                </h3>
                <p className="mt-2 leading-snug">{t(`co${i + 1}d`)}</p>
              </Rise>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
