"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";

const subjects = ["Bug Report", "General Question", "Feature Suggestion", "Account Issue", "Gigs & Events", "Community", "Other"];
const field = "w-full rounded-lg bg-line px-3 py-2";
export default function Support() {
  const [email, setEmail] = useState(""), [subject, setSubject] = useState(subjects[0]), [message, setMessage] = useState(""), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy || !message.trim()) return;
    if (!db) { window.open(`mailto:musisupport@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`From: ${email}\n\n${message}`)}`); return setNote("Press send in your email app to finish."); }
    setBusy(true);
    const { error } = await db.functions.invoke("support-email", { body: { email, subject, message } });
    setBusy(false); setNote(error ? "Your message wasn’t sent. Please try again or email musisupport@gmail.com." : "Message sent! 💜"); if (!error) setMessage("");
  };
  return (
    <main className="mx-auto max-w-xl p-6"><form onSubmit={send} className="glass space-y-3 p-5"><h1 className="text-3xl font-bold">Contact support</h1>
      <input required type="email" aria-label="Your email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      <select aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className={field}>{subjects.map((s) => <option key={s}>{s}</option>)}</select>
      <textarea required maxLength={4000} rows={6} aria-label="Message" placeholder="Message" value={message} onChange={(e) => setMessage(e.target.value)} className={field} />
      <button disabled={busy} className="w-full rounded-lg bg-purple py-2 font-semibold">{busy ? "Sending…" : "Send Message"}</button><p aria-live="polite">{note}</p></form></main>
  );
}
