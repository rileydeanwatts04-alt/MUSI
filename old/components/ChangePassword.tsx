"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";

export default function ChangePassword() {
  const [current, setCurrent] = useState(""), [next, setNext] = useState(""), [again, setAgain] = useState(""), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  if (!db) return null;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) return setNote("Use at least 8 characters.");
    if (next !== again) return setNote("The new passwords don’t match.");
    if (next === current) return setNote("Choose a password you haven’t been using.");
    setBusy(true); setNote("Saving…");
    const email = (await db!.auth.getUser()).data.user?.email;
    // Signing in again proves the person at the keyboard knows the current password.
    const check = email ? await db!.auth.signInWithPassword({ email, password: current }) : null;
    if (!check || check.error) { setBusy(false); return setNote(check ? "Your current password is wrong." : "Sign in first."); }
    const { error } = await db!.auth.updateUser({ password: next });
    setBusy(false);
    if (error) return setNote(error.message);
    await db!.auth.signOut({ scope: "others" });
    setCurrent(""); setNext(""); setAgain(""); setNote("Password changed. Other devices have been signed out.");
  };
  const fields = [["Current password", current, setCurrent, "current-password"], ["New password", next, setNext, "new-password"], ["New password again", again, setAgain, "new-password"]] as const;
  return (
    <form onSubmit={save} className="glass space-y-3 p-4"><h2 className="font-semibold">Change password</h2>
      {fields.map(([label, value, set, auto]) => <input key={label} type="password" required autoComplete={auto} aria-label={label} placeholder={label} value={value} onChange={(e) => set(e.target.value)} className="w-full rounded-lg bg-line px-3 py-2" />)}
      <button disabled={busy} className="chip !bg-purple">Change password</button><p aria-live="polite" className="text-purple">{note}</p></form>
  );
}
