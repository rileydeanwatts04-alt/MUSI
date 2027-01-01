// Musi in a phone browser. Always asks for the newest version, and opens the last one without internet.
const BOX = "musi-phone", HOME = "/MUSI/app/";
addEventListener("install", () => skipWaiting()); addEventListener("activate", (e) => e.waitUntil(clients.claim()));
addEventListener("fetch", (e) => { const u = new URL(e.request.url); if (u.origin !== location.origin || e.request.method !== "GET" || !u.pathname.startsWith(HOME) || e.request.headers.has("range") || u.pathname.endsWith("/sw.js")) return;
  e.respondWith((async () => { const box = await caches.open(BOX), key = u.pathname; if (u.pathname.includes("/_next/static/")) { const hit = await box.match(key); if (hit) return hit; } try { const r = await fetch(e.request); if (r.status === 200 && r.type === "basic") box.put(key, r.clone()); return r; } catch (x) { const hit = await box.match(key); if (hit) return hit; throw x; } })()); });
