import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { createHash } from "node:crypto";
import { supabaseStore } from "./supabase.mjs";

/** `npm run dev`: the same server code, saving to Supabase when .env has its key, otherwise to one local file (username "admin", password from .env). */
export function devApi(file, { ADMIN_PASSWORD: password = "", SUPABASE_URL, SUPABASE_SECRET_KEY }) {
  const read = () => {
    try {
      return JSON.parse(readFileSync(file, "utf8"));
    } catch {
      return {};
    }
  };
  const write = (all) => (mkdirSync(dirname(file), { recursive: true }), writeFileSync(file, JSON.stringify(all)));
  const tag = (d) => createHash("sha1").update(JSON.stringify(d)).digest("hex");
  const store = supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY) || {
    secret: "local:" + password,
    checkAdmin: async (name, given) => (password && name === "admin" && given === password ? "local" : null),
    adminStamp: async (name) => (password && name === "admin" ? "local" : undefined),
    hasAdmin: async () => !!password,
    get: async (key) => ((d) => (d === undefined ? null : { data: d, etag: tag(d) }))(read()[key]),
    async set(key, data, { etag, isNew } = {}) {
      const all = read();
      if ((isNew && key in all) || (etag && tag(all[key]) !== etag)) return false;
      write({ ...all, [key]: data });
      return true;
    },
    del: async (key) => write((({ [key]: _, ...rest }) => rest)(read())),
    list: async (prefix) => Object.entries(read()).filter(([k]) => k.startsWith(prefix)).map(([, d]) => d),
  };
  return {
    name: "akr-dev-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith("/api/")) return next();
        const chunks = [];
        for await (const c of req) chunks.push(c);
        const { handle } = await server.ssrLoadModule("/server/api.mjs");
        const request = new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: Object.entries(req.headers).filter(([, v]) => typeof v === "string"), body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) });
        const r = await handle(request, { store, ip: req.socket.remoteAddress });
        res.writeHead(r.status, Object.fromEntries(r.headers));
        res.end(Buffer.from(await r.arrayBuffer()));
      });
    },
  };
}
