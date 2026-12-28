// Needs secrets RESEND_API_KEY and MAIL_FROM (an address on a domain verified in Resend).
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const subjects = ["Bug Report", "General Question", "Feature Suggestion", "Account Issue", "Gigs & Events", "Community", "Other"];
const reply = (status: number) => new Response("{}", { status, headers: { ...cors, "Content-Type": "application/json" } });
const send = (to: string, subject: string, body: Record<string, string>) => fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: Deno.env.get("MAIL_FROM"), to, subject, ...body }) });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const { email, subject, message } = await req.json().catch(() => ({}));
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email) || email.length > 200 || !subjects.includes(subject) || typeof message !== "string" || !message.trim() || message.length > 4000) return reply(400);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // One request per address each minute: stops duplicates and limits abuse.
  const { count } = await db.from("support_requests").select("id", { count: "exact", head: true }).eq("email", email).gt("created_at", new Date(Date.now() - 60000).toISOString());
  if (count) return reply(429);
  if ((await db.from("support_requests").insert({ email, subject, message })).error) return reply(500);
  const team = await send("musisupport@gmail.com", `Support: ${subject}`, { text: `From: ${email}\n\n${message}` });
  const site = (await db.from("app_config").select("value").eq("key", "site_url").maybeSingle()).data?.value?.replace(/\/$/, "");
  const logo = site ? `<img src="${site}/wordmark.png" alt="Musi" width="220">` : `<h1 style="color:#c084fc">musi</h1>`;
  await send(email, "We've received your message! 💜", { html: `<div style="background:#0c0818;color:#fff;font-family:Arial;padding:24px;max-width:600px;margin:auto">${logo}<p>Hey friend! 💜</p><p>Thanks for contacting Musi Support!</p><p>We've successfully received your message, and someone from our team will take a look as soon as possible.</p><p>We'll get back to you shortly using the email address you provided.</p><p>In the meantime, thank you for being part of the Musi community. We're always happy to hear from you!</p><p>Keep making music,<br>The Musi Support Team 🎵</p><hr><p>Musi – Made for Musicians<br>TikTok: @musiformusicians<br>Support: musisupport@gmail.com<br>Your music. Your community. Your Musi.</p></div>` });
  return reply(team.ok ? 200 : 502);
});
