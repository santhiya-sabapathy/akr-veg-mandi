/*
 * The site's small server: saves enquiries and vegetables, and guards the admin.
 * Runs as Netlify Functions (netlify/functions), on Vercel (api/index.mjs) and, in `npm run dev`, inside Vite.
 *
 * store: { get(key) -> {data, etag} | null, set(key, data, {etag, isNew}) -> saved?, del(key), list(prefix) -> [data],
 *   checkAdmin(name, password) -> stamp | null, adminStamp(name) -> stamp | undefined, hasAdmin(), secret }
 * A login's stamp changes with its password.
 */
import { createHash, createHmac, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import seed from "../src/data/prices.json" with { type: "json" };
import { cleanCats, cleanVeg, minFor } from "../src/data/rules.mjs";

const HOUR = 3600e3, SESSION = 12 * HOUR, COOKIE = "akr_admin";
const KINDS = { order: ["new", "conf", "del", "can"], farmer: ["new", "done"], buyer: ["new", "done"] };
const DEFAULT_COMMISSION = 10; // the 10% stated on the Farmers page

class Fail extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v, max = 1e7) => (Number.isFinite(+v) ? Math.min(max, Math.max(0, +v)) : 0);
const money = (n) => Math.round(n * 100) / 100;
const phoneOK = (p) => /^\d{10,13}$/.test(p.replace(/\D/g, ""));
const idOK = (id) => typeof id === "string" && /^[\w-]{8,64}$/.test(id);

/* ---- Login: a signed cookie the page's own scripts cannot read ---- */
const keys = new Map();
function keyFor(secret) {
  if (!keys.has(secret)) keys.set(secret, scryptSync(secret, "akr-veg-mandi-session", 32));
  return keys.get(secret);
}
const sign = (value, stamp, { secret }) => createHmac("sha256", keyFor(secret)).update(`${value}.${stamp}`).digest("base64url");
const same = (a, b) => {
  const [x, y] = [a, b].map((s) => createHash("sha256").update(String(s)).digest());
  return timingSafeEqual(x, y);
};
const cookie = (value, age, req) => `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(req.url).protocol === "https:" ? "; Secure" : ""}`;
/** The cookie is "expiry.name.signature". A new password or a removed login ends it at once. */
async function signedIn(req, store) {
  const c = (req.headers.get("cookie") || "").match(new RegExp(`(?:^|; )${COOKIE}=((\\d+)\\.([\\w-]+))\\.([\\w-]+)`));
  if (!c || +c[2] < Date.now()) return false;
  const stamp = await store.adminStamp(Buffer.from(c[3], "base64url").toString());
  return !!stamp && same(c[4], sign(c[1], stamp, store));
}
async function login(req, { store, ip }) {
  const key = "fail/" + createHash("sha256").update(ip || "-").digest("hex").slice(0, 32);
  const past = (await store.get(key))?.data;
  if (past?.until > Date.now()) throw new Fail(429, "locked");
  const b = await body(req), name = text(b.username, 60).toLowerCase();
  const stamp = name && typeof b.password === "string" && b.password ? await store.checkAdmin(name, b.password) : null;
  if (!stamp) {
    if (!(await store.hasAdmin())) throw new Fail(503, "setup");
    const n = (past && past.at > Date.now() - HOUR ? past.n : 0) + 1;
    await store.set(key, { n: n % 5, at: Date.now(), until: n >= 5 ? Date.now() + HOUR / 4 : 0 });
    throw new Fail(n >= 5 ? 429 : 401, n >= 5 ? "locked" : "wrong");
  }
  if (past) await store.del(key);
  const value = `${Date.now() + SESSION}.${Buffer.from(name).toString("base64url")}`;
  return json({ ok: true }, 200, { "Set-Cookie": cookie(`${value}.${sign(value, stamp, store)}`, SESSION / 1000, req) });
}

async function body(req, max = 20e3) {
  if (!/^application\/json/.test(req.headers.get("content-type") || "")) throw new Fail(415, "json");
  const raw = await req.text();
  if (raw.length > max) throw new Fail(413, "tooBig");
  try {
    const d = JSON.parse(raw);
    if (d && typeof d === "object") return d;
  } catch {
    /* reported below */
  }
  throw new Fail(400, "bad");
}

/* ---- Vegetables ---- */
const SEED = { veg: seed.veg, min: seed.min, updated: seed.updated, contact: seed.contact, commission: DEFAULT_COMMISSION };
const readCatalog = async (store) => (await store.get("catalog"))?.data || SEED;

/** Changes the saved list; if someone else saved in the meantime, starts again from their version. */
async function changeCatalog(store, change) {
  for (let i = 0; i < 5; i++) {
    const now = await store.get("catalog");
    const next = change(structuredClone(now?.data || SEED));
    if (await store.set("catalog", next, now ? { etag: now.etag } : { isNew: true })) return next;
  }
  throw new Fail(409, "busy");
}
/** What shoppers may see: never buying prices or commission. */
const publicCatalog = ({ veg, cats = [], min, updated, contact }) => ({ veg: veg.map(({ c, ...v }) => v), cats, min, updated, contact });

