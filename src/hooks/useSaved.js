import { useState } from "react";

/** A choice this device remembers, as text. */
export function useSaved(key, first) {
  const [value, setValue] = useState(() => {
    try {
      return localStorage.getItem(key) || first;
    } catch {
      return first;
    }
  });
  const save = (x) => {
    setValue(x);
    try {
      localStorage.setItem(key, x);
    } catch {
      /* it will start from the usual one next time */
    }
  };
  return [value, save];
}
