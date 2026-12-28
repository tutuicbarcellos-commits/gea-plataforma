self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('Conecta GEA', {
    body:'Novo evento no calendário do GEA.', icon:'/conecta-icon-192.png', tag:'gea-calendario'
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow('/calendario'));
});

const pasta = 'gea-offline-v1';
const arquivos = ['/estudar.html','/estudar.js','/estudar.css','/conecta-icon-192.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(pasta);
 await cache.addAll(arquivos.map(path=>new Request(path,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 if(arquivos.includes(url.pathname)){
  event.respondWith(caches.open(pasta).then(async cache=>await cache.match(url.pathname)||fetch(req)));
 }else if(req.mode==='navigate'){
  event.respondWith(fetch(req).catch(async()=>await caches.match('/estudar.html')||Response.error()));
 }
});
