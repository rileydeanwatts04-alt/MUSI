"use client";
import { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { roleOf, useAuth } from "@/lib/auth";

export default function Login() {
  const router = useRouter();
  const { user, admins, signIn, signOut } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [creating, setCreating] = useState(false), [error, setError] = useState("");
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
  const role = roleOf(user, admins), field = "w-full rounded-lg bg-line px-3 py-2";
  return (
    <div className="glass mx-auto mt-10 max-w-sm space-y-3 p-6 text-center">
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
        e.preventDefault(); setBusy(true); setError("");
        const problem = await signIn(email, password, creating, name);
        setBusy(false); setError(problem);
        if (!problem) router.push("/home"); else if (problem.startsWith("Check your email")) setCreating(false);
      }}>
        <h1 className="text-2xl font-bold">{creating ? "Create your account" : "Sign in to Musi"}</h1>
        {creating && <input required maxLength={40} aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className={field} />}
        <input required type="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <input required type="password" aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <button disabled={busy} className="w-full rounded-lg bg-purple py-2 font-semibold">{busy ? "One moment…" : creating ? "Create account" : "Sign in"}</button>
        {!creating && db && <button type="button" className="block w-full text-sm text-slate-400 underline" onClick={forgot}>Forgot your password?</button>}
        <button type="button" className="text-sm text-slate-300 underline" onClick={() => { setCreating(!creating); setError(""); }}>{creating ? "I already have an account" : "Create an account"}</button>
        <p role="alert" className="text-amber-300">{error}</p>
      </form>}
    </div>
  );
}
