/* Push notifications for the installed app. Loaded into the generated
 * service worker with workbox's importScripts (see vite.config.ts).
 *
 * The server sends { title, body, url, tag, badge }. `url` is always an
 * in-app path; anything pointing off-site is ignored on tap. */

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }

  const tasks = [
    self.registration.showNotification(data.title || "VISOR", {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      // Same tag replaces the earlier banner ("3 new replies" instead of 3).
      tag: data.tag,
      renotify: Boolean(data.tag),
      data: { url: data.url || "/notifications" },
    }),
  ];

  if (typeof data.badge === "number" && self.navigator.setAppBadge) {
    tasks.push(
      data.badge > 0
        ? self.navigator.setAppBadge(data.badge)
        : self.navigator.clearAppBadge()
    );
  }

  event.waitUntil(Promise.all(tasks).catch(() => {}));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const target = new URL(
    (event.notification.data && event.notification.data.url) || "/notifications",
    self.location.origin
  );
  if (target.origin !== self.location.origin) return;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const open = windows.find(
        (client) => new URL(client.url).origin === target.origin
      );
      if (open) {
        await open.focus();
        if ("navigate" in open) await open.navigate(target.href);
        return;
      }
      await self.clients.openWindow(target.href);
    })()
  );
});
