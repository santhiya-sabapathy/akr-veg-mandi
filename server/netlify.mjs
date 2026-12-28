import { handle } from "./api.mjs";
import { supabaseStore } from "./supabase.mjs";

const { SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_PASSWORD } = process.env;
const store = supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY);

export default (req, context) => handle(req, { store, password: ADMIN_PASSWORD, ip: context.ip });
