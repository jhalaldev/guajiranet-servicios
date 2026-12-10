/*
 * Genera los mapas de las oficinas a partir de datos reales de OpenStreetMap.
 * No usa Google Maps: dibuja las calles reales como SVG propio (assets/mapas/*.svg)
 * y guarda dónde va el pin (en %) en assets/mapas/oficinas.json.
 *
 * Uso: node herramientas/generar-mapas.js <carpeta-con-json-de-overpass>
 * Cada JSON es la respuesta de Overpass ("out geom") con calles, edificios y lugares.
 * Datos © colaboradores de OpenStreetMap (licencia ODbL).
 */
const fs = require('fs');
const path = require('path');

const carpetaDatos = process.argv[2];
const salida = path.join(__dirname, '..', 'assets', 'mapas');
fs.mkdirSync(salida, { recursive: true });

const ANCHO = 1000;         // px del SVG
const ALTO = 750;
const METROS_ANCHO = 820;   // cuánto terreno se ve de lado a lado (más = más lejano)

/* Dónde está cada oficina, sacado de su dirección */
const OFICINAS = [
  {
    id: 'albania', datos: 'albania',
    // Cra 4 # 4-96: sobre la Carrera 4, a 96 m de la Calle 4 hacia la Calle 5
    punto: (d) => sobreCalle(d, 'Carrera 4', cruce(d, 'Carrera 4', 'Calle 4'), cruce(d, 'Carrera 4', 'Calle 5'), 96),
    resaltar: ['Carrera 4'],
    nombrar: ['Calle 4', 'Calle 5', 'Calle 3', 'Calle 6', 'Carrera 3', 'Carrera 5']
  },
  {
    id: 'sanjuan', datos: 'sanjuan',
    // Calle 7 # 2-186: sobre la Calle 7, a 186 m de la Carrera 2, cerca de la clínica Someda
    punto: (d) => sobreCalle(d, 'Calle 7', cruce(d, 'Calle 7', 'Carrera 2'), cruce(d, 'Calle 7', 'Carrera 4'), 186),
    resaltar: ['Calle 7'],
    nombrar: ['Carrera 2', 'Carrera 4', 'Calle 6', 'Calle 8', 'Carrera 5']
  },
  {
    id: 'hatonuevo', datos: 'hatonuevo',
    // Calle 15 # 16-83: sobre la Calle 15, a 83 m de la Carrera 16 alejándose de la Carrera 15 (hacia el oeste)
    punto: (d) => {
      const cra16 = cruce(d, 'Calle 15', 'Carrera 16');
      const cra15 = cruce(d, 'Calle 15', 'Carrera 15');
      const siguiente = { lat: 2 * cra16.lat - cra15.lat, lon: 2 * cra16.lon - cra15.lon };
      return sobreCalle(d, 'Calle 15', cra16, siguiente, 83);
    },
    resaltar: ['Calle 15'],
    nombrar: ['Carrera 15', 'Carrera 16', 'Carrera 17', 'Calle 14', 'Calle 16']
  },
  {
    id: 'fonseca', datos: 'fonseca',
    // Diagonal 12 # 20-108: sobre la Diagonal 12, a 108 m de la Carrera 20 hacia la Carrera 22 (salida a Distracción)
    punto: (d) => sobreCalle(d, 'Diagonal 12', cruce(d, 'Diagonal 12', 'Carrera 20'), cruce(d, 'Diagonal 12', 'Carrera 22'), 108),
    resaltar: ['Diagonal 12'],
    nombrar: ['Carrera 19', 'Carrera 20', 'Carrera 22', 'Calle 13']
  }
];

/* ---------- utilidades geográficas ---------- */
const M = 111320;
const metros = (a, b) => Math.hypot((a.lat - b.lat) * M, (a.lon - b.lon) * M * Math.cos(a.lat * Math.PI / 180));
const calles = (d, nombre) => d.elements.filter((e) => e.type === 'way' && e.tags && e.tags.highway && e.tags.name === nombre);

