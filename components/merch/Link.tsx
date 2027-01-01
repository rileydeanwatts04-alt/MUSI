"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Shirt } from "lucide-react";
import { call } from "@/lib/explore";
// On the Admin page, for the founder only: the way in to the shop while it's hidden.
export default function MerchLink() {
  const [s, setS] = useState<{ open: boolean; founder: boolean } | null>(null); useEffect(() => { call<{ open: boolean; founder: boolean }>("merch_get").then(({ data }) => setS(data)); }, []);
  return s?.founder ? <section className="glass space-y-3 p-5"><h2 className="flex items-center gap-2 text-lg font-semibold"><Shirt className="text-purple" />Merch</h2><p>{s.open ? "The shop’s open." : "Hidden from everyone. Open the shop when you’re ready and it’ll show in the menu."}</p><Link href="/merch" className="chip w-fit !px-5">Set up the shop</Link></section> : null;
}
