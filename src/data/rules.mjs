/** Rules shared by the website and its server (server/api.mjs). */
export const KINDS = ["tomato", "onion", "potato", "carrot", "brinjal", "broccoli", "pepper", "okra", "cabbage", "beans"];
export const UNITS = ["kg", "piece", "bunch", "box"];
export const CATEGORY_IDS = ["leafy", "root", "fruits", "daily", "seasonal", "herbs"];

/** Wholesale rule from the original site: a minimum per item, in steps of 5 kg. */
export const minFor = (v, min) => ((v.u || "kg") === "kg" ? Number(min) || 1 : 1);
export const stepFor = (v) => ((v.u || "kg") === "kg" ? 5 : 1);

const amount = (n) => (Number.isFinite(+n) && +n > 0 ? Math.min(+n, 1e7) : 0);

const PHOTO = /^\/api\/photo\/[\w-]+$/;

/** Categories added in the admin: [{ id, en, ta, img? }]. Bad or repeated entries are dropped. */
export function cleanCats(list) {
  const seen = new Set(CATEGORY_IDS);
  return (Array.isArray(list) ? list : []).slice(0, 40).flatMap((c) => {
    const en = typeof c?.en === "string" ? c.en.trim().slice(0, 40) : "", ta = typeof c?.ta === "string" ? c.ta.trim().slice(0, 60) : "";
    if (!en || typeof c.id !== "string" || !/^[\w-]{1,40}$/.test(c.id) || seen.has(c.id)) return [];
    seen.add(c.id);
    return [{ id: c.id, en, ta: ta || en, ...(typeof c.img === "string" && PHOTO.test(c.img) && { img: c.img }) }];
  });
}

/** One vegetable with only known fields and sensible values, or null. p: selling price, c: buying price (admin only). added: the admin's own categories. */
export function cleanVeg(v, added = []) {
  if (!v || v.id == null || typeof v.en !== "string") return null;
  const en = v.en.trim().slice(0, 60), ta = typeof v.ta === "string" ? v.ta.trim().slice(0, 80) : "";
  const cats = Array.isArray(v.cats) ? v.cats.filter((c) => CATEGORY_IDS.includes(c) || added.some((x) => x.id === c)) : [];
  const out = { id: +v.id || 0, en, ta: ta || en, p: amount(v.p), s: amount(v.s), k: KINDS.includes(v.k) ? v.k : "tomato", u: UNITS.includes(v.u) ? v.u : "kg" };
  if (cats.length) out.cats = cats;
  if (amount(v.c)) out.c = amount(v.c);
  if (v.on === false) out.on = false;
  if (typeof v.img === "string" && PHOTO.test(v.img)) out.img = v.img;
  return out;
}
