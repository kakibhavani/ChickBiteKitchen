// CHICKBITE KITCHEN SERVICE WORKER

self.addEventListener("push", (event) => {
    if (!event.data) return;

    const data = event.data.json();

    const options = {
        body: data.body,
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        data: {
            url: data.url || "/",
            orderId: data.orderId
        }
    };

    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const targetUrl = event.notification.data?.url || "/";

    event.waitUntil(
        clients.openWindow(targetUrl)
    );
});