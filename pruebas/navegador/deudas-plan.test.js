// Plan para salir de deudas: los montos con puntos de miles (1.500.000) se leen como pesos completos.
// Antes se leían con num() y "1.500.000" quedaba en 1,5: el plan decía "1 mes" con cualquier deuda escrita con puntos.
require('./sin-bienvenida.js');
const path = require('path');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };

(async () => {
  // Licencia de prueba firmada con la clave del servidor de pruebas (no es la de producción)
  const P = await import(path.join(__dirname, '../../netlify/lib/pagos.mjs'));
  const lic = { ref: 'PRE-PRUEBADEUDAS', token: P.tokenLicencia('PRE-PRUEBADEUDAS', 's3cr3t') };
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await c.addInitScript((l) => { try { localStorage.setItem('presupuesto-licencia', JSON.stringify(l)); localStorage.setItem('presupuesto-licencia-revisada', String(Date.now())); } catch (e) {} }, lic);
  // El inicio de sesión de Google no hace falta aquí: sin red, su script falla por su cuenta y ensucia los errores
  await c.route('https://accounts.google.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(1000);
  await p.evaluate(() => { location.hash = '#deudas'; }); await p.waitForTimeout(500);
  ok(await p.isVisible('#add-deuda'), 'con Premium se ve el plan de deudas, en su pestaña de Metas');

  // Se parte de cero: el presupuesto de ejemplo puede traer deudas
  while (await p.$('#tb-deu tr[data-id] [data-del]')) { await p.click('#tb-deu tr[data-id] [data-del]'); await p.waitForTimeout(80); }
  await p.click('#add-deuda'); await p.waitForTimeout(200);
  await p.fill('#f-extra', '0');
  const fila = '#tb-deu tr:last-child';
  await p.fill(fila + ' [data-f="nombre"]', 'Tarjeta');
  await p.fill(fila + ' [data-f="saldo"]', '1.500.000');
  await p.fill(fila + ' [data-f="tasa"]', '0');
  await p.fill(fila + ' [data-f="cuota"]', '150.000');
  await p.waitForTimeout(200);
  const res = () => p.textContent('#deu-res');
  ok(/10 meses/.test(await res()), '1.500.000 con cuotas de 150.000 y sin intereses: 10 meses (' + (await res()).slice(0, 60) + ')');

  // Al salir del campo, el monto queda con sus puntos y sigue valiendo lo mismo
  await p.click('#h-deudas'); await p.waitForTimeout(150);
  ok(await p.inputValue(fila + ' [data-f="saldo"]') === '1.500.000', 'el saldo se muestra con puntos de miles');
  await p.fill(fila + ' [data-f="saldo"]', '3.000.000'); await p.waitForTimeout(200);
  ok(/20 meses/.test(await res()), 'cambiar un monto con puntos recalcula bien: 20 meses');

  // Con intereses: 1 millón al 26,82 % E. A. (2 % mensual) y la cuota de la tabla (94.560) se paga en 12 meses
  await p.fill(fila + ' [data-f="saldo"]', '1.000.000');
  await p.fill(fila + ' [data-f="tasa"]', '26.8242');
  await p.fill(fila + ' [data-f="cuota"]', '94.560'); await p.waitForTimeout(200);
  ok(/12 meses/.test(await res()), 'con intereses, la cuota de la tabla termina en 12 meses');
  const resumen = await p.textContent('#deu-res .results');
  ok(/134\.7\d\d/.test(resumen), 'intereses totales cerca de $ 134.715: ' + (resumen.match(/\$\s?[\d.]+/g) || []).join(' '));

  // Mes a mes: 12 filas y la última deja el saldo en cero
  await p.click('#deu-res details.deu-mes summary'); await p.waitForTimeout(150);
  const filas = await p.$$eval('#deu-res details.deu-mes[open] tbody tr', (l) => l.map((r) => r.textContent));
  ok(filas.length === 12, 'el mes a mes muestra 12 meses (' + filas.length + ')');
  ok(/\$\s?0$/.test((filas[filas.length - 1] || '').replace(/\u00a0/g, ' ').trim()), 'el último mes queda en $ 0: ' + filas[filas.length - 1]);
  ok(/terminas en 12 meses/.test(await p.textContent('#deu-res details.deu-mes')), 'dice en cuántos meses terminas');
  await p.fill(fila + ' [data-f="cuota"]', '94.561'); await p.waitForTimeout(200);
  ok(await p.$('#deu-res details.deu-mes[open]'), 'el mes a mes sigue abierto al cambiar la cuota');
  await p.fill(fila + ' [data-f="cuota"]', '15.000'); await p.waitForTimeout(200);
  ok(/no baja/.test(await p.textContent('#deu-res')), 'si la cuota no cubre los intereses, lo dice');

  // Conversor de tasas: 2 % mensual = 24 % N. M. V. = 26,82 % E. A.
  await p.click('.deu-conv summary'); await p.waitForTimeout(150);
  await p.selectOption('#conv-t', 'mv'); await p.fill('#conv-v', '2'); await p.waitForTimeout(150);
  const conv = (await p.textContent('#conv-res')).replace(/\u00a0/g, ' ');
  ok(/26,82 %/.test(conv) && /24 %/.test(conv), 'convierte 2 % mensual: ' + conv);
  await p.selectOption('#conv-t', 'ea'); await p.waitForTimeout(150);
  ok(/0,17 %/.test((await p.textContent('#conv-res')).replace(/\u00a0/g, ' ')), 'al cambiar el tipo recalcula (2 % E. A. = 0,17 % mensual)');

  ok(errs.length === 0, 'sin errores en la página: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien');
  process.exit(fallas ? 1 : 0);
})();
