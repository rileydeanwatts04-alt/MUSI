"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Login from "@/app/(app)/login/page";
import TermsText from "@/lib/terms";
import { useAuth } from "@/lib/auth";
import { pay, usePremium } from "@/lib/premium";
import { inApp } from "@/lib/phone";

// Asks for the terms before the site can be used, and blocks banned accounts.
export default function Gate() {
  const path = usePathname(), user = useAuth((s) => s.user), banned = useAuth((s) => s.banned), why = useAuth((s) => s.why), signOut = useAuth((s) => s.signOut);
  const paying = usePremium((s) => !!s.sub && !s.sub.cancelling), [said, setSaid] = useState("");
  const [state, setState] = useState<"loading" | "ask" | "ok">("loading"), [agree, setAgree] = useState(false);
  useEffect(() => { try { setState(localStorage.getItem("musi-terms") === "1" ? "ok" : "ask"); } catch { setState("ask"); } }, []);
  const until = banned[user], blocked = until !== undefined && (until === 0 || until > Date.now());
  const accept = () => { try { localStorage.setItem("musi-terms", "1"); } catch {} setState("ok"); };
  if (state === "loading" || (inApp() && !blocked) || path.startsWith("/terms") || path.startsWith("/privacy") || (state === "ok" && !blocked && user)) return null;
  if (state === "ok" && !user) return <div className="cosmos fixed inset-0 z-[100] overflow-auto p-4"><Login /></div>;
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[100] flex items-center justify-center bg-[#07050e] p-4">
      <div className="glass flex max-h-[90dvh] w-full max-w-xl flex-col gap-3 p-5">
        {blocked ? <><h1 className="text-2xl font-bold">Your account is {until && until < 4e12 ? "suspended" : "banned"}</h1>{why && <p className="break-words"><b>Reason:</b> {why}</p>}<p>{until && until < 4e12 ? `You can come back on ${new Date(until).toLocaleString([], { dateStyle: "long", timeStyle: "short" })}.` : "This doesn’t have an end date."} If you think it’s a mistake, email musisupport@gmail.com.</p><div className="flex flex-wrap gap-2"><button className="chip w-fit" onClick={signOut}>Sign out</button>{paying && <button className="chip w-fit" onClick={async () => { const r = await pay("cancel"); setSaid(r.error ?? "Your musi+ membership is cancelled. You won’t be charged again."); usePremium.getState().load(); }}>Cancel my musi+ membership</button>}</div><p role="status" className="empty:hidden">{said}</p></>
          : <><div tabIndex={0} className="min-h-0 overflow-auto"><TermsText /></div>
            <label className="flex gap-2"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />I’m 13 or over, and I agree to the Terms of Service and <a href="/privacy" className="underline">privacy policy</a></label>
            <button disabled={!agree} onClick={accept} className="rounded-lg bg-purple py-2 font-semibold disabled:opacity-40">Enter Musi</button></>}
      </div>
    </div>
  );
}
