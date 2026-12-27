import { PATCHES } from "@/lib/patches";
export default function PatchNotes() {
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-3xl font-bold">Patch notes</h1>
      {PATCHES.map((p) => <article key={p.version} className="glass p-4"><p className="text-purple">Version {p.version}</p><h2 className="text-lg font-semibold">{p.title}</h2><ul className="list-disc pl-5 text-slate-300">{p.changes.map((c) => <li key={c}>{c}</li>)}</ul></article>)}
    </main>
  );
}
