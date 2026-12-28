import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { hasPrice, minFor, stepFor } from "../data/products";
import { useStore } from "../context/StoreContext";

const KEY = "akrCart";
const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

function load() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY));
    return c && typeof c === "object" && !Array.isArray(c) ? c : {};
  } catch {
    return {};
  }
}

export function CartProvider({ children }) {
  const { visible, store } = useStore();
  const [qty, setQty] = useState(load);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(qty));
    } catch {
      /* basket lasts for this visit only */
    }
  }, [qty]);

  // Two tabs open: keep them showing the same basket.
  useEffect(() => {
    const on = (e) => e.key === KEY && setQty(load());
    addEventListener("storage", on);
    return () => removeEventListener("storage", on);
  }, []);

  /** Returns null when added, or {err, limit} when a wholesale rule stops it. */
  const add = useCallback(
    (v, n) => {
      const min = minFor(v, store.min);
      if (!hasPrice(v)) return { err: "noPrice" };
      if (!(n >= min)) return { err: "minErr", limit: min };
      if (n + (qty[v.id] || 0) > v.s) return { err: "overStock", limit: v.s };
      setQty((q) => ({ ...q, [v.id]: (q[v.id] || 0) + n }));
      return null;
    },
    [qty, store.min]
  );

  const set = useCallback(
    (v, n) => {
      const min = minFor(v, store.min);
      if (!(n >= min)) return { err: "minErr", limit: min };
      if (n > v.s) return { err: "overStock", limit: v.s };
      setQty((q) => ({ ...q, [v.id]: n }));
      return null;
    },
    [store.min]
  );

  const remove = useCallback((id) => setQty(({ [id]: _, ...rest }) => rest), []);
  const clear = useCallback(() => setQty({}), []);

  const value = useMemo(() => {
    const items = visible
      // If stock or price changed since the basket was saved, follow the current rules.
      .filter((v) => qty[v.id] > 0 && hasPrice(v) && v.s >= minFor(v, store.min))
      .map((v) => {
        const min = minFor(v, store.min);
        const q = Math.min(v.s, Math.max(min, Number(qty[v.id])));
        return { v, q, sum: q * v.p, min, step: stepFor(v) };
      });
    return { items, count: items.length, total: items.reduce((a, i) => a + i.sum, 0), add, set, remove, clear, open, setOpen };
  }, [visible, qty, store.min, add, set, remove, clear, open]);

  return createElement(Ctx.Provider, { value }, children);
}
