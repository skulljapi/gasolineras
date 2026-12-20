# Gasolineras

App web (PWA) para ver los precios del carburante de las gasolineras de España, con los datos oficiales del Ministerio para la Transición Ecológica. Se instala en el móvil desde el navegador: en iPhone, Safari → Compartir → «Añadir a pantalla de inicio».

## Qué hace
- **Mapa y lista** de las gasolineras de tu provincia o localidad, con el precio del combustible elegido (diésel, gasolina 95 o 98).
- **Colores por precio**: verde las más baratas, ámbar las medias y rojo las caras. La más barata aparece destacada.
- **Filtros**: distancia a tu localidad (5, 10, 25, 50 km o toda la provincia), «Abierta ahora» y favoritas.
- **Ficha de cada gasolinera**: todos los precios, horario, si está abierta y botones para ir con Google Maps, Waze o Apple Maps.
- **Repostajes**: desde la ficha guardas los litros que echas (el precio se pone solo) y, si quieres, los km del coche. A partir del segundo llenado con km calcula el **consumo** (l/100 km). En la pestaña Repostajes tienes el gasto del mes, el consumo medio, el precio medio pagado y el historial, con copia de seguridad y restauración en un archivo.
- **Avisos de precio**: te avisa cuando una gasolinera baja del precio que elijas. Se comprueba al abrir la app.
- **Evolución del precio**: gráfica de 14 o 30 días comparada con la media de la provincia.
- **Mapa neón u oscuro/claro**, que se cambia con el botón de capas.
- **Funciona sin conexión** con los últimos precios descargados.

## Archivos
| Archivo | Para qué sirve |
|---|---|
| `index.html` | Toda la app (HTML, estilos y código). |
| `sw.js` | Service worker: guarda la app para abrirla sin conexión. Al cambiar la app, sube el número de versión en `C`. |
| `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` | Nombre e iconos para instalarla en el móvil. |
| `proxy-worker.js` | Intermediario opcional en Cloudflare Workers (ver abajo). |

## Dónde se guardan los datos
Todo se queda en el propio móvil; no hay servidor ni cuentas.
- **IndexedDB** (base de datos del navegador, rápida y con mucho espacio): precios descargados, historial de precios (se borran los días de hace más de 35) y repostajes.
- **localStorage**: ajustes pequeños (provincia, localidad, combustible, favoritas, avisos).

Si borras los datos de Safari o desinstalas la app, se pierden. Para los repostajes usa «Copia de seguridad» en la pestaña Repostajes.

## Servicios que usa (gratuitos, sin claves)
- **Precios**: API REST de carburantes del Ministerio (`sedeaplicaciones.minetur.gob.es`).
- **Mapa**: [MapLibre GL](https://maplibre.org) con los estilos de [OpenFreeMap](https://openfreemap.org) (datos © OpenStreetMap). Si fallan, se usa el mapa básico de OpenStreetMap.

## El intermediario (proxy) de Cloudflare
El Ministerio no siempre deja leer sus datos directamente desde el navegador. Por eso la app pide los precios a través de un pequeño Worker de Cloudflare, gratuito, que solo deja pasar peticiones GET a la API de carburantes del Ministerio, solo responde a la web de la app (`ALLOWED_ORIGINS`) y guarda la respuesta 10 minutos. Si el servidor principal del Ministerio falla, prueba con el secundario.

Para montar uno propio:
1. Crea una cuenta en cloudflare.com → Workers & Pages → Create → Worker.
2. Pega el contenido de `proxy-worker.js` y despliega.
3. En `index.html`, pon en la constante `PROXY` la dirección del worker terminada en `/?url=`, y añade esa misma dirección en la línea `Content-Security-Policy` (en `connect-src`).
4. Si publicas la app en una dirección distinta de `https://skulljapi.github.io`, añádela en `ALLOWED_ORIGINS` dentro del worker.

## Seguridad
- No hay claves ni contraseñas: todos los servicios que usa son públicos y gratuitos.
- MapLibre se carga con un hash de integridad (`integrity`): si alguien modificara el archivo en unpkg, el navegador no lo ejecutaría. Si cambias de versión, actualiza el hash.
- Una política de seguridad de contenido (CSP) limita a qué sitios puede conectarse la página.
- Todo el texto que llega del Ministerio o de una copia de seguridad se escapa antes de mostrarse.

## Publicarla
Está pensada para GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.
