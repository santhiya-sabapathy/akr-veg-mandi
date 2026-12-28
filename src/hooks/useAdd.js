import { useCallback } from "react";
import { useLang } from "../context/LangContext";
import { useCart } from "./useCart";
import { flyToBasket, useToast } from "../components/ui";
import { productImage } from "../data/products";
import { fill } from "../i18n/translations";

/** add(product, qty, fromElement): applies the rules and reports the outcome. */
export function useAdd() {
  const { t, name, unit } = useLang();
  const { add } = useCart();
  const toast = useToast();
  return useCallback(
    (v, n, from) => {
      const r = add(v, n);
      if (r) {
        toast(r.err === "noPrice" ? t("noPriceErr") : fill(t(r.err), { n: r.limit, u: unit(v) }));
        return false;
      }
      flyToBasket(from, productImage(v).src);
      toast(fill(t("added"), { v: name(v) }));
      return true;
    },
    [add, t, name, unit, toast]
  );
}
