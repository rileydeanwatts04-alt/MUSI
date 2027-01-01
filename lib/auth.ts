"use client";
import { forget } from "./alerts";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { db } from "./supabase";
import { inApp, tell, web } from "./phone";

// Accounts live in this browser only. Real security needs a server that checks passwords.
export const FOUNDER = "rileydeanwatts04@gmail.com";
const sha = async (v: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))), (b) => b.toString(16).padStart(2, "0")).join("");
type Auth = {
  user: string; accounts: Record<string, string>; admins: string[];
  why?: string; banned: Record<string, number>; ban: (email: string, days: number | null) => void;
  signIn: (email: string, password: string, create: boolean, name?: string) => Promise<string>;
  signOut: () => void; toggleAdmin: (email: string) => void;
};
export const useAuth = create<Auth>()(persist((set, get) => ({
  user: "", accounts: {}, admins: [], banned: {},
  ban: (raw, days) => {
    const { user, admins, banned } = get(), email = raw.trim().toLowerCase(), staff = user === FOUNDER || admins.includes(user);
    if (!staff || email === FOUNDER || email === user || (admins.includes(email) && user !== FOUNDER)) return;
    const next = { ...banned };
    if (days === null) delete next[email]; else next[email] = days ? Date.now() + days * 864e5 : 0;
    set({ banned: next });
  },
  signIn: async (raw, password, creating, name = "") => {
    const email = raw.trim().toLowerCase();
    if (db) {
      const { data, error } = creating ? await db.auth.signUp({ email, password, options: { data: { name: name.trim().slice(0, 40) }, emailRedirectTo: web() && location.protocol === "https:" ? `${location.origin}/home` : undefined } }) : await db.auth.signInWithPassword({ email, password });
      if (error) return error.message === "Invalid login credentials" ? "Wrong email or password." : error.message;
      if (!data.session) return "Check your email, press the confirmation link, then come back here and sign in.";
      const role = (await db.from("profiles").select("role").eq("id", data.user!.id).single()).data?.role;
      set({ user: email, admins: role === "admin" ? [email] : [] }); return "";
    }
    if (!crypto.subtle) return "Restart Musi and try again.";
      const hash = await sha(`${email}:${password}`), saved = get().accounts[email];
      if (creating) {
        if (saved) return "That account already exists. Sign in instead.";
        if (password.length < 6) return "Use at least 6 characters.";
        set({ accounts: { ...get().accounts, [email]: hash } });
      } else if (saved !== hash) return "Wrong email or password.";
    set({ user: email }); return "";
  },
  signOut: () => { if (inApp()) return tell({ type: "signout" }); forget().finally(() => db?.auth.signOut()); set({ user: "" }); },
  toggleAdmin: (email) => {
    const { user, admins } = get();
    if (user === FOUNDER && email !== FOUNDER) set({ admins: admins.includes(email) ? admins.filter((x) => x !== email) : [...admins, email] });
  },
}), { name: "musi-auth" }));
export const roleOf = (email: string, admins: string[]) => (email === FOUNDER ? "Founder" : admins.includes(email) ? "Admin" : email ? "Member" : "");
