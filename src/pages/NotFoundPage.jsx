import { useLang } from "../context/LangContext";
import { pathOf } from "../routes";
import { Rise, Title } from "../components/ui";

export default function NotFoundPage() {
  const { t } = useLang();
  return (
    <section className="on-light on-tint grid min-h-svh content-center bg-sage py-32">
      <div className="wrap">
        <Title as="h1">{t("nfTitle")}</Title>
        <Rise as="p" className="mt-5 max-w-[40ch] text-xl">{t("nfText")}</Rise>
        <Rise i={1} className="mt-8 flex flex-wrap gap-3">
          <a href={pathOf("products")} className="btn btn-primary">{t("startShop")}</a>
          <a href={pathOf("home")} className="btn btn-line">{t("n_home")}</a>
        </Rise>
      </div>
    </section>
  );
}
