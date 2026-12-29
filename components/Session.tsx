"use client";
import { useEffect } from "react";
import { db } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useStudio } from "@/lib/store";

// The real Supabase session decides who is signed in and what their role is.
export default function Session() {
  useEffect(() => {
    if (!db) return;
    const sync = async () => {
      const user = (await db!.auth.getSession()).data.session?.user;
      if (!user) return useAuth.setState({ user: "", admins: [] });
      const email = user.email!.toLowerCase(), me = (await db!.from("profiles").select("name,role,banned_until").eq("id", user.id).single()).data;
      useAuth.setState({ user: email, admins: me && me.role !== "member" ? [email] : [], banned: me?.banned_until && new Date(me.banned_until) > new Date() ? { [email]: new Date(me.banned_until).getTime() } : {} });
      if (me) useStudio.setState({ me: { ...useStudio.getState().me, name: me.name } });
    };
    sync();
    const { data } = db.auth.onAuthStateChange(() => { setTimeout(sync, 0); });
    return () => data.subscription.unsubscribe();
  }, []);
  return null;
}
