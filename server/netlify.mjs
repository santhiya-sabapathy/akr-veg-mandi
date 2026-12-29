import { handle } from "./api.mjs";
import { supabaseStore } from "./supabase.mjs";

const { SUPABASE_URL, SUPABASE_SECRET_KEY, VITE_ADMIN_URL } = process.env;
const store = supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY);

export default (req, context) => handle(req, { store, adminElsewhere: !!VITE_ADMIN_URL, ip: context.ip });