/* ---- Orders and enquiries ---- */
function lines(raw, cat, byAdmin) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 100) throw new Fail(400, "items");
  return raw.map((x) => {
    const v = cat.veg.find((y) => String(y.id) === String(x?.id));
    const q = num(x?.q, 1e6);
    if (!v || !(q > 0)) throw new Fail(400, "items");
    if (!byAdmin && (v.on === false || !(v.p > 0) || q < minFor(v, cat.min))) throw new Fail(400, "items");
    return { id: v.id, n: v.en, u: v.u || "kg", q, p: v.p, c: v.c > 0 ? v.c : money(v.p * (1 - (cat.commission ?? DEFAULT_COMMISSION) / 100)) };
  });
}
const total = (items) => money(items.reduce((a, x) => a + x.q * x.p, 0));

async function enquiry(req, { store }) {
  const b = await body(req);
  if (b.website) return json({ ok: true }); // a hidden field only bots fill in
  if (!KINDS[b.kind] || !idOK(b.id)) throw new Fail(400, "bad");
  const key = `${b.kind}/${b.id}`, old = await store.get(key);
  // The same basket sent again replaces the first copy, until the owner has acted on it.
  if (old && (old.data.st !== "new" || old.data.manual)) return json({ ok: true });
  const r = { id: b.id, d: old?.data.d || new Date().toISOString(), st: "new", n: text(b.n, 80), ph: text(b.ph, 20) };
  if (b.kind === "order") {
    r.items = lines(b.items, await readCatalog(store), false);
    Object.assign(r, { shop: text(b.shop, 100), addr: text(b.addr, 300), tot: total(r.items) });
    if (r.ph && !phoneOK(r.ph)) throw new Fail(400, "phone");
  } else {
    if (!r.n || !phoneOK(r.ph)) throw new Fail(400, "phone");
    if (b.kind === "farmer") Object.assign(r, { vil: text(b.vil, 80), veg: text(b.veg, 80), q: num(b.q), ep: num(b.ep) });
    else r.m = text(b.m, 2000);
  }
  if (!(await store.set(key, r, old ? { etag: old.etag } : { isNew: true }))) throw new Fail(409, "busy");
  return json({ ok: true });
}

