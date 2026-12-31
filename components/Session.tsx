"use client";
import { useEffect } from "react";
import { db } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useStudio } from "@/lib/store";
import { startPhone, startWeb } from "@/lib/phone";
import { BUILD } from "@/lib/build";
import { useGift } from "@/lib/gift";
import { clearPremium, usePremium } from "@/lib/premium";

// The real Supabase session decides who is signed in and what their role is.
let claimed = "";
export default function Session() {
  useEffect(() => { startPhone(); startWeb(BUILD); }, []);
  useEffect(() => {
    if (!db) return;
    const sync = async () => {
      const user = (await db!.auth.getSession()).data.session?.user;
      if (!user) { clearPremium(); claimed = ""; useGift.setState({ no: 0 }); return useAuth.setState({ user: "", admins: [] }); }
      usePremium.getState().load(); if (claimed !== user.id) { claimed = user.id; db!.rpc("founding_claim").then(({ data }) => { const d = data as { no: number; new: boolean; gift?: boolean } | null; if (d?.gift) useGift.setState({ no: d.no }); if (d?.new) dispatchEvent(new CustomEvent("musi-founding", { detail: d.no })); }); }
      const email = user.email!.toLowerCase(), { data: me, error } = await db!.from("profiles").select("name,role,banned_until,avatar,tags,badges,bio,pronouns,location").eq("id", user.id).maybeSingle();
      if (error) return;
      if (!me) return useAuth.setState({ user: email, admins: [] });
      // Details typed before profiles were stored online: move them to the account once, for the same person only.
      const old = useStudio.getState().me, before = useAuth.getState().user, rescue: Record<string, string> = {};
      let moved = true; try { moved = !!localStorage.getItem("musi-profile-online"); } catch {}
      if (!moved && before === email) {
        if (!me.bio && old.bio && old.bio !== "Tell people about your music.") rescue.bio = old.bio.slice(0, 500);
        if (!me.pronouns && old.pronouns) rescue.pronouns = old.pronouns.slice(0, 40);
        if (!me.location && old.location) rescue.location = old.location.slice(0, 80);
      }
      const saved = !Object.keys(rescue).length || !(await db!.from("profiles").update(rescue).eq("id", user.id)).error;
      if (saved) try { localStorage.setItem("musi-profile-online", "1"); } catch {}
      const now = { ...me, ...rescue };
      useStudio.setState({ me: { name: now.name, avatar: now.avatar || undefined, tags: now.tags ?? [], bio: now.bio, pronouns: now.pronouns, location: now.location } });
      useAuth.setState({ user: email, admins: me && me.role !== "member" ? [email] : [], banned: me?.banned_until && new Date(me.banned_until) > new Date() ? { [email]: new Date(me.banned_until).getTime() } : {} });
      if (me.banned_until && new Date(me.banned_until) > new Date()) db!.rpc("my_ban").then(({ data }) => useAuth.setState({ why: data ?? "" }));
      if (me?.badges?.length) useStudio.setState({ badges: { ...useStudio.getState().badges, [me.name || "me"]: me.badges } });
    };
    sync(); const t = setInterval(() => { if (!document.hidden) sync(); }, 120000);
    const { data } = db.auth.onAuthStateChange(() => { setTimeout(sync, 0); });
    return () => { clearInterval(t); data.subscription.unsubscribe(); };
  }, []);
  return null;
}
