// Proxy opcional para Cloudflare Workers (gratis).
// Solo hace falta si la app dice "No se han podido cargar los precios" porque el
// Ministerio no deja leer sus datos desde el navegador.
// 1. Crea una cuenta en cloudflare.com > Workers > Create Worker, pega este código y despliega.
// 2. En index.html, pon en PROXY la dirección del worker terminada en '/?url='
export default {
  async fetch(req) {
    const url = new URL(req.url).searchParams.get('url');
    if (!url || !url.startsWith('https://sedeaplicaciones.minetur.gob.es/')) {
      return new Response('URL no permitida', { status: 400 });
    }
    const r = await fetch(url, {
      headers: { Accept: 'application/json' },
      cf: { cacheTtl: 600, cacheEverything: true }
    });
    return new Response(r.body, {
      status: r.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
    });
  }
};
