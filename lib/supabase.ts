import { createClient } from "@supabase/supabase-js";
import { inApp } from "./phone";
// Set these two in Vercel or Netlify. Both are safe to be public. Never use the service_role key here.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hhhbawzndqnnigjtlooa.supabase.co", key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_FsCzcqr90f4SuYkeiwg0jg_kKYFv1N4";
// Inside the phone app the app renews the sign-in, so the page never does. Two of them renewing at once would sign people out.
export const db = url && key ? createClient(url, key, inApp() ? { auth: { autoRefreshToken: false, detectSessionInUrl: false } } : {}) : null;
