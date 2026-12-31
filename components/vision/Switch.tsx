"use client";
import { useRouter } from "next/navigation";
import { useCall } from "@/lib/explore";
import { next, type Home } from "@/lib/vision";
import { go, Logo, StageBox } from "./Bits";
// musiVISION on the Admin page: turn it on, or go and run it.
export default function Switch() {
  const { data } = useCall<Home>("vision_home"), router = useRouter(), s = data?.show; if (!data?.admin) return null; const on = s?.status === "on";
  return <StageBox><Logo /><p className="mt-3 text-xl font-bold">{on ? `${s.title}: ${next(s, Date.now()).say.toLowerCase()}` : "It’s not running"}</p><p className="mt-1">{on ? `${s.entries.length ? `${s.entries.length} countries. ` : ""}Pick artists, start shows and check votes.` : "Set the dates, then open applications to everyone on Musi."}</p><button className={`${go} mt-5`} onClick={() => router.push("/vision?tab=desk")}>{on ? "Run musiVISION" : "Activate musiVISION"}</button></StageBox>;
}