/* ---- Admin ---- */
const admin = {
  "GET data": async (_, { store }) => {
    const [catalog, orders, farmers, buyers] = await Promise.all([readCatalog(store), store.list("order/"), store.list("farmer/"), store.list("buyer/")]);
    const newest = (l) => l.sort((a, b) => (a.d < b.d ? 1 : -1));
    return { catalog, orders: newest(orders), farmers: newest(farmers), buyers: newest(buyers) };
  },
  "PUT veg": async (req, { store }) => {
    const b = await body(req);
    if (!cleanVeg(b)?.en) throw new Fail(400, "bad");
    return changeCatalog(store, (cat) => {
      const v = cleanVeg(b, cat.cats);
      const i = cat.veg.findIndex((x) => String(x.id) === String(v.id));
      if (i < 0) cat.veg.push({ ...v, id: Math.max(0, ...cat.veg.map((x) => +x.id || 0)) + 1 });
      else cat.veg[i] = v;
      if (cat.veg.length > 300) throw new Fail(400, "tooBig");
      return { ...cat, updated: new Date().toISOString() };
    });
  },
  "DELETE veg": async (req, { store }) => {
    const { id } = await body(req);
    return changeCatalog(store, (cat) => ({ ...cat, veg: cat.veg.filter((v) => String(v.id) !== String(id)), updated: new Date().toISOString() }));
  },
  // A category of the owner's own. The built-in ones are part of the website.
  "PUT cat": async (req, { store }) => {
    const b = await body(req), id = b.id || "c-" + randomUUID().slice(0, 8), [c] = cleanCats([{ ...b, id }]);
    if (!c) throw new Fail(400, "bad");
    return changeCatalog(store, (cat) => {
      const cats = [...(cat.cats || [])], i = cats.findIndex((x) => x.id === id);
      if (b.id && i < 0) throw new Fail(404, "gone");
      if (i < 0) cats.push(c);
      else cats[i] = c;
      if (cats.length > 40) throw new Fail(400, "tooBig");
      return { ...cat, cats };
    });
  },
  // Its vegetables stay on the list, without it.
  "DELETE cat": async (req, { store }) => {
    const { id } = await body(req);
    return changeCatalog(store, (cat) => ({
      ...cat,
      cats: (cat.cats || []).filter((c) => c.id !== id),
      veg: cat.veg.map((v) => (v.cats?.includes(id) ? { ...v, cats: v.cats.filter((c) => c !== id) } : v)),
    }));
  },
  "PUT settings": async (req, { store }) => {
    const b = await body(req);
    return changeCatalog(store, (cat) => ({
      ...cat,
      min: Math.max(1, num(b.min, 1e4)),
      commission: num(b.commission, 100),
      contact: Object.fromEntries([["phone", 30], ["wa", 20], ["grp", 200], ["mail", 120], ["addr", 300]].map(([k, n]) => [k, text(b[k], n)])),
    }));
  },
  // Replaces the whole list, from a price file or the old device-only admin.
  "PUT catalog": async (req, { store }) => {
    const b = await body(req, 1e6), sent = cleanCats(b.cats);
    const read = (cats) => Array.isArray(b.veg) ? b.veg.slice(0, 300).map((v) => cleanVeg(v, cats)).filter((v) => v?.en) : [];
    if (!read().length) throw new Fail(400, "bad");
    return changeCatalog(store, (cat) => {
      const cats = cleanCats([...(cat.cats || []), ...sent]), veg = read(cats);
      // Price files never carry buying prices, so keep the ones already saved.
      const cost = new Map(cat.veg.map((v) => [v.en, v.c]));
      return { ...cat, cats, veg: veg.map((v) => (v.c || !cost.get(v.en) ? v : { ...v, c: cost.get(v.en) })), updated: new Date().toISOString() };
    });
  },
  "POST photo": async (req, { store }) => {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec((await body(req, 1.5e6)).data || "");
    if (!m) throw new Fail(400, "bad");
    const id = randomUUID();
    await store.set("photo/" + id, { type: m[1], data: m[2] });
    return { img: "/api/photo/" + id };
  },
  "POST order": async (req, { store }) => {
    const b = await body(req);
    const items = lines(b.items, await readCatalog(store), true);
    const r = { id: randomUUID(), d: new Date().toISOString(), st: "conf", manual: true, n: text(b.n, 80), ph: text(b.ph, 20), shop: "", addr: "", items, tot: total(items) };
    await store.set("order/" + r.id, r, { isNew: true });
    return r;
  },
  "PATCH record": async (req, { store }) => {
    const b = await body(req);
    if (!KINDS[b.kind] || !idOK(b.id)) throw new Fail(400, "bad");
    const key = `${b.kind}/${b.id}`;
    for (let i = 0; i < 5; i++) {
      const old = await store.get(key);
      if (!old) throw new Fail(404, "gone");
      const r = { ...old.data };
      if (KINDS[b.kind].includes(b.st) && b.st !== r.st) {
        r.st = b.st;
        if (b.st === "del") r.sold = new Date().toISOString();
        else delete r.sold;
      }
      if (b.kind === "order" && Array.isArray(b.items)) {
        // Final weights and rates, as agreed on WhatsApp.
        r.items = r.items.map((x, j) => ({ ...x, q: num(b.items[j]?.q, 1e6), p: num(b.items[j]?.p), c: num(b.items[j]?.c) }));
        r.tot = total(r.items);
      }
      if (await store.set(key, r, { etag: old.etag })) return r;
    }
    throw new Fail(409, "busy");
  },
  "DELETE record": async (req, { store }) => {
    const b = await body(req);
    if (!KINDS[b.kind] || !idOK(b.id)) throw new Fail(400, "bad");
    await store.del(`${b.kind}/${b.id}`);
    return { ok: true };
  },
};

export async function handle(req, env) {
  const path = new URL(req.url).pathname.replace(/^\/api\//, "").replace(/\/$/, "");
  try {
    if (!env.store) throw new Fail(503, "database"); // Supabase has not been connected
    const from = req.headers.get("sec-fetch-site");
    if (req.method !== "GET" && from && from !== "same-origin") throw new Fail(403, "origin");
    if (req.method === "GET" && path === "catalog") return json(publicCatalog(await readCatalog(env.store)), 200, { "Cache-Control": "no-cache" });
    if (req.method === "GET" && path.startsWith("photo/")) {
      const id = path.slice(6), p = idOK(id) && (await env.store.get("photo/" + id))?.data;
      if (!p) throw new Fail(404, "gone");
      return new Response(Buffer.from(p.data, "base64"), { headers: { "Content-Type": p.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
    }
    if (req.method === "POST" && path === "enquiry") return await enquiry(req, env);

    // Everything below is the admin. A website whose admin has its own address keeps it shut here.
    if (env.adminElsewhere) throw new Fail(404, "gone");
    const act = path.startsWith("admin/") && admin[`${req.method} ${path.slice(6)}`];
    if (!act && !(req.method === "POST" && (path === "login" || path === "logout"))) throw new Fail(404, "gone");
    if (path === "logout") return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0, req) });
    if (path === "login") return await login(req, env);
    if (!(await signedIn(req, env.store))) throw new Fail(401, "login");
    return json(await act(req, env));
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error(e);
    if (e.database) return json({ error: "database" }, 503);
    return json({ error: "server" }, 500);
  }
}
