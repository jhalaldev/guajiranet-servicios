/* Servidor de prueba: sirve esta carpeta en la red local para escanear el QR con el celular. */
const http = require('http'), fs = require('fs'), path = require('path');
const tipos = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.js': 'text/javascript' };
const puerto = Number(process.env.PUERTO) || 8080;
http.createServer((req, res) => {
  let ruta = decodeURIComponent(req.url.split('?')[0]);
  if (ruta === '/') ruta = '/index.html';
  const archivo = path.join(__dirname, path.normalize(ruta));
  if (!archivo.startsWith(__dirname)) { res.writeHead(403); return res.end(); }
  fs.readFile(archivo, (error, datos) => {
    if (error) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'Content-Type': tipos[path.extname(archivo)] || 'application/octet-stream' });
    res.end(datos);
  });
}).listen(puerto, '0.0.0.0', () => console.log('Sirviendo en el puerto', puerto));
