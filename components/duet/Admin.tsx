"use client";
import { useCallback, useEffect, useState } from "react";
import { UsersRound } from "lucide-react";
import { call } from "@/lib/explore";
type State = { open: boolean; staff: boolean };
// On the Admin page: close Duet for everyone if something goes wrong.
export default function DuetAdmin() {
  const [s, setS] = useState<State | null>(null), [note, setNote] = useState(""), load = useCallback(() => call<State>("duet_get").then(({ data }) => setS(data)), []); useEffect(() => { load(); }, [load]);
  if (!s?.staff) return null;
  return <section className="glass space-y-3 p-5"><h2 className="flex items-center gap-2 text-lg font-semibold"><UsersRound className="text-purple" />Duet, friendly matching</h2><p>{s.open ? "Open to every member." : "Closed. Nobody can use it."} Reports show up below with the others.</p><p role="status" className="text-purple empty:hidden">{note}</p><button className={`chip !px-5 ${s.open ? "" : "!bg-purple"}`} onClick={async () => { const { error } = await call("duet_switch", { yes: !s.open }); setNote(error); load(); }}>{s.open ? "Close Duet" : "Open Duet"}</button></section>;
}
