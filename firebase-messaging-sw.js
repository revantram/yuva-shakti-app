importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyBbkwPy2A98CEtBa5h1w8rs0rdu8pVZLGo",
  authDomain: "yuva-shakti-group-ace55.firebaseapp.com",
  projectId: "yuva-shakti-group-ace55",
  storageBucket: "yuva-shakti-group-ace55.firebasestorage.app",
  messagingSenderId: "803378454655",
  appId: "1:803378454655:android:bd9d931a3207cfa7965f4a"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "युवा शक्ति ग्रुप";
  const options = {
    body: payload.notification?.body || "नया अपडेट देखें",
    icon: "ic_launcher.png",
    badge: "ic_launcher.png",
    data: payload.data || {}
  };
  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const screen = event.notification.data?.screen || "";
  const targetUrl = screen ? `./?screen=${encodeURIComponent(screen)}` : "./";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
    })
  );
});
