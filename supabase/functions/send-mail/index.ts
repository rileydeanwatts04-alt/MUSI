// Sends an email from musisupport@gmail.com, whichever admin presses Send. Admins only.
// The founder saves a Google app password in the admin panel. It is tried first, locked in the vault, and never sent back.
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info" };
const US = "musisupport@gmail.com";
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const gmail = (pass: string) => nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: US, pass } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = Deno.env.get("SUPABASE_URL")!, token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, ""), db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return reply(401, { error: "Sign in first." });
  const { data: me } = await db.from("profiles").select("role,banned_until").eq("id", user.id).maybeSingle();
  if (!me || !["admin", "founder"].includes(me.role) || (me.banned_until && new Date(me.banned_until) > new Date())) return reply(403, { error: "Only admins can send email." });
  const { check, setkey, to, subject, body, request } = await req.json().catch(() => ({}));
  if (setkey !== undefined) {
    if (me.role !== "founder") return reply(200, { error: "Only the founder can connect the Musi email." });
    const k = typeof setkey === "string" ? setkey.replace(/\s/g, "") : "";
    if (!/^[a-z]{16}$/i.test(k)) return reply(200, { error: "That isn't an app password. It's 16 letters that Google makes for you, not the password you sign in with." });
    try { await gmail(k).verify(); } catch (e) { console.error("Gmail check:", (e as { code?: string }).code); return reply(200, { error: (e as { code?: string }).code === "EAUTH" ? "Google refused it. Make sure you were signed in as musisupport@gmail.com when you made it." : "Couldn't reach Google. Try again in a minute." }); }
    const { error } = await db.rpc("mail_key", { fresh: k });
    return reply(200, error ? { error: "That didn't save. Try again." } : { ok: true });
  }
  const { data: saved } = await db.rpc("mail_key"), pass = (saved ?? Deno.env.get("GMAIL_APP_PASSWORD") ?? "").replace(/\s/g, "");
  if (check) return reply(200, { ready: !!pass });
  if (!pass) return reply(200, { error: "The Musi email isn't connected yet. The founder can connect it in the Support inbox." });
  if (typeof to !== "string" || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to) || to.length > 200 || typeof subject !== "string" || !subject.trim() || subject.length > 150 || /[\r\n]/.test(subject) || typeof body !== "string" || !body.trim() || body.length > 5000) return reply(200, { error: "Check the email address, subject and message." });
  // Keeps the account well inside Gmail's daily limit.
  const { count } = await db.from("sent_emails").select("id", { count: "exact", head: true }).gt("created_at", new Date(Date.now() - 864e5).toISOString());
  if ((count ?? 0) >= 200) return reply(200, { error: "Musi has sent 200 emails today, which is the limit. Try tomorrow." });
  try {
    await gmail(pass).sendMail({ from: `"Musi Support" <${US}>`, replyTo: US, to, subject: subject.trim(), text: body.trim() });
  } catch (e) {
    console.error("Gmail:", (e as Error).message);
    return reply(200, { error: (e as { code?: string }).code === "EAUTH" ? "Google refused the app password. The founder needs to connect the Musi email again." : "Google didn't accept the email. Try again in a minute." });
  }
  const id = typeof request === "string" && /^[0-9a-f-]{36}$/.test(request) ? request : null;
  await db.from("sent_emails").insert({ staff: user.id, recipient: to, subject: subject.trim(), body: body.trim(), request: id });
  if (id) await db.from("support_requests").update({ status: "resolved" }).eq("id", id);
  return reply(200, { ok: true });
});
