"use client";
import { useRouter } from "next/navigation";
import { useStudio } from "@/lib/store";
import { button } from "./ui";
export default function Projects({ filter = "" }) {
  const { projects, open, removeProject } = useStudio(), router = useRouter();
  const found = projects.filter((p) => p.name.toLowerCase().includes(filter.toLowerCase()));
  if (!found.length) return <p className="text-slate-400">No saved projects here yet. Pick a preset in the Studio to start one.</p>;
  return <>{found.map((p) => <div key={p.id} className="flex justify-between"><span className="mr-auto">{p.name} ({p.tracks.length} tracks)</span><button className="mr-2 text-red-400" onClick={() => { if (confirm(`Delete ${p.name}?`)) removeProject(p.id); }}>Delete</button><button className={button} onClick={() => { open(p); router.push(`/studio?id=${p.id}`); }}>Open</button></div>)}</>;
}