function cruce(d, a, b) {
  let mejor = null;
  calles(d, a).forEach((w1) => w1.geometry.forEach((p) => calles(d, b).forEach((w2) => w2.geometry.forEach((q) => {
    const dist = metros(p, q);
    if (!mejor || dist < mejor.dist) mejor = { dist, lat: (p.lat + q.lat) / 2, lon: (p.lon + q.lon) / 2 };
  }))));
  if (!mejor || mejor.dist > 40) throw new Error('No encontré el cruce ' + a + ' con ' + b);
  return mejor;
}

/* Avanza "distancia" metros desde el cruce "desde" en dirección al cruce "hacia" */
function sobreCalle(d, nombre, desde, hacia, distancia) {
  const total = metros(desde, hacia);
  const t = Math.min(distancia / total, 0.95);
  return { lat: desde.lat + (hacia.lat - desde.lat) * t, lon: desde.lon + (hacia.lon - desde.lon) * t };
}

/* Punto de una calle a cierta longitud (para vías que van de este a oeste) */
function puntoEnLongitud(vias, lon) {
  for (const w of vias) {
    const g = w.geometry;
    for (let i = 1; i < g.length; i++) {
      const a = g[i - 1], b = g[i];
      if ((a.lon - lon) * (b.lon - lon) <= 0 && a.lon !== b.lon) {
        const t = (lon - a.lon) / (b.lon - a.lon);
        return { lat: a.lat + (b.lat - a.lat) * t, lon };
      }
    }
  }
  throw new Error('La calle no pasa por la longitud ' + lon);
}

function lugar(d, re) {
  const e = d.elements.find((x) => x.tags && x.tags.name && re.test(x.tags.name));
  if (!e) throw new Error('No encontré ' + re);
  return e.lat ? { lat: e.lat, lon: e.lon } : { lat: (e.bounds.minlat + e.bounds.maxlat) / 2, lon: (e.bounds.minlon + e.bounds.maxlon) / 2 };
}

/* ---------- dibujo ---------- */
const ESTILO_VIA = {
  trunk: [22, 0], primary: [20, 0], secondary: [17, 0], tertiary: [15, 0],
  residential: [12, 0], unclassified: [12, 0], living_street: [10, 0],
  service: [6, 0], track: [4, 1], path: [2.5, 1], footway: [2.5, 1], pedestrian: [8, 0]
};

const LUGARES = {
  school: ['#1418d4', 'E'], college: ['#1418d4', 'E'], kindergarten: ['#1418d4', 'E'],
  place_of_worship: ['#6b6f80', '✝'], townhall: ['#15172b', 'A'],
  hospital: ['#e3141b', '+'], clinic: ['#e3141b', '+'], doctors: ['#e3141b', '+'],
  bank: ['#15172b', '$'], supermarket: ['#f6c400', 'S'], park: ['#8a7a3a', 'P'],
  stadium: ['#6b6f80', 'C'], sports_centre: ['#6b6f80', 'C'], pitch: ['#6b6f80', 'C'],
  fire_station: ['#e3141b', 'B'], arts_centre: ['#6b6f80', 'C'], community_centre: ['#6b6f80', 'C']
};

