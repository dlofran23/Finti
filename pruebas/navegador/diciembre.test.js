// La app se pone al día sola y diciembre en Finti (10-dic-2026): abierta de la noche a la mañana, el saludo y "Hoy puedes
// gastar" se actualizan sin recargar; del 1 de diciembre al 6 de enero, Inicio lleva la fecha que toca y luces.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
async function abrir(b, inicio) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  // Reloj que la prueba puede adelantar: window.__salto suma milisegundos
  await c.addInitScript((t0) => { const D = Date, base = new D(...t0).getTime(), real = D.now(); window.__salto = 0;
    Date = class extends D { constructor(...a) { super(...(a.length ? a : [base + (D.now() - real) + window.__salto])); } static now() { return base + (D.now() - real) + window.__salto; } }; }, inicio);
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1200);
  return { c, p, errs };
}
const txt = (p, s) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent : ''; }, s);
(async () => {
  const b = await chromium.launch();
  // Las fechas de la temporada
  let { c, p, errs } = await abrir(b, [2026, 11, 18, 10, 0]);
  const f = await p.evaluate(() => [[2026, 11, 3], [2026, 11, 7], [2026, 11, 16], [2026, 11, 24], [2026, 11, 25], [2026, 11, 31], [2027, 0, 1], [2027, 0, 6], [2026, 10, 30]].map((a) => window.__diciembre.fecha(new Date(a[0], a[1], a[2], 12))));
  ok(f[0] === 'Temporada de alumbrados' && f[1] === 'Hoy es la noche de velitas' && f[2] === 'Novena de aguinaldos · Día 1' && /^Nochebuena/.test(f[3]) && f[4] === '¡Feliz Navidad!'
    && f[5] === 'Hoy se despide el año' && f[6] === '¡Feliz año nuevo!' && f[7] === 'Hoy llegan los Reyes Magos' && f[8] === '', 'las fechas que tocan: ' + f.join(' | '));
  ok(/Novena de aguinaldos · Día 3/.test(await txt(p, '#temporada-chip')) && await p.isVisible('#temporada-chip'), 'el 18 de diciembre, Inicio dice el día de la novena');
  ok(await p.evaluate(() => document.querySelectorAll('#hoy-card .luces b').length === 11 && getComputedStyle(document.querySelector('#hoy-card .luces')).display === 'block'), 'y lleva la tira de luces sobre "Hoy puedes gastar"');
  // Se apaga en Colores
  await p.evaluate(() => { const i = document.getElementById('f-temporada'); i.checked = false; i.dispatchEvent(new Event('change', { bubbles: true })); }); await esp(300);
  ok(await p.evaluate(() => !document.documentElement.classList.contains('navidad') && !document.querySelector('#temporada-chip:not([hidden])')), 'la temporada se apaga desde Colores');
  ok(!errs.length, 'sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await c.close();
  // Abierta de la noche a la mañana: se pone al día sola
  ({ c, p, errs } = await abrir(b, [2026, 11, 10, 23, 50]));
  ok(/^Buenas noches/.test(await txt(p, '#saludo-h')), 'de noche dice "Buenas noches"');
  await p.evaluate(() => { window.__salto = 10.6 * 3600 * 1000; }); // a las 10:26 a. m. del día siguiente
  await p.evaluate(() => window.__diciembre.alDia()); await esp(400);
  ok(/^Buenos días/.test(await txt(p, '#saludo-h')), 'a la mañana siguiente, sin recargar, dice "Buenos días": ' + (await txt(p, '#saludo-h')).slice(0, 40));
  ok(!errs.length, 'sin errores al ponerse al día' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await c.close();
  // En noviembre no hay nada de diciembre
  ({ c, p, errs } = await abrir(b, [2026, 10, 20, 10, 0]));
  ok(await p.evaluate(() => !document.documentElement.classList.contains('navidad') && !document.querySelector('#temporada-chip:not([hidden])') && !document.querySelector('#hoy-card .luces')), 'en noviembre no hay tema decembrino');
  await c.close();
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
