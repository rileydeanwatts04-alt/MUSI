// Musi in a phone browser. Always asks for the newest version, and opens the last one without internet.
const BOX = "musi-phone", HOME = "/MUSI/app/";
addEventListener("install", () => skipWaiting()); addEventListener("activate", (e) => e.waitUntil(clients.claim()));
addEventListener("fetch", (e) => { const u = new URL(e.request.url); if (u.origin !== location.origin || e.request.method !== "GET" || !u.pathname.startsWith(HOME) || e.request.headers.has("range") || u.pathname.endsWith("/sw.js")) return;
  e.respondWith((async () => { const box = await caches.open(BOX), key = u.pathname; if (u.pathname.includes("/_next/static/")) { const hit = await box.match(key); if (hit) return hit; } try { const r = await fetch(e.request); if (r.status === 200 && r.type === "basic") box.put(key, r.clone()); return r; } catch (x) { const hit = await box.match(key); if (hit) return hit; throw x; } })()); });
// Alerts, shown even when Musi is closed. Pressing one opens the right page.
const AT = "/MUSI/app";
addEventListener("push", (e) => { let a = {}; try { a = e.data.json(); } catch {} const call = a.kind === "calls";
  e.waitUntil(registration.showNotification(a.title || "Musi", { body: a.body || "You have something new in Musi.", tag: a.tag || "musi", renotify: true, icon: AT + "/icons/192.png", badge: AT + "/icons/badge.png", data: a.link || "/notifications", requireInteraction: call, vibrate: call ? [300, 150, 300, 150, 300] : [90, 50, 90] })); });
addEventListener("notificationclick", (e) => { e.notification.close(); const to = /^\/[a-z?=&0-9-]{1,120}$/.test(e.notification.data) ? e.notification.data : "/notifications";
  e.waitUntil((async () => { const open = (await clients.matchAll({ type: "window", includeUncontrolled: true })).filter((c) => new URL(c.url).pathname.startsWith(AT + "/")); if (open[0]) { await open[0].focus().catch(() => {}); return open[0].postMessage({ go: to }); } const [p, q] = to.split("?"); return clients.openWindow(AT + p + "/" + (q ? "?" + q : "")); })()); });
