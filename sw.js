/* Service worker do app Consultório: só recebe notificações push.
   Não guarda cache nem intercepta requisições, então não altera o funcionamento do app. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

/* O payload traz só título, texto curto e uma etiqueta; nunca nomes ou dados de pacientes.
   Título vazio é permitido (o iOS mostra o nome do app). Se o payload não vier, usa um título padrão.
   Todo push exibe uma notificação (exigência do iOS). */
self.addEventListener('push', function (event) {
  var d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {}; }
  var titulo = (typeof d.t === 'string') ? d.t.slice(0, 80) : 'Gestão Consultório';
  var corpo = (typeof d.c === 'string') ? d.c.slice(0, 160) : '';
  var tag = (typeof d.tag === 'string' && /^[\w-]{1,40}$/.test(d.tag)) ? d.tag : 'consultorio';
  event.waitUntil(self.registration.showNotification(titulo, { body: corpo, tag: tag, lang: 'pt-BR' }));
});

/* O destino é sempre fixo (área de Pacientes); o app pede login se a sessão tiver expirado. */
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil((async function () {
    var lista = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < lista.length; i++) {
      var c = lista[i];
      if (c.url.indexOf(self.location.origin) === 0) {
        try { await c.focus(); } catch (e) {}
        c.postMessage({ tipo: 'abrir' });
        return;
      }
    }
    await self.clients.openWindow('./?abrir=pacientes');
  })());
});
