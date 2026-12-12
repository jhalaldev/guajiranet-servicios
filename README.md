# GuajiraNet · Servicios

Página que se abre al escanear el QR del póster. Muestra los servicios de GuajiraNet en botones tipo app:

| Botón | Qué hace |
|---|---|
| Pagar servicio | Abre el pago en línea (`pagos.onepay.la/guajiranet`) |
| Comprar pines | Muestra "No disponible por el momento" |
| Activar SIM | Abre una ventana para elegir municipio y ver la oficina más cercana en un mapa |
| App Mi G-SIM | Abre la app en Google Play (solo Android) |
| Soporte (botón verde) | Abre WhatsApp con soporte |

Es HTML, CSS y JavaScript sin frameworks: se puede publicar en cualquier hosting estático (GitHub Pages, Netlify, etc.).

## Archivos

```text
index.html                 la página de servicios
poster.html                póster tamaño carta con el QR, para imprimir
assets/                    G de navidad, logo de la app, QR y mapas
assets/mapas/*.svg         mapas de las oficinas (calles reales de OpenStreetMap)
generar-qr.js              genera el QR del póster con la URL final
herramientas/generar-mapas.js  vuelve a dibujar los mapas de las oficinas
servidor.js                servidor local de prueba (red local)
```

## Cambiar enlaces y oficinas

- **Botones:** lista `SERVICIOS` al principio del `<script>` de `index.html`.
  `disponible: false` muestra el aviso de no disponible; para activarlo, cámbialo por `url: '...'`.
- **Oficinas:** lista `OFICINAS` en `index.html` (dirección, barrio y los 2 pasos de la guía).
- **WhatsApp:** enlace `wa.me/...` del botón verde en `index.html`.

## Probar en local

Con Node.js instalado:

```bash
node servidor.js
```

Abre `http://localhost:8080`. Desde un celular en la misma red wifi, usa la IP del computador (`http://<IP>:8080`).

## Generar el QR del póster

Cuando la página esté publicada, genera el QR con su dirección final:

```bash
npm install
node generar-qr.js https://tu-dominio/
```

Esto reemplaza `assets/qr.svg` (el que usa el póster) y `assets/qr.png`. Luego abre `poster.html` y lo imprimes (Ctrl+P, tamaño carta).

## Mapas de las oficinas

Los mapas se dibujan con datos de OpenStreetMap; la página no usa Google Maps ni se conecta a ningún servicio de mapas.
Si cambia una dirección, se ajusta en `herramientas/generar-mapas.js` y se vuelven a generar con datos de Overpass
(ver los comentarios del archivo).

Datos de mapas © colaboradores de OpenStreetMap, licencia ODbL.

## Al subir cambios

En `index.html` hay una línea `<meta name="version" content="...">`. Cámbiale el número cada vez que subas cambios
(por ejemplo `2026-12-12.2`): así los celulares que tengan la página vieja guardada en caché (sobre todo iPhone)
la recargan solos con la versión nueva.
