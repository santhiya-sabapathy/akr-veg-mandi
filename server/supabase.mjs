import { randomUUID } from "node:crypto";

const TABLES = { order: "orders", farmer: "farmer_enquiries", buyer: "buyer_enquiries" };
/** "order/abc" -> row abc of orders; anything else is a row of site_data. */
const place = (key) => {
  const [kind, id] = key.split("/");
  return TABLES[kind] ? [TABLES[kind], id] : ["site_data", key];
};

/** Supabase over its web API, in the shape server/api.mjs expects. Null until it has been set up. */
export function supabaseStore(url, secret) {
  if (!url || !secret) return null;
  const base = url.trim().replace(/\/+$/, "") + "/rest/v1/", key = secret.trim();
  const call = async (path, { method = "GET", body, prefer } = {}) => {
    const headers = { apikey: key, "Content-Type": "application/json" };
    if (key.startsWith("ey")) headers.Authorization = "Bearer " + key; // the older service_role kind of key
    if (prefer) headers.Prefer = prefer;
    const r = await fetch(base + path, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    if (r.status === 409 && method === "POST") return null; // that id already exists
    if (!r.ok) throw Object.assign(new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 300)}`), { database: true });
    return r.status === 204 ? [] : JSON.parse((await r.text()) || "[]");
  };
  const guard = (f) => async (...a) => {
    try {
      return await f(...a);
    } catch (e) {
      throw Object.assign(e, { database: true });
    }
  };
  const eq = (v) => "eq." + encodeURIComponent(v);
  return {
    secret: key, // signs the login cookie
    /** The login's stamp if the name and password are right, otherwise null. */
    checkAdmin: guard((username, password) => call("rpc/check_admin", { method: "POST", body: { username, password } })),
    adminStamp: guard(async (username) => (await call(`admin_users?username=${eq(username)}&select=stamp`))[0]?.stamp),
    hasAdmin: guard(async () => (await call("admin_users?select=username&limit=1")).length > 0),
    get: guard(async (key) => {
      const [table, id] = place(key);
      const [row] = await call(`${table}?id=${eq(id)}&select=data,version`);
      return row ? { data: row.data, etag: row.version } : null;
    }),
    set: guard(async (key, data, { etag, isNew } = {}) => {
      const [table, id] = place(key), version = randomUUID();
      // Only saves over the version that was read, so two people cannot undo each other.
      if (etag) return (await call(`${table}?id=${eq(id)}&version=${eq(etag)}&select=id`, { method: "PATCH", body: { data, version }, prefer: "return=representation" })).length > 0;
      return (await call(table, { method: "POST", body: { id, data, version }, prefer: `return=minimal${isNew ? "" : ",resolution=merge-duplicates"}` })) !== null;
    }),
    del: guard(async (key) => {
      const [table, id] = place(key);
      await call(`${table}?id=${eq(id)}`, { method: "DELETE", prefer: "return=minimal" });
    }),
    list: guard(async (prefix) => {
      const [table] = place(prefix + "x"), size = 1000, out = []; // Supabase returns at most 1000 rows at a time
      for (let from = 0; ; from += size) {
        const rows = await call(`${table}?select=data&order=created_at.desc,id&limit=${size}&offset=${from}`);
        out.push(...rows.map((r) => r.data));
        if (rows.length < size) return out;
      }
    }),
  };
}
