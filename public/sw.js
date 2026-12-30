// RUDRAX Esports — Push-Ready PWA Service Worker
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : { title: "RUDRAX Match Alert", body: "Room ID is live!" };
  event.waitUntil(
    self.registration.showNotification(data.title || "RUDRAX Esports", {
      body: data.body || "Check your Tournament Room Vault now.",
      icon: "/images/hero-arena.jpg",
      badge: "/images/hero-arena.jpg",
      tag: data.tag || "rudrax-room-alert",
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/tournaments"));
});
