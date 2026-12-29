import { useCallback } from "react";
import { useLang } from "../context/LangContext";
import { useStore } from "../context/StoreContext";
import { CATEGORIES } from "../data/products";

/** Names every category in the reader's language: the built-in ones, then those added in the admin. */
export function useNameCats() {
  const { t, name } = useLang();
  return useCallback((added = []) => [...CATEGORIES.map((c) => ({ ...c, label: t("c_" + c.id) })), ...added.map((c) => ({ ...c, added: true, label: name(c) }))], [t, name]);
}
export const useCategories = () => useNameCats()(useStore().store.cats);
