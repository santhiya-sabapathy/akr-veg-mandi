import { handle } from "../server/api.mjs";
import { supabaseStore } from "../server/supabase.mjs";

/* The server on Vercel. vercel.json sends every /api/... address here, with the rest of the address in ?route= */
const { SUPABASE_URL, SUPABASE_SECRET_KEY, VITE_ADMIN_ONLY, VITE_ADMIN_URL } = process.env;
const adminOnly = VITE_ADMIN_ONLY === "true";
const store = supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY);

async function run(req) {
  const url = new URL(req.url, "https://localhost");
  const route = url.searchParams.get("route") ?? url.pathname.replace(/^\/api\//, "");
  // The admin-only site has no enquiry forms, so it takes no enquiries.
  if (adminOnly && route === "enquiry") return Response.json({ error: "gone" }, { status: 404 });
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  const request = new Request(new URL("/api/" + route, "https://" + url.host), { method: req.method, headers: req.headers, body });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim(); // set by Vercel itself; visitors cannot fake it
  return handle(request, { store, adminElsewhere: !adminOnly && !!VITE_ADMIN_URL, ip });
}
export { run as GET, run as POST, run as PUT, run as PATCH, run as DELETE };
