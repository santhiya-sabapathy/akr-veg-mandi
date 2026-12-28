import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { PUBLISHED, readPriceFile } from "../data/products";

/**
 * Vegetables, prices and contact details. The built-in copy shows at once, then
 * the live list saved from the admin replaces it. Where the site runs without
 * its server, the published price file is used instead.
 */
const BASE = { min: 10, phone: "", wa: "", grp: "", mail: "", addr: "", ...readPriceFile(PUBLISHED) };

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const read = (url, signal) => fetch(url, { cache: "no-cache", signal }).then((r) => (r.ok ? r.json() : null)).then(readPriceFile).catch(() => null);

export function StoreProvider({ children }) {
  const [store, setStore] = useState(BASE);
  const refresh = useCallback(async (signal) => {
    const file = (await read("/api/catalog", signal)) || (await read("/data/prices.json", signal));
    if (file && !signal?.aborted) setStore((p) => ({ ...p, ...file })); // offline: the built-in copy stays
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    refresh(ac.signal);
    return () => ac.abort();
  }, [refresh]);

  const value = useMemo(() => ({ store, visible: store.veg.filter((v) => v.on !== false), refresh }), [store, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
