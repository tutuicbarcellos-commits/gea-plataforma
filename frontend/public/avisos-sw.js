self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('Conecta GEA', {
    body:'Novo evento no calendário do GEA.', icon:'/conecta-icon-192.png', tag:'gea-calendario'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/calendario'));
});
