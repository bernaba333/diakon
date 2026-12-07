/* Diakon service worker: phone notifications only (no caching, no fetch handling). */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("push", function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  var title = String(d.title || "دياكون").slice(0, 80), body = String(d.body || "").slice(0, 160);
  e.waitUntil(self.registration.showNotification(title, { body: body, icon: "icon-192.png", badge: "icon-192.png", tag: "diakon-req", renotify: true, data: { url: "./" } }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) if ("focus" in list[i]) return list[i].focus();
    return self.clients.openWindow("./");
  }));
});
