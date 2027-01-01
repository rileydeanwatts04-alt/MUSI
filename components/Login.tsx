"use client";
import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { db } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { roleOf, useAuth } from "@/lib/auth";

export default function Login({ start, agreed = true, onAgree }: { start?: "new" | "in"; agreed?: boolean; onAgree?: () => void }) {
  const router = useRouter();
  const { user, admins, signIn, signOut } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [creating, setCreating] = useState(start === "new"), [tick, setTick] = useState(false), [see, setSee] = useState(false), [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(false), [code, setCode] = useState("");
  const forgot = async () => {
    if (!email.includes("@")) return setError("Type your email above first.");
    const { error: e } = await db!.auth.resetPasswordForEmail(email.trim());
    if (e) return setError(e.message);
    setPassword(""); setResetting(true); setError("If that email has an account, a code is on its way. Type it below with a new password.");
  };
  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters for the new password.");
    setBusy(true);
    const { error: bad } = await db!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "recovery" });
    const failed = bad ?? (await db!.auth.updateUser({ password })).error;
    setBusy(false);
    if (failed) return setError(bad ? "That code is wrong or has expired." : failed.message);
    setResetting(false); router.push("/home");
  };
  const role = roleOf(user, admins), field = "w-full rounded-xl bg-line px-4 py-3 text-base";
  return (
    <div className={`glass mx-auto max-w-sm space-y-3 p-6 text-center ${start ? "mt-4" : "mt-10"}`}>
      <img src="/wordmark.png" alt="Musi" className="mx-auto w-48" />
      {user ? <>
        <h1 className="text-xl font-bold">Signed in</h1><p>{user}</p><p className="text-purple">{role}</p>
        {role !== "Member" && <Link href="/admin" className="block rounded-lg bg-purple py-2 font-semibold">Open admin panel</Link>}
        <button className="chip mx-auto" onClick={() => { signOut(); setPassword(""); }}>Sign out</button>
      </> : resetting ? <form className="space-y-3" onSubmit={reset}>
        <h1 className="text-2xl font-bold">Reset your password</h1>
        <input required inputMode="numeric" autoComplete="one-time-code" aria-label="Code from the email" placeholder="Code from the email" value={code} onChange={(e) => setCode(e.target.value)} className={field} />
        <input required type="password" autoComplete="new-password" aria-label="New password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <button disabled={busy} className="w-full rounded-lg bg-purple py-2 font-semibold">Save new password</button>
        <button type="button" className="text-sm text-slate-300 underline" onClick={() => { setResetting(false); setError(""); }}>Back to sign in</button>
        <p role="alert" className="text-amber-300">{error}</p>
      </form> : <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault(); if (!agreed && !tick) return setError("Tick the box to agree to the terms first."); if (creating && password.length < 8) return setError("Use at least 8 characters for your password."); if (!agreed) onAgree?.(); setBusy(true); setError("");
        const problem = await signIn(email, password, creating, name);
        setBusy(false); setError(problem);
        if (!problem) router.push("/home"); else if (problem.startsWith("Check your email")) setCreating(false);
      }}>
        <h1 className="text-2xl font-bold">{creating ? "Create your account" : "Sign in to Musi"}</h1>
        {creating && <input required maxLength={40} aria-label="Your name" placeholder="Your name or artist name" autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} className={field} />}
        <input required type="email" autoComplete="username" inputMode="email" autoCapitalize="none" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <div className="relative"><input required type={see ? "text" : "password"} autoComplete={creating ? "new-password" : "current-password"} autoCapitalize="none" aria-label="Password" placeholder={creating ? "Password (8 characters or more)" : "Password"} value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} !pr-12`} /><button type="button" aria-pressed={see} aria-label="Show password" className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-300" onClick={() => setSee(!see)}>{see ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>
        {!agreed && <label className="flex items-start gap-3 text-left text-sm"><input type="checkbox" checked={tick} onChange={(e) => setTick(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" /><span>I’m 13 or over, and I agree to the <Link href="/terms" target="_blank" className="underline">Terms of Service</Link> and <Link href="/privacy" target="_blank" className="underline">privacy policy</Link></span></label>}
        <button disabled={busy} className="w-full rounded-full bg-purple py-3.5 text-base font-bold disabled:opacity-60">{busy ? "One moment…" : creating ? "Create account" : "Sign in"}</button>
        {!creating && db && <button type="button" className="block w-full text-sm text-slate-400 underline" onClick={forgot}>Forgot your password?</button>}
        <button type="button" className="text-sm text-slate-300 underline" onClick={() => { setCreating(!creating); setError(""); }}>{creating ? "I already have an account" : "Create an account"}</button>
        <p role="alert" className="text-amber-300">{error}</p>
      </form>}
    </div>
  );
}
