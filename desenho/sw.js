// HR Projeto 2D — funciona sem internet depois da primeira abertura.
var CACHE = 'hr-des-v607';
var ARQS = ['./', './index.html', './manifest.webmanifest', './hrm-192.png', './hrm-512.png', './hrm-mask-512.png', '../app-desenho.js?v=607'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQS); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('hr-des-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== location.origin) return; // fontes e o bot vão direto pela internet
  var pg = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname); // a página sempre nova da internet (sem o cache do navegador)
  e.respondWith((pg ? fetch(u.href, { cache: 'no-store' }) : fetch(e.request)).then(function (r) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); return r; }).catch(function () { return caches.match(e.request, { ignoreSearch: false }).then(function (m) { return m || caches.match('./index.html'); }); }));
});
