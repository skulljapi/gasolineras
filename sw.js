const C='gasolineras-v11';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','apple-touch-icon.png',
 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.css',
 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  // Datos y mapas siempre de la red (la app guarda los precios por su cuenta)
  if(u.hostname.includes('minetur')||u.hostname.includes('nominatim')||u.hostname.includes('openstreetmap')||u.hostname.includes('openfreemap'))return;
  // App: primero la red para recibir actualizaciones, si no la copia guardada
  // Solo se guardan respuestas correctas de la propia app o de unpkg (MapLibre)
  if(u.origin!==self.location.origin&&u.hostname!=='unpkg.com')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
