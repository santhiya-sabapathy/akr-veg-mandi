import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { translations } from "../i18n/translations";

const Ctx = createContext(null);
export const useLang = () => useContext(Ctx);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem("akrL") === "ta" ? "ta" : "en";
    } catch {
      return "en";
    }
  });

  const setLang = useCallback((l) => {
    setLangState(l);
    try {
      localStorage.setItem("akrL", l);
    } catch {
      /* the choice just won't be remembered */
    }
  }, []);

  const value = useMemo(() => {
    const t = (k) => translations[lang][k] ?? translations.en[k] ?? k;
    return {
      lang,
      setLang,
      t,
      name: (v) => (lang === "ta" ? v.ta : v.en),
      altName: (v) => (lang === "ta" ? v.en : v.ta),
      altLang: lang === "ta" ? "en" : "ta",
      unit: (v) => t("u_" + (v.u || "kg")),
    };
  }, [lang, setLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
