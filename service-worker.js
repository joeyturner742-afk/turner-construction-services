const APP_BASE = new URL("./", self.location.href).pathname;
const APP_ICON = new URL("tcs-app-icon.svg?v=2", self.location.href).href;
self.addEventListener("install", event => { self.skipWaiting(); });
self.addEventListener("activate", event => { event.waitUntil(self.clients.claim()); });
self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; }
  catch (_) { payload = { body: event.data ? event.data.text() : "A new project request is waiting." }; }
  event.waitUntil(self.registration.showNotification(payload.title || "Turner Construction Services", {
    body: payload.body || "A new customer estimate request is waiting in your Owner Dashboard.",
    icon: APP_ICON, badge: APP_ICON,
    tag: payload.tag || "tcs-estimate-request", renotify: true,
    data: { url: payload.url || (APP_BASE + "owner.html") }
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || (APP_BASE + "owner.html"), self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) if (client.url.startsWith(self.location.origin) && "focus" in client) {
      await client.navigate(target); return client.focus();
    }
    return self.clients.openWindow(target);
  })());
});