import { motion } from "motion/react";
import { MapPin, Phone } from "lucide-react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { mapsLink, waLink, waReady } from "../lib/whatsapp";
import { MENU, pathOf } from "../routes";
import { BasketMark, FooterArt } from "./FooterArt";
import { Rise, WhatsAppIcon } from "./ui";

/** Paste the full page addresses here. An icon without an address shows, but is not a link. */
const SOCIAL = { facebook: "", instagram: "", youtube: "" };

const COLUMNS = [
  ["explorelinks", ["home", "about", "products"]],
  ["resources", ["farmers", "contact"]],
];

const Glyph = ({ d }) => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 24 24"
    fill="currentColor"
    fillRule="evenodd"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);
const FACEBOOK =
  "M12 2a10 10 0 0 0-1.6 19.900V14.900H7.900V12h2.500V9.800c0-2.500 1.500-3.900 3.800-3.900 1.100 0 2.200.2 2.200.2v2.500h-1.200c-1.200 0-1.600.8-1.600 1.500V12h2.700l-.4 2.900h-2.300v7A10 10 0 0 0 12 2Z";
const INSTAGRAM =
  "M7.500 2h9A5.500 5.500 0 0 1 22 7.500v9a5.500 5.500 0 0 1-5.500 5.500h-9A5.500 5.500 0 0 1 2 16.500v-9A5.500 5.500 0 0 1 7.500 2Zm0 2A3.500 3.500 0 0 0 4 7.500v9A3.500 3.500 0 0 0 7.500 20h9a3.500 3.500 0 0 0 3.500-3.500v-9A3.500 3.500 0 0 0 16.500 4ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.200-3.400a1.200 1.200 0 1 1 0 2.400 1.200 1.200 0 0 1 0-2.400Z";
const YOUTUBE =
  "M5 4.500h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3ZM10 8.500v7l6-3.500Z";

export default function Footer() {
  const { t } = useLang();
  const { store } = useStore();
  const wa = waReady(store.wa) && waLink(store.wa);
  const social = [
    ["Facebook", SOCIAL.facebook, <Glyph d={FACEBOOK} />],
    ["Instagram", SOCIAL.instagram, <Glyph d={INSTAGRAM} />],
    wa && ["WhatsApp", wa, <WhatsAppIcon size={26} />],
    ["YouTube", SOCIAL.youtube, <Glyph d={YOUTUBE} />],
  ].filter(Boolean);
  const head = "text-xl font-bold sm:text-2xl";

  return (
    <footer className="relative isolate overflow-clip on-light bg-mint pt-16 pb-28 text-forest lg:pb-8">
      <FooterArt />
      <div className="relative mx-auto w-[min(100%-2.5rem,97rem)]">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 text-lg lg:grid-cols-[1.7fr_1fr_1fr_1.15fr]">
          <Rise className="max-lg:col-span-2">
            <a
              href={pathOf("home")}
              aria-label="AKR VEG MANDI"
              className="inline-flex items-center gap-3"
            >
              <BasketMark className="h-[4.25rem] w-auto" />
              <span lang="en" className="leading-none font-bold">
                <span className="block text-5xl leading-[0.85] font-extrabold">
                  AKR
                </span>
                <span className="mt-1 block text-base leading-none">
                  VEG MANDI
                </span>
              </span>
            </a>
            <p className="mt-7 text-2xl leading-snug font-bold sm:text-3xl">
              {t("slogan")}
            </p>
            <p className="mt-2 max-w-[42ch]">{t("footIntro")}</p>
          </Rise>
          {COLUMNS.map(([title, ids], i) => (
            <Rise as="nav" i={i + 1} key={title} aria-label={t(title)}>
              <h2 className={head}>{t(title)}</h2>
              <ul className="mt-2 list-disc pl-5 marker:text-sm">
                {ids.map((id) => {
                  const { path, nav } = MENU.find((r) => r.id === id);
                  return (
                    <li key={id} className="py-1.5">
                      <a className="hover:underline" href={path}>
                        {t(nav)}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </Rise>
          ))}
          <Rise i={3} className="max-lg:col-span-2">
            <h2 className={head}>{t("getInTouch")}</h2>
            <address className="mt-2 not-italic">
              <a
                className="flex max-w-[22rem] gap-2.5 py-1.5 leading-snug hover:underline"
                href={mapsLink(store.addr)}
                target="_blank"
                rel="noopener"
              >
                <MapPin
                  size={22}
                  aria-hidden
                  className="mt-0.5 shrink-0 text-primary"
                />
                {store.addr}
              </a>
              <a
                className="flex w-fit items-center gap-2.5 py-1.5 hover:underline"
                href={"tel:" + store.phone.replace(/\s/g, "")}
              >
                <Phone
                  size={20}
                  fill="currentColor"
                  strokeWidth={0}
                  aria-hidden
                  className="mx-px shrink-0 text-primary"
                />
                {store.phone}
              </a>
            </address>
            {wa && (
              <a
                className="btn btn-sm mt-2 bg-forest text-white! hover:bg-primary"
                href={wa}
                target="_blank"
                rel="noopener"
              >
                <WhatsAppIcon size={22} />
                {t("chatOnWa")}
              </a>
            )}
            <ul className="mt-3 -ml-2 flex">
              {social.map(([name, href, icon]) => (
                <li key={name}>
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener"
                      aria-label={name}
                      className="grid size-11 place-items-center transition-colors hover:text-primary"
                    >
                      {icon}
                    </a>
                  ) : (
                    <span className="grid size-11 place-items-center">
                      {icon}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </Rise>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-forest/20 pt-5 text-lg lg:pr-24">
          <p>
            © {new Date().getFullYear()} AKR VEG MANDI, {t("theniW")}.{" "}
            {t("foot")}
          </p>
          <p className="flex items-center gap-3">
            <a
              href="/models/CREDITS.txt"
              target="_blank"
              rel="noopener"
              className="py-1 hover:underline"
            >
              {t("credits3d")}
            </a>
            <span aria-hidden className="text-primary">
              •
            </span>
            <a href={pathOf("admin")} className="py-1 hover:underline">
              {t("adminLink")}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
