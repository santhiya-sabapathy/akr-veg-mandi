import published from "./prices.json";
import { cleanCats, cleanVeg } from "./rules.mjs";

/** Built-in catalogue. Also served at /data/prices.json (see vite.config.js). */
export const PUBLISHED = published;

export { KINDS, UNITS, minFor, stepFor } from "./rules.mjs";

export const CATEGORIES = [
  { id: "leafy", img: "/img/leafy", w: 1, h: 1 },
  { id: "root", img: "/img/carrot", sizes: [400, 800], w: 1, h: 1 },
  { id: "fruits", img: "/img/fruits", w: 3, h: 2 },
  { id: "daily", img: "/img/tomato", sizes: [400, 800], w: 1, h: 1 },
  // two close-ups of the same photo: the gourds, and the bowls of chillies
  { id: "seasonal", img: "/img/field", w: 3, h: 2, zoom: 2, at: "22% 0%" },
  { id: "herbs", img: "/img/field", w: 3, h: 2, zoom: 2, at: "0% 88%" },
];

export const productImage = (v) =>
  v.img
    ? { src: v.img }
    : { src: `/img/${v.k}-400.webp`, srcSet: `/img/${v.k}-400.webp 400w, /img/${v.k}-800.webp 800w` };

/** Second everyday English name, shown in brackets and found by search. */
const ALIAS = { Brinjal: "Eggplant", "Bell Pepper": "Capsicum", "Lady's Finger": "Okra" };
export const aliasOf = (v) => ALIAS[v.en] || "";

export const hasPrice = (v) => Number(v.p) > 0;
export const inStock = (v) => Number(v.s) >= 1;

export const rupees = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** Accept only a well-formed price file; bad rows are dropped, never guessed at. */
export function readPriceFile(d) {
  if (!d || !Array.isArray(d.veg)) return null;
  const cats = cleanCats(d.cats);
  const veg = d.veg
    .map((v) => {
      const x = cleanVeg(v, cats);
      if (x && typeof v.img === "string" && v.img.startsWith("data:image/")) x.img = v.img; // files from the earlier admin
      return x;
    })
    .filter(Boolean);
  if (!veg.length) return null;
  const out = { veg, cats, updated: typeof d.updated === "string" ? d.updated : "" };
  if (Number(d.min) > 0) out.min = Number(d.min);
  if (d.contact && typeof d.contact === "object") {
    for (const k of ["phone", "wa", "grp", "mail", "addr"]) if (typeof d.contact[k] === "string") out[k] = d.contact[k];
  }
  return out;
}
