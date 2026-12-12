# GuajiraNet · Servicios

Página que se abre al escanear el QR del póster. Muestra los servicios de GuajiraNet en botones tipo app, con la G navideña de fondo.

**Publicada en:** https://jhalaldev.github.io/guajiranet-servicios/
**Póster para imprimir:** https://jhalaldev.github.io/guajiranet-servicios/poster.html

## Botones

| Botón | Qué hace |
|---|---|
| Pagar servicio | Abre el pago en línea: `https://pagos.onepay.la/guajiranet` |
| Comprar pines | Abre una guía de 4 pasos para conectarse a la red wifi **ZONA WIFI-GUAJIRANET**, donde se compran los pines |
| Activar SIM | Primero muestra un aviso: la SIM se reclama y activa en una oficina, o se activa desde la app Mi G-SIM. Desde ahí, **Ver oficinas** lleva a elegir el municipio y ver la oficina en un mapa con su guía; **Activar en la app** abre la Play Store |
| App Mi G-SIM | Abre la app en Google Play (solo Android): `co.guajiranet.migsim` |
| Soporte (botón verde) | Abre WhatsApp: `https://wa.me/573334025848` |

Oficinas: Albania, Hatonuevo, Fonseca y San Juan del Cesar.

Es HTML, CSS y JavaScript sin frameworks ni compilación: se puede publicar en cualquier hosting estático. Usa la letra Outfit de Google Fonts.

## Archivos

```text
index.html                     la página de servicios (estilos y código incluidos)
poster.html                    póster tamaño carta con el QR, para imprimir
assets/g-fondo.png             G navideña del fondo (sin el blanco del gorro)
assets/g-navidad.png           G navideña completa (pin de los mapas y póster)
assets/mi-gsim.png             logo de la app Mi G-SIM
assets/qr.svg, assets/qr.png   QR que apunta a la página publicada
assets/mapas/*.svg             mapas de las oficinas (calles reales de OpenStreetMap)
generar-qr.js                  genera el QR con la dirección que le pases
herramientas/generar-mapas.js  vuelve a dibujar los mapas de las oficinas
servidor.js                    servidor local de prueba
```

## Qué se cambia y dónde

Todo está en el `<script>` de `index.html`:

- **Botones:** lista `SERVICIOS`. Cada botón lleva `url` (abre un enlace), `accion` (abre una ventana de la página)
  o `disponible: false` (muestra "No disponible por el momento").
- **Guía de pines:** `RED_WIFI` (nombre de la red) y `PASOS_PINES` (los 4 pasos).
- **Aviso de Activar SIM:** función `mostrarAvisoSim`.
- **Oficinas:** lista `OFICINAS` (dirección, barrio y los 2 pasos de cada oficina).
- **WhatsApp:** enlace `wa.me/...` del botón verde, en el HTML.

## Subir cambios

Después de editar:

1. En `index.html`, cambia el número de la línea `<meta name="version" content="...">` (por ejemplo de `2026-12-12.1` a `2026-12-12.2`).
   Así los celulares que tengan la página vieja guardada en caché (sobre todo iPhone) la recargan solos con la nueva.
2. Sube los cambios:

```bash
git add -A
git commit -m "Describe el cambio"
git push
```

GitHub Pages publica la versión nueva en 1 o 2 minutos.

## Probar en local

Con Node.js instalado:

```bash
node servidor.js
```

Abre `http://localhost:8080`. Desde un celular en la misma red wifi, usa la IP del computador (`http://<IP>:8080`).

## QR del póster

El QR ya apunta a `https://jhalaldev.github.io/guajiranet-servicios/`. Solo hay que generarlo de nuevo si cambia la dirección
(por ejemplo, si se pasa a un dominio propio):

```bash
npm install
node generar-qr.js https://nueva-direccion/
```

Esto reemplaza `assets/qr.svg` (el que usa el póster) y `assets/qr.png`. Para imprimir, abre `poster.html` y usa Ctrl+P en tamaño carta.

> Pendiente: las etiquetas del póster todavía dicen "Zonas WiFi" y "App Android"; conviene actualizarlas a los servicios actuales
> antes de imprimir.

## Mapas de las oficinas

Los mapas se dibujan con datos de OpenStreetMap; la página no usa Google Maps ni se conecta a ningún servicio de mapas.
Si cambia una dirección, se ajusta en `herramientas/generar-mapas.js` y se vuelven a generar con datos de Overpass
(ver los comentarios del archivo).

Datos de mapas © colaboradores de OpenStreetMap, licencia ODbL.
