/*
 * Every page of the site. Shared by the app (menu, navigation) and by
 * vite.config.mjs, which writes one HTML file per page with its own title and
 * description. nav: the menu label's translation key.
 */
export const SITE = "https://akrvegmandi.netlify.app";

/*
 * The admin can also have its own address, as a second deployment of this project:
 * VITE_ADMIN_ONLY=true there shows nothing but the admin, and VITE_ADMIN_URL on
 * the website sends its admin link there. VITE_SITE_URL is the admin's way back.
 */
const env = import.meta.env ?? {}; // empty when vite.config.mjs reads this file
export const ADMIN_ONLY = env.VITE_ADMIN_ONLY === "true";
export const ADMIN_URL = (!ADMIN_ONLY && env.VITE_ADMIN_URL) || "";
export const BACK_URL = ADMIN_ONLY ? env.VITE_SITE_URL || "" : "/";

export const ROUTES = [
  { id: "home", path: "/", nav: "n_home", title: "AKR VEG MANDI – Wholesale Vegetables, Theni", description: "AKR VEG MANDI, Shop No.24, Nagalapuram Central Market, Theni. See wholesale vegetable prices per kg, fill your basket and order in bulk on WhatsApp. English and Tamil." },
  { id: "about", path: "/about", nav: "n_about", title: "About – AKR VEG MANDI", description: "A wholesale vegetable market in Theni built on trust between farmers and bulk buyers. Farmers get a clear bill after every sale." },
  { id: "products", path: "/products", nav: "n_products", title: "Products – AKR VEG MANDI", description: "Browse wholesale vegetables with price per kg and stock, fill your basket and send your bulk order on WhatsApp." },
  { id: "farmers", path: "/farmers", nav: "n_farmer", title: "Farmers – AKR VEG MANDI", description: "Send your vegetables to AKR VEG MANDI in Theni. Wholesale sale, 10% commission and a clear bill." },
  { id: "contact", path: "/contact", nav: "n_contact", title: "Contact – AKR VEG MANDI", description: "Call, WhatsApp or message AKR VEG MANDI, Shop No.24, Nagalapuram Central Market, Theni, Tamil Nadu." },
  { id: "admin", path: "/admin", hidden: true, title: "Admin – AKR VEG MANDI", description: "Admin login." },
];

export const NOT_FOUND = { id: "missing", path: "/404", hidden: true, title: "Page not found – AKR VEG MANDI", description: "This page does not exist." };

export const MENU = ROUTES.filter((r) => !r.hidden);
export const pathOf = (id) => (ADMIN_ONLY ? "/" : ROUTES.find((r) => r.id === id).path);
export const routeFor = (pathname) => {
  if (ADMIN_ONLY) return ROUTES.find((r) => r.id === "admin");
  const p = pathname.replace(/(\/index)?(\.html)?\/*$/, "") || "/";
  return ROUTES.find((r) => r.path === p) || NOT_FOUND;
};

/** Links from the earlier one-page versions of the site, such as /#purchase. */
export const OLD_LINKS = { purchase: "products", products: "products", basket: "products", prices: "products", farmer: "farmers", about: "about", story: "about", contact: "contact", admin: "admin" };
