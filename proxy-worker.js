// Intermediario (proxy) para Cloudflare Workers (gratis).
// La app pide los precios a través de aquí porque el Ministerio no siempre deja
// leerlos directamente desde el navegador.
// 1. cloudflare.com > Workers & Pages > Create > Worker, pega este código y despliega.
// 2. En index.html, pon en PROXY la dirección del worker terminada en '/?url='
//    (y la misma dirección en la línea Content-Security-Policy, en connect-src).
//
// Seguridad:
// - Solo deja pasar peticiones GET a la API de carburantes del Ministerio
//   (no sirve como proxy abierto para otras webs).
// - Solo responde a páginas web de los orígenes de ALLOWED_ORIGINS, para que otras
//   webs no gasten tu cuota gratuita. Si publicas la app en otra dirección, añádela aquí.
// - No usa claves ni secretos.

const ALLOWED_ORIGINS = ['https://skulljapi.github.io'];

// Servidores del Ministerio que se prueban en orden. Si el primero falla, se usa el siguiente.
const UPSTREAMS = ['https://sedeaplicaciones.minetur.gob.es', 'https://energia.serviciosmin.gob.es'];
const API_PATH = '/ServiciosRESTCarburantes/PreciosCarburantes/';

function cors(origin) {
  const h = { 'Vary': 'Origin', 'X-Content-Type-Options': 'nosniff' };
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Accept';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}

function text(msg, status, origin) {
  return new Response(msg, { status, headers: { ...cors(origin), 'Content-Type': 'text/plain; charset=utf-8' } });
}

export default {
  async fetch(req) {
    const origin = req.headers.get('Origin');
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return text('Origen no permitido', 403, null);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (req.method !== 'GET') return text('Método no permitido', 405, origin);

    // Se comprueba la dirección pedida desmontándola, no solo por cómo empieza el texto
    let target;
    try { target = new URL(new URL(req.url).searchParams.get('url') || ''); }
    catch { return text('URL no permitida', 400, origin); }
    if (target.protocol !== 'https:' || target.username || target.password || target.port ||
        target.hostname !== 'sedeaplicaciones.minetur.gob.es' || !target.pathname.startsWith(API_PATH) ||
        target.pathname.includes('..')) {
      return text('URL no permitida', 400, origin);
    }
    const path = target.pathname + target.search;

    const errors = [];
    for (const base of UPSTREAMS) {
      try {
        const r = await fetch(base + path, {
          headers: { Accept: 'application/json' },
          cf: { cacheTtl: 600, cacheEverything: true },
          signal: AbortSignal.timeout(20000)
        });
        if (!r.ok) { errors.push(base + ' → ' + r.status); continue; }
        const body = await r.text();
        try { JSON.parse(body); } catch { errors.push(base + ' → respuesta que no es JSON'); continue; }
        return new Response(body, {
          status: 200,
          headers: { ...cors(origin), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=600' }
        });
      } catch (e) {
        errors.push(base + ' → ' + (e && e.name === 'TimeoutError' ? 'sin respuesta' : 'error de red'));
      }
    }
    // No se reenvía el HTML de error del Ministerio, solo el código de estado
    return text('Error del Ministerio:\n' + errors.join('\n'), 502, origin);
  }
};
