// Saves a support message, then emails the team and the sender from musisupport@gmail.com.
// Emails need the Musi email connected in the admin panel. Without it the message is still saved in the admin panel's inbox.
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const subjects = ["Bug Report", "General Question", "Feature Suggestion", "Account Issue", "Gigs & Events", "Community", "Other"], US = "musisupport@gmail.com";
const reply = (status: number) => new Response("{}", { status, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const { email, subject, message } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || email.length > 200 || !subjects.includes(subject) || typeof message !== "string" || !message.trim() || message.length > 4000) return reply(400);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // One message per address each minute, and a daily cap on automatic emails, to limit abuse.
  const { count } = await db.from("support_requests").select("id", { count: "exact", head: true }).eq("email", email).gt("created_at", new Date(Date.now() - 60000).toISOString());
  if (count) return reply(429);
  if ((await db.from("support_requests").insert({ email, subject, message })).error) return reply(500);
  const { data: saved } = await db.rpc("mail_key"), pass = (saved ?? Deno.env.get("GMAIL_APP_PASSWORD") ?? "").replace(/\s/g, "");
  const { count: today } = await db.from("support_requests").select("id", { count: "exact", head: true }).gt("created_at", new Date(Date.now() - 864e5).toISOString());
  if (pass && (today ?? 0) <= 100) try {
    const mail = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: US, pass } }), from = `"Musi Support" <${US}>`;
    await mail.sendMail({ from, to: US, replyTo: email, subject: `Support: ${subject}`, text: `From: ${email}\n\n${message}` });
    await mail.sendMail({ from, to: email, subject: "We've got your message", text: "Hi,\n\nThanks for getting in touch with Musi. We've got your message, and someone from the team will email you back.\n\nIf you didn't write to us, you can ignore this email.\n\nThe Musi team" });
  } catch (e) { console.error("Gmail:", (e as Error).message); }
  return reply(200);
});
