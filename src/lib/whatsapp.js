const digits = (s) => String(s || "").replace(/\D/g, "");

export const waReady = (wa) => digits(wa).length >= 10 && /[1-9]/.test(digits(wa).slice(2));
export const phoneOK = (p) => digits(p).length >= 10 && digits(p).length <= 13;
export const groupReady = (g) => /^https:\/\/chat\.whatsapp\.com\//.test(g || "") && !/YOUR_GROUP/.test(g);
export const waLink = (wa, text) => `https://wa.me/${digits(wa)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const mapsLink = (addr) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`;
export const mapsEmbed = (addr) => `https://www.google.com/maps?q=${encodeURIComponent(addr)}&output=embed`;
export const openTab = (url) => window.open(url, "_blank", "noopener");

const u = (x) => x.u || "kg";

export const orderMessage = ({ name, shop, phone, addr, items, total }) =>
  `🛒 *New Bulk Order – AKR VEG MANDI*\nName: ${name}\nShop: ${shop || "-"}\nPhone: ${phone}\nAddress: ${addr || "-"}\n\n` +
  items.map((x) => `• ${x.n} – ${x.q} ${u(x)} × ₹${x.p} = ₹${x.q * x.p}`).join("\n") +
  `\n\n*Total: ₹${total}*`;

export const supplyMessage = (f) =>
  `🌾 *Farmer Supply – AKR VEG MANDI*\nName: ${f.n}\nVillage: ${f.vil || "-"}\nPhone: ${f.ph}\nVegetable: ${f.veg}\nQuantity: ${f.q} kg\nExpected price: ₹${f.ep || "-"}/kg`;

export const contactMessage = (m) =>
  `✉️ *Buyer Enquiry – AKR VEG MANDI*\nName: ${m.n}\nPhone: ${m.ph || "-"}\n\n${m.m}`;

export const pricesMessage = (veg, min, heading, minText) =>
  `🥬 *AKR VEG MANDI – ${heading}* (${new Date().toLocaleDateString("en-IN")})\n\n` +
  veg.map((v) => `• ${v.en} / ${v.ta} – ₹${v.p}/${u(v)}`).join("\n") +
  `\n\n${minText} ${min} kg`;
