// Launch reminders. GET ?email= adds someone to the list and sends them back to the website. POST (from Musi's own timer) emails people once Musi is out, then deletes their address.
// POST takes no instructions: it can only send this one email, only after launch, and only to people who asked.
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";
const SITE = "https://claude.ai/artifact/FXDLMpAbxERy9ke87KkUeQ", US = "musisupport@gmail.com";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const back = (to: string) => new Response(null, { status: 303, headers: { Location: `${SITE}#${to}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
const say = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "GET") {
    const email = new URL(req.url).searchParams.get("email") ?? "";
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
      await mail.sendMail({ from: `"Musi" <${US}>`, to, subject: "Musi is out now", text: `Hi,\n\nYou asked us to tell you when Musi is out. It's here, for Mac and Windows:\n\n${SITE}\n\nShare your songs, meet other musicians, play live and get booked. It's free to join.\n\nThis is the only email you'll get from this list. We've now deleted your address from it.\n\nThe Musi team` });
      await db.rpc("launch_done", { mail: to }); sent++;
    } catch (e) { console.error("launch mail:", (e as { code?: string }).code); if ((e as { code?: string }).code === "EAUTH") break; }
  }
  return say({ sent });
});
