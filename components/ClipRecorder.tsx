"use client";
import { useEffect, useRef, useState } from "react";
import { NORMAL } from "@/lib/audio";
import { Mic, Music, Square, Trash2 } from "lucide-react";

const TYPES: Record<string, string> = { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm", "audio/ogg": "ogg" };
export type Clip = { blob: Blob; type: string; ext: string; url: string };

// Record a clip or choose a file. The parent uploads it when the post is sent.
export default function ClipRecorder({ clip, onClip, onNote, max = NORMAL }: { max?: number; clip: Clip | null; onClip: (c: Clip | null) => void; onNote: (t: string) => void }) {
  const rec = useRef<MediaRecorder | null>(null), [seconds, setSeconds] = useState(-1);
  useEffect(() => { if (seconds < 0) return; if (seconds >= 120) { rec.current?.stop(); return; } const t = setTimeout(() => setSeconds(seconds + 1), 1000); return () => clearTimeout(t); }, [seconds]);
  useEffect(() => () => { if (rec.current?.state === "recording") rec.current.stop(); }, []);
  const accept = (blob: Blob) => {
    const type = blob.type.split(";")[0].replace("video/", "audio/").replace("audio/mp3", "audio/mpeg"), ext = TYPES[type];
    if (!ext) return onNote("Use an MP3, M4A, WAV or OGG file.");
    if (blob.size > max) return onNote(max > 2e7 ? "Songs can be up to 50 MB. Try an MP3." : "Songs can be up to 10 MB. Try an MP3, or get up to 50 MB with musi+ Artist.");
    if (clip) URL.revokeObjectURL(clip.url);
    onNote(""); onClip({ blob, type, ext, url: URL.createObjectURL(blob) });
  };
  const record = async () => {
    if (rec.current?.state === "recording") return rec.current.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }), parts: Blob[] = [], r = new MediaRecorder(stream);
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setSeconds(-1); accept(new Blob(parts, { type: r.mimeType || "audio/webm" })); };
      rec.current = r; r.start(); setSeconds(0);
    } catch { onNote("Allow the microphone to record a clip."); }
  };
  if (clip) return <div className="mb-3 flex items-center gap-2"><audio controls src={clip.url} className="h-10 min-w-0 flex-1" /><button type="button" aria-label="Remove clip" onClick={() => { URL.revokeObjectURL(clip.url); onClip(null); }}><Trash2 size={18} /></button></div>;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <button type="button" onClick={record} aria-pressed={seconds >= 0} className={`chip ${seconds >= 0 ? "!bg-red-600" : ""}`}>{seconds >= 0 ? <><Square size={16} />Stop {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</> : <><Mic size={16} />Record a clip</>}</button>
      <label className="chip cursor-pointer"><Music size={16} />Add a song<input type="file" accept="audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) accept(f); }} /></label>
    </div>
  );
}