const escapar = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function dibujar(oficina, d) {
  const centro = oficina.punto(d);
  const escala = ANCHO / METROS_ANCHO; // px por metro
  const cos = Math.cos(centro.lat * Math.PI / 180);
  const px = (p) => [ANCHO / 2 + (p.lon - centro.lon) * M * cos * escala, ALTO / 2 - (p.lat - centro.lat) * M * escala];
  const dentro = (g) => g.some((p) => { const [x, y] = px(p); return x > -200 && x < ANCHO + 200 && y > -200 && y < ALTO + 200; });
  const trazo = (g) => g.map((p, i) => (i ? 'L' : 'M') + px(p).map((n) => n.toFixed(1)).join(' ')).join('');

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${ALTO}" font-family="Plus Jakarta Sans, system-ui, sans-serif">`;
  svg += `<rect width="${ANCHO}" height="${ALTO}" fill="#eceef3"/>`;

  // Parques y zonas verdes (en tono arena para no meter verde)
  d.elements.filter((e) => e.type === 'way' && e.tags && (e.tags.leisure === 'park' || e.tags.leisure === 'pitch' || e.tags.landuse === 'grass') && e.geometry && dentro(e.geometry))
    .forEach((e) => { svg += `<path d="${trazo(e.geometry)}Z" fill="#e6dfc8"/>`; });

  // Edificios, si el pueblo los tiene en OSM
  d.elements.filter((e) => e.type === 'way' && e.tags && e.tags.building && e.geometry && dentro(e.geometry))
    .forEach((e) => { svg += `<path d="${trazo(e.geometry)}Z" fill="#dcdfe8" stroke="#cfd3de" stroke-width="1"/>`; });

  // Calles: primero el borde y luego el relleno
  const vias = d.elements.filter((e) => e.type === 'way' && e.tags && ESTILO_VIA[e.tags.highway] && dentro(e.geometry));
  const ancho = (e) => ESTILO_VIA[e.tags.highway][0];
  const resaltada = (e) => oficina.resaltar.includes(e.tags.name);
  vias.forEach((e) => {
    if (ESTILO_VIA[e.tags.highway][1]) return;
    svg += `<path d="${trazo(e.geometry)}" fill="none" stroke="${resaltada(e) ? '#e0b200' : '#d3d7e1'}" stroke-width="${ancho(e) + 3}" stroke-linecap="round" stroke-linejoin="round"/>`;
  });
  vias.forEach((e) => {
    const punteada = ESTILO_VIA[e.tags.highway][1];
    svg += `<path d="${trazo(e.geometry)}" fill="none" stroke="${resaltada(e) ? '#ffd84a' : punteada ? '#c4c9d6' : '#ffffff'}" stroke-width="${resaltada(e) ? ancho(e) + 6 : ancho(e)}" stroke-linecap="round" stroke-linejoin="round"${punteada ? ' stroke-dasharray="6 6"' : ''}/>`;
  });

  // Nombres de calles: en el tramo más largo visible de cada una
  const nombres = {};
  vias.filter((e) => e.tags.name && (oficina.resaltar.includes(e.tags.name) || oficina.nombrar.includes(e.tags.name) || /^(trunk|primary|secondary)$/.test(e.tags.highway)))
    .forEach((e) => {
      const g = e.geometry.filter((p) => { const [x, y] = px(p); return x > 30 && x < ANCHO - 30 && y > 30 && y < ALTO - 30; });
      if (g.length < 2) return;
      let largo = 0; for (let i = 1; i < g.length; i++) largo += metros(g[i - 1], g[i]);
      if (!nombres[e.tags.name] || largo > nombres[e.tags.name].largo) nombres[e.tags.name] = { largo, g };
    });
  let n = 0;
  svg += '<defs>';
  const textos = [];
  Object.entries(nombres).forEach(([nombre, { largo, g }]) => {
    if (largo * escala < nombre.length * 17) return; // no cabe
    let puntos = g.map(px);
    if (puntos[0][0] > puntos[puntos.length - 1][0]) puntos = puntos.reverse(); // que no quede al revés
    const id = 'c' + (n++);
    svg += `<path id="${id}" d="${puntos.map((p, i) => (i ? 'L' : 'M') + p.map((v) => v.toFixed(1)).join(' ')).join('')}"/>`;
    const fuerte = oficina.resaltar.includes(nombre);
    textos.push(`<text font-size="${fuerte ? 34 : 27}" font-weight="800" fill="${fuerte ? '#15172b' : '#4a4f63'}" stroke="${fuerte ? '#ffd84a' : '#fff'}" stroke-width="7" paint-order="stroke" dy="10"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${escapar(nombre)}</textPath></text>`);
  });
  svg += '</defs>' + textos.join('');

  // Lugares de referencia reales (los más cercanos al pin)
  const IGNORAR = /^(arbopl|cancha|parque)$|barrancas/i; // nombres sin valor como referencia
  const lugares = d.elements.filter((e) => e.tags && e.tags.name && !IGNORAR.test(e.tags.name.trim()) && LUGARES[e.tags.amenity || e.tags.leisure || e.tags.shop || e.tags.healthcare])
    .map((e) => {
      const p = e.lat ? { lat: e.lat, lon: e.lon } : e.bounds ? { lat: (e.bounds.minlat + e.bounds.maxlat) / 2, lon: (e.bounds.minlon + e.bounds.maxlon) / 2 } : null;
      return p && { nombre: e.tags.name, tipo: e.tags.amenity || e.tags.leisure || e.tags.shop || e.tags.healthcare, p, xy: px(p), dist: metros(p, centro) };
    })
    .filter((x) => x && x.xy[0] > 40 && x.xy[0] < ANCHO - 300 && x.xy[1] > 70 && x.xy[1] < ALTO - 40 && !(x.xy[0] < 300 && x.xy[1] > ALTO - 90) && x.dist > 25)
    .sort((a, b) => a.dist - b.dist);
  const puestos = [];
  lugares.forEach((l) => {
    if (puestos.length >= 6 || Math.hypot(l.xy[0] - ANCHO / 2, l.xy[1] - ALTO / 2) < 90 || puestos.some((q) => Math.abs(q.xy[0] - l.xy[0]) < 260 && Math.abs(q.xy[1] - l.xy[1]) < 50)) return;
    puestos.push(l);
    const [color, letra] = LUGARES[l.tipo];
    const nombre = l.nombre.length > 22 ? l.nombre.slice(0, 21) + '…' : l.nombre;
    const [x, y] = l.xy;
    svg += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="17" fill="${color}" stroke="#fff" stroke-width="4"/><text y="7" text-anchor="middle" font-size="19" font-weight="800" fill="#fff">${letra}</text>` +
      `<text x="24" y="8" font-size="23" font-weight="700" fill="#15172b" stroke="#fff" stroke-width="7" paint-order="stroke">${escapar(nombre)}</text></g>`;
  });

  // Escala y créditos
  const cien = 100 * escala;
  svg += `<g transform="translate(28 ${ALTO - 30})"><path d="M0 -6V0H${cien.toFixed(1)}V-6" fill="none" stroke="#15172b" stroke-width="4"/><text x="${(cien / 2).toFixed(1)}" y="-10" text-anchor="middle" font-size="22" font-weight="800" fill="#15172b">100 m</text></g>`;
  svg += `<text x="${ANCHO - 14}" y="${ALTO - 14}" text-anchor="end" font-size="17" fill="#6b6f80" stroke="#eceef3" stroke-width="3" paint-order="stroke">© colaboradores de OpenStreetMap</text>`;
  svg += '</svg>';

  fs.writeFileSync(path.join(salida, oficina.id + '.svg'), svg);
  return { id: oficina.id, pinX: 50, pinY: 50, confirmar: !!oficina.confirmar, lugares: puestos.map((l) => l.nombre), lat: +centro.lat.toFixed(6), lon: +centro.lon.toFixed(6) };
}

const resumen = {};
OFICINAS.forEach((oficina) => {
  const archivo = path.join(carpetaDatos, oficina.datos + '.json');
  if (!fs.existsSync(archivo)) { console.log('Sin datos para', oficina.id); return; }
  try {
    resumen[oficina.id] = dibujar(oficina, JSON.parse(fs.readFileSync(archivo, 'utf8')));
    console.log('Mapa listo:', oficina.id, resumen[oficina.id]);
  } catch (error) {
    console.log('No se pudo dibujar', oficina.id + ':', error.message);
  }
});
fs.writeFileSync(path.join(salida, 'oficinas.json'), JSON.stringify(resumen, null, 2));
