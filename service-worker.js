const APP_BASE = new URL("./", self.location.href).pathname;
const APP_ROOT = new URL(APP_BASE, self.location.origin);
const APP_ICON = new URL("icon-192.png?v=3", APP_ROOT).href;

self.addEventListener("install", event => { self.skipWaiting(); });
self.addEventListener("activate", event => { event.waitUntil(self.clients.claim()); });

// A fetch handler is required by some Android Chrome versions before they offer PWA installation.
self.addEventListener("fetch", event => {
  if (event.request.method === "GET") {
    event.respondWith(fetch(event.request));
  }
});

self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { body: event.data ? event.data.text() : "A new project request is waiting." };
  }

  event.waitUntil(self.registration.showNotification(payload.title || "Turner Owner", {
    body: payload.body || "A new customer estimate request is waiting in your Owner Dashboard.",
    icon: APP_ICON,
    badge: new URL("badge-96.png", APP_ROOT).href,
    tag: payload.tag || "tcs-estimate-request",
    renotify: true,
    data: { url: payload.url || new URL("owner.html", APP_ROOT).href }
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  event.waitUntil((async () => {
    const INBOX = new URL("dashboard.html#inbox", APP_ROOT);
    let target = INBOX;
    try {
      const requested = event.notification.data?.url;
      if (requested) {
        const candidate = new URL(requested, APP_ROOT);
        if (candidate.origin === self.location.origin &&
            candidate.pathname.startsWith(APP_BASE) &&
            candidate.pathname.endsWith("/owner.html")) {
          target = candidate.search ? candidate : INBOX;
        } else if (candidate.origin === self.location.origin && candidate.pathname === APP_BASE + "dashboard.html") {
          target = candidate;
        }
      }
    } catch (_) {}

    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        try {
          await client.navigate(target.href);
          return client.focus();
        } catch (_) {}
      }
    }
    return self.clients.openWindow(target.href);
  })());
});