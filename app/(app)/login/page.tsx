"use client";
import { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useStudio } from "@/lib/store";
import { roleOf, useAuth } from "@/lib/auth";

export default function Login() {
  const router = useRouter();
  const { user, admins, signIn, signOut } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [creating, setCreating] = useState(() => !Object.keys(useAuth.getState().accounts).length), [error, setError] = useState("");
  const role = roleOf(user, admins), field = "w-full rounded-lg bg-line px-3 py-2";
  return (
    <div className="glass mx-auto mt-10 max-w-sm space-y-3 p-6 text-center">
      <img src="/logo.png" alt="Musi" className="mx-auto h-24 w-24" />
      {user ? <>
        <h1 className="text-xl font-bold">Signed in</h1><p>{user}</p><p className="text-purple">{role}</p>
        {role !== "Member" && <Link href="/admin" className="block rounded-lg bg-purple py-2 font-semibold">Open admin panel</Link>}
        <button className="chip mx-auto" onClick={() => { signOut(); setPassword(""); }}>Sign out</button>
      </> : <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); const problem = await signIn(email, password, creating); setError(problem); if (!problem) { if (creating && name.trim()) useStudio.setState({ me: { ...useStudio.getState().me, name: name.trim() } }); if (name.trim()) { const u = (await db?.auth.getUser())?.data.user; if (u) await db!.from("profiles").update({ name: name.trim().slice(0, 40) }).eq("id", u.id); } router.push("/home"); } }}>
        <h1 className="text-2xl font-bold">{creating ? "Create your account" : "Sign in to Musi"}</h1>
        {creating && <input required aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className={field} />}
        <input required type="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <input required type="password" aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <button className="w-full rounded-lg bg-purple py-2 font-semibold">{creating ? "Create account" : "Sign in"}</button>
        <button type="button" className="text-sm text-slate-300 underline" onClick={() => { setCreating(!creating); setError(""); }}>{creating ? "I already have an account" : "Create an account"}</button>
        <p role="alert" className="text-red-400">{error}</p>
      </form>}
    </div>
  );
}
