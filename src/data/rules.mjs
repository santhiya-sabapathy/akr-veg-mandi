/** Rules shared by the website and its server (server/api.mjs). */
export const KINDS = ["tomato", "onion", "potato", "carrot", "brinjal", "broccoli", "pepper", "okra", "cabbage", "beans"];
export const UNITS = ["kg", "piece", "bunch", "box"];
export const CATEGORY_IDS = ["leafy", "root", "fruits", "daily", "seasonal", "herbs"];

/** Wholesale rule from the original site: a minimum per item, in steps of 5 kg. */
export const minFor = (v, min) => ((v.u || "kg") === "kg" ? Number(min) || 1 : 1);
export const stepFor = (v) => ((v.u || "kg") === "kg" ? 5 : 1);

const amount = (n) => (Number.isFinite(+n) && +n > 0 ? Math.min(+n, 1e7) : 0);

/** One vegetable with only known fields and sensible values, or null. p: selling price, c: buying price (admin only). */
export function cleanVeg(v) {
  if (!v || v.id == null || typeof v.en !== "string") return null;
  const en = v.en.trim().slice(0, 60), ta = typeof v.ta === "string" ? v.ta.trim().slice(0, 80) : "";
  const cats = Array.isArray(v.cats) ? v.cats.filter((c) => CATEGORY_IDS.includes(c)) : [];
  const out = { id: +v.id || 0, en, ta: ta || en, p: amount(v.p), s: amount(v.s), k: KINDS.includes(v.k) ? v.k : "tomato", u: UNITS.includes(v.u) ? v.u : "kg" };
  if (cats.length) out.cats = cats;
  if (amount(v.c)) out.c = amount(v.c);
  if (v.on === false) out.on = false;
  if (typeof v.img === "string" && /^\/api\/photo\/[\w-]+$/.test(v.img)) out.img = v.img;
  return out;
}
