"use client";
import { useMemo } from "react";
import { useCall } from "@/lib/explore";
import { AddGig, around, Grid, TownPick, useTown, type Gig } from "./Bits";
export default function Tonight() {
  const [town, setTown] = useTown();
  return <div className="space-y-5"><p className="text-slate-300">Gigs near you tonight, then the rest of the week. They’re listed by people on Musi and checked by the team.</p><TownPick town={town ?? ""} onTown={setTown} />{town ? <Near key={town} town={town} /> : town === "" && <p className="text-slate-400">Add your town to see what’s on.</p>}</div>;
}
function Near({ town }: { town: string }) {
  // Tonight runs until 5 in the morning.
  const [end, week] = useMemo(() => { const d = new Date(), e = new Date(d); if (d.getHours() >= 5) e.setDate(e.getDate() + 1); e.setHours(5, 0, 0, 0); return [+e, new Date(+e + 6 * 864e5).toISOString()]; }, []);
  const { data, note } = useCall<Gig[]>("gig_find", { j: { towns: around(town), to: week } }), tonight = data?.filter((g) => +new Date(g.starts) < end) ?? [], later = data?.filter((g) => +new Date(g.starts) >= end) ?? [];
  return <><p role="status" className="empty:hidden">{note}</p>{data && <><h2 className="text-2xl font-extrabold">Tonight near {town}</h2>{tonight.length ? <Grid list={tonight} /> : <AddGig words={`Nothing listed near ${town} tonight. Know about one?`} />}{!!later.length && <><h2 className="text-2xl font-extrabold">Later this week</h2><Grid list={later} /></>}</>}</>;
}
