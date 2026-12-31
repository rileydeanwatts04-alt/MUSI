// Launch reminders. GET ?email= adds someone to the list and sends them back to the website. POST (from Musi's own timer) emails people once Musi is out, then deletes their address.
// POST takes no instructions: it can only send this one email, only after launch, and only to people who asked.
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";
const SITE = "https://rileydeanwatts04-alt.github.io/MUSI/", US = "musisupport@gmail.com";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const go = (to: string) => new Response(null, { status: 303, headers: { Location: `${SITE}#${to}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
const say = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const STEPS = ["Download Musi for Windows or Mac from the website.", "Open it. Your computer asks you to confirm the first time, and the website shows you how.", "Read the terms, tick the box and press Enter Musi.", "Press Create an account, then add your name, email and a password.", "Check your email for a confirmation link and press it.", "Go back to Musi and sign in."];
const TEXT = `Hi,\n\nYou asked us to tell you when Musi is out. It's here, for Mac and Windows, and it's free to join.\n\nGet Musi: ${SITE}\n\nHow to sign up:\n${STEPS.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\nStuck? Reply to this email and we'll help.\n\nThis is the only email you'll get from this list. We delete your address from it once this is sent.\n\nThe Musi team`;
const HTML = `<!doctype html><html lang="en"><body style="margin:0;background:#f5f2fa;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#170f29"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden"><tr><td style="background:#1c1035;padding:34px 32px;color:#ffffff"><div style="font-size:26px;font-weight:bold">musi</div><h1 style="margin:22px 0 0;font-size:32px;line-height:1.15">Musi is out now</h1></td></tr><tr><td style="padding:30px 32px;font-size:16px;line-height:1.6"><p style="margin:0 0 22px">You asked us to tell you when Musi is out. It's here, for Mac and Windows, and it's free to join.</p><p style="margin:0 0 30px"><a href="${SITE}" style="display:inline-block;background:#6325cf;color:#ffffff;text-decoration:none;font-weight:bold;padding:15px 28px;border-radius:12px">Get Musi</a></p><h2 style="margin:0 0 10px;font-size:20px">How to sign up</h2><ol style="margin:0 0 24px;padding-left:22px">${STEPS.map((s) => `<li style="padding:5px 0">${s}</li>`).join("")}</ol><p style="margin:0 0 22px">Stuck? Reply to this email and we'll help.</p><p style="margin:0;font-size:14px;color:#5a5169">This is the only email you'll get from this list. We delete your address from it once this is sent.</p></td></tr></table></td></tr></table></body></html>`;
Deno.serve(async (req) => {
  if (req.method === "GET") {
    const q = new URL(req.url).searchParams, email = q.get("email") ?? "";
    const back = (r: string) => q.get("json") ? new Response(JSON.stringify({ r }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } }) : go(r);
    if (!email.trim() || email.length > 200) return back("check-email");
    const { data, error } = await db.rpc("launch_join", { mail: email });
    if (error) { console.error("join:", error.message); return back("try-again"); }
    return back(data === "ok" ? "reminded" : data === "open" ? "get" : data === "bad" ? "check-email" : "try-again");
  }
  if (req.method !== "POST") return say({ error: "No" }, 405);
  const { data: saved } = await db.rpc("mail_key"), pass = (saved ?? "").replace(/\s/g, "");
  if (!pass) return say({ sent: 0, note: "The Musi email isn't connected" });
  const { data: list, error } = await db.rpc("launch_take");
  if (error) return say({ error: "list" }, 500);
  const mail = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: US, pass } });
  let sent = 0;
  for (const to of (list ?? []) as string[]) {
    try {
      await mail.sendMail({ from: `"Musi" <${US}>`, replyTo: US, to, subject: "Musi is out now. Here's how to sign up", text: TEXT, html: HTML });
      await db.rpc("launch_done", { mail: to }); sent++;
    } catch (e) { console.error("launch mail:", (e as { code?: string }).code); if ((e as { code?: string }).code === "EAUTH") break; }
  }
  return say({ sent });
});
