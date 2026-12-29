import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { devApi } from "./server/dev.mjs";
import { NOT_FOUND, ROUTES, SITE } from "./src/routes.js";

// Serves src/data/prices.json at /data/prices.json, so prices can be updated on
// a deployed site by replacing that one file, with no rebuild needed.
const priceFile = () => {
  const read = () => readFileSync(new URL("./src/data/prices.json", import.meta.url), "utf8");
  return {
    name: "akr-price-file",
    configureServer(server) {
      server.middlewares.use("/data/prices.json", (_, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(read());
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "data/prices.json", source: read() });
    },
  };
};

// Writes a real HTML file for every page (about.html is served at /about), each
// with its own title and description, plus 404.html and a sitemap.
const pageFiles = (adminOnly) => {
  let out;
  const code = {}; // page file name -> its script files
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const put = (html, pattern, value) => {
    if (!pattern.test(html)) throw new Error(`index.html no longer matches ${pattern}`);
    return html.replace(pattern, (_, a, b) => a + value + b);
  };
  return {
    name: "akr-page-files",
    apply: "build",
    configResolved: (c) => void (out = join(c.root, c.build.outDir)),
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).filter((x) => x.type === "chunk");
      const entry = chunks.find((x) => x.isEntry);
      for (const c of chunks) {
        const page = c.facadeModuleId?.match(/\/(\w+)\.jsx$/)?.[1];
        if (page) code[page] = [c.fileName, ...c.imports].filter((f) => f !== entry.fileName && !entry.imports.includes(f));
      }
    },
    closeBundle() {
      const home = readFileSync(join(out, "index.html"), "utf8");
      const FILES = { home: "HomePage", about: "AboutPage", products: "ProductsPage", farmers: "FarmersPage", contact: "ContactPage", admin: "AdminPanel", missing: "NotFoundPage" };
      // Lets the browser fetch the page's own code alongside the main script.
      const preload = (h, id) => {
        if (!code[FILES[id]]) throw new Error(`No script found for the ${id} page`);
        return h.replace("</head>", code[FILES[id]].map((f) => `  <link rel="modulepreload" crossorigin href="/${f}">\n  `).join("") + "</head>");
      };
      if (!adminOnly) writeFileSync(join(out, "index.html"), preload(home, "home"));
      for (const r of adminOnly ? ROUTES.filter((x) => x.id === "admin") : [...ROUTES.filter((x) => x.id !== "home"), NOT_FOUND]) {
        let h = home.replace(/\s*<link rel="preload" as="image"[^>]*>/g, ""); // hero pictures, only on the home page
        h = put(h, /(<title>)[^<]*(<\/title>)/, esc(r.title));
        h = put(h, /(<meta name="description" content=")[^"]*(")/, esc(r.description));
        h = put(h, /(<meta property="og:title" content=")[^"]*(")/, esc(r.title));
        h = put(h, /(<meta property="og:description" content=")[^"]*(")/, esc(r.description));
        h = put(h, /(<meta property="og:url" content=")[^"]*(")/, SITE + r.path);
        h = r.hidden ? put(h, /()<link rel="canonical"[^>]*>()/, '<meta name="robots" content="noindex" />') : put(h, /(<link rel="canonical" href=")[^"]*(")/, SITE + r.path);
        for (const name of adminOnly ? ["index", "admin"] : [r.path.slice(1)]) writeFileSync(join(out, name + ".html"), preload(h, r.id));
      }
      if (adminOnly) return;
      const urls = ROUTES.filter((r) => !r.hidden).map((r) => `  <url><loc>${SITE}${r.path}</loc></url>`).join("\n");
      writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
    },
  };
};

export default defineConfig(({ mode }) => ({
  // The admin password and Supabase key are only read by the local server; it never reaches the browser code.
  plugins: [react(), tailwindcss(), priceFile(), pageFiles(loadEnv(mode, process.cwd(), "VITE_").VITE_ADMIN_ONLY === "true"), devApi(".netlify/dev-data.json", loadEnv(mode, process.cwd(), ["ADMIN_", "SUPABASE_"]))],
  build: { chunkSizeWarningLimit: 1100 }, // three.js, loaded lazily after first paint
}));
