const { app, BrowserWindow, desktopCapturer, protocol, net, session, shell, dialog } = require("electron");
const path = require("path"), fs = require("fs"), zlib = require("zlib"), crypto = require("crypto");
const { pathToFileURL } = require("url");
const API = "https://hhhbawzndqnnigjtlooa.supabase.co", KEY = "sb_publishable_FsCzcqr90f4SuYkeiwg0jg_kKYFv1N4";
const BUNDLED = path.join(__dirname, "web"), HOME = "musi://app/home/", START = "musi://app/__start";
// Software drawing avoids blank windows caused by graphics driver problems.
app.disableHardwareAcceleration();
protocol.registerSchemesAsPrivileged([{ scheme: "musi", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
let win, root = BUNDLED, busy = false;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = () => path.join(app.getPath("userData"), "updates");
const read = (dir) => JSON.parse(fs.readFileSync(path.join(dir, "version.json"), "utf8"));
const note = (name, value) => { const f = path.join(store(), name); if (value === undefined) { try { return fs.readFileSync(f, "utf8"); } catch { return ""; } } fs.mkdirSync(store(), { recursive: true }); fs.writeFileSync(f, String(value)); };
const say = (text) => win.webContents.executeJavaScript(`document.getElementById("t").textContent=${JSON.stringify(text)}`).catch(() => {});

// Downloads an update, checks it is exactly the published file, and unpacks it beside the app's own copy.
async function download(r) {
  const dir = path.join(store(), String(r.build));
  if (fs.existsSync(path.join(dir, "version.json"))) return dir;
  if (!/^\d+\.musi$/.test(r.file)) throw new Error("Bad file name");
  const res = await net.fetch(`${API}/storage/v1/object/public/updates/${r.file}`, { signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (crypto.createHash("sha256").update(bytes).digest("hex") !== r.sha256) throw new Error("Update file is damaged");
  const pack = JSON.parse(zlib.gunzipSync(bytes, { maxOutputLength: 300e6 }).toString());
  if (pack.app !== "musi" || pack.build !== r.build || !pack.files["home/index.html"]) throw new Error("Not a Musi update");
  const temp = dir + ".tmp"; fs.rmSync(temp, { recursive: true, force: true });
  for (const [name, data] of Object.entries(pack.files)) {
    const file = path.join(temp, name);
    if (!file.startsWith(temp + path.sep)) throw new Error("Unsafe path");
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(data, "base64"));
  }
  fs.rmSync(dir, { recursive: true, force: true }); fs.renameSync(temp, dir);
  return dir;
}
async function choose() {
  const mine = read(BUNDLED).build;
  try {
    const res = await net.fetch(`${API}/rest/v1/app_config?key=eq.release&select=value`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(6000) });
    const row = (await res.json())[0];
    if (!row) return BUNDLED;
    const r = JSON.parse(row.value);
    if (!(r.build > mine) || note("bad.txt") === String(r.build)) return BUNDLED;
    if (note("current.txt") !== String(r.build)) await say(`Updating to Musi ${r.version}…`);
    const dir = await download(r); note("current.txt", r.build);
    for (const d of fs.readdirSync(store())) if (/^\d+(\.tmp)?$/.test(d) && d !== String(r.build)) fs.rmSync(path.join(store(), d), { recursive: true, force: true });
    return dir;
  } catch (e) {
    console.error("Update check:", e.message);
    // Offline or a failed download: use the newest update already here.
    const dir = path.join(store(), note("current.txt") || "none");
    try { if (read(dir).build > mine) return dir; } catch {}
    return BUNDLED;
  }
}
async function load() {
  if (busy) return; busy = true;
  try {
    await win.loadURL(START);
    const least = wait(1200);
    root = await choose(); await least;
    await win.loadURL(HOME);
    // If an update doesn't start properly, go back to the copy that came with the app.
    if (root !== BUNDLED) {
      let ok = false;
      for (let i = 0; i < 40 && !ok; i++) { await wait(300); ok = await win.webContents.executeJavaScript('!!document.querySelector("nav,form,[role=dialog]")').catch(() => false); }
      if (!ok) { note("bad.txt", read(root).build); root = BUNDLED; await win.loadURL(HOME); }
    }
  } catch (e) { console.error(e); } finally { busy = false; }
}
function open() {
  win = new BrowserWindow({ width: 1280, height: 800, minWidth: 380, minHeight: 560, backgroundColor: "#0b0911", title: "Musi", webPreferences: { autoplayPolicy: "no-user-gesture-required", backgroundThrottling: false } });
  const outside = (url) => { if (/^(https:|mailto:)/.test(url)) shell.openExternal(url); };
  win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("musi://app/")) { e.preventDefault(); outside(url); } });
  win.webContents.on("render-process-gone", (e, d) => dialog.showErrorBox("Musi stopped", `Screen process: ${d.reason} (code ${d.exitCode}). Please screenshot this.`));
  win.webContents.on("did-fail-load", (e, code, text, url, main) => { if (main && code !== -3) dialog.showErrorBox("Musi couldn't load", `${text} (${code})\n${url}`); });
  load();
}
app.whenReady().then(() => {
  protocol.handle("musi", (request) => {
    const name = decodeURIComponent(new URL(request.url).pathname);
    if (name === "/__update") { setTimeout(load, 50); return new Response("ok"); }
    if (name === "/__start") return net.fetch(pathToFileURL(path.join(__dirname, "start.html")).toString());
    // The start screen always uses the app's own pictures. Everything else comes from the current version.
    const own = name.startsWith("/__own/"), base = own ? BUNDLED : root;
    let file = path.join(base, own ? name.slice(6) : name);
    if (file !== base && !file.startsWith(base + path.sep)) return new Response("", { status: 403 });
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!fs.existsSync(file)) file = path.join(base, "404.html");
    return net.fetch(pathToFileURL(file).toString());
  });
  const allowed = ["media", "geolocation", "fullscreen", "clipboard-sanitized-write", "display-capture"];
  session.defaultSession.setPermissionRequestHandler((wc, permission, done) => done(allowed.includes(permission) && wc.getURL().startsWith("musi://app/")));
  // Screen sharing on a live. Newer Macs show their own picker; everywhere else asks first, then shares the main screen.
  session.defaultSession.setDisplayMediaRequestHandler(async (request, done) => {
    try {
      const { response } = await dialog.showMessageBox(win, { type: "question", buttons: ["Share my screen", "Cancel"], cancelId: 1, message: "Share your whole main screen?", detail: "Everyone watching your live will see everything on it, including notifications." });
      const all = response === 0 ? await desktopCapturer.getSources({ types: ["screen"] }) : [];
      if (all[0]) done({ video: all[0] }); else done({});
    } catch { try { done({}); } catch {} }
  }, { useSystemPicker: true });
  open();
});
app.on("second-instance", () => { if (win?.isMinimized()) win.restore(); win?.focus(); });
app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) open(); });
app.on("window-all-closed", () => app.quit());
