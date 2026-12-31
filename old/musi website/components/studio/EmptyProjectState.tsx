import { motion } from "framer-motion";
import { Mic, Plus, Upload } from "lucide-react";
import type { Kind } from "@/lib/store";
const big = "flex w-44 cursor-pointer flex-col items-center gap-3 rounded-2xl border border-line bg-panel p-6 font-semibold hover:border-purple";
export default function EmptyProjectState({ onRecord, onAdd, onImport }: { onRecord: () => void; onAdd: (k: Kind) => void; onImport: (f: File) => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="m-auto p-6 text-center">
      <h2 className="text-2xl font-bold">Your project is empty</h2>
      <p className="mb-6 text-slate-400">Start by recording audio or adding a track</p>
      <div className="flex flex-wrap items-start justify-center gap-4">
        <button className={big} onClick={onRecord}><Mic size={32} className="text-red-400" />Record Audio</button>
        <div className={big}><Plus size={32} className="text-purple" />Add Track
          <div className="grid grid-cols-2 gap-1 text-xs">{(["Audio", "MIDI", "Instrument", "Loop"] as Kind[]).map((k) => <button key={k} className="rounded bg-line px-2 py-1 hover:bg-purple" onClick={() => onAdd(k)}>{k}</button>)}</div>
        </div>
        <label className={big}><Upload size={32} className="text-teal" />Import Audio<input type="file" accept="audio/*" className="sr-only" onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} /></label>
      </div>
    </motion.div>
  );
}
