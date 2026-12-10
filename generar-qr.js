/*
 * Genera el QR del póster.
 * Uso: node generar-qr.js https://tu-dominio.com/servicios
 * Escribe assets/qr.svg (para imprimir, no pierde calidad) y assets/qr.png.
 */
const QRCode = require('qrcode');
const url = process.argv[2];
if (!url) { console.error('Falta la URL. Ej: node generar-qr.js https://tu-dominio.com'); process.exit(1); }
const opciones = { errorCorrectionLevel: 'H', margin: 2, color: { dark: '#121214', light: '#ffffff' } };
Promise.all([
  QRCode.toFile('assets/qr.svg', url, { ...opciones, type: 'svg' }),
  QRCode.toFile('assets/qr.png', url, { ...opciones, width: 1200 })
]).then(() => console.log('QR listo para', url));
