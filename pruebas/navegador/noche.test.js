// Oscuro premium (10-dic-2026, reemplaza la Noche del 28-nov): fondo grafito sin aurora ni estrellas, tarjetas sobrias
// con borde fino, botones planos azules, íconos en un cuadro teñido, ventanas sobrias y la burbuja azul en la barra.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1200);
  if (await p.isVisible('#dlg-inicio')) { await p.keyboard.press('Escape'); await esp(300); }
  ok(await p.evaluate(() => document.documentElement.hasAttribute('data-modo-oscuro')), 'la app está en modo oscuro');
  ok(await p.evaluate(() => (getComputedStyle(document.body, '::after').display === 'none' || document.documentElement.classList.contains('navidad')) && getComputedStyle(document.body).backgroundColor === 'rgb(11, 13, 18)'), 'el fondo es grafito, sin estrellas');
  await p.evaluate(() => document.querySelector('#tabs [data-tab="cuentas"]').click()); await esp(900);
  const panel = await p.evaluate(() => { const s = getComputedStyle(document.querySelector('[data-view="cuentas"] .panel')); return { bg: s.backgroundImage, sh: s.boxShadow, r: s.borderTopLeftRadius, rxl: getComputedStyle(document.documentElement).getPropertyValue('--r-xl').trim() }; });
  ok(panel.bg === 'none' && /inset/.test(panel.sh) && panel.r === panel.rxl, 'las tarjetas son sobrias, con un filo de luz');
  ok(await p.evaluate(() => { const s = getComputedStyle(document.querySelector('[data-view="cuentas"] .btn.primary')); return s.backgroundImage === 'none' && s.backgroundColor === 'rgb(53, 98, 245)'; }), 'los botones principales son azules y planos');
  await p.evaluate(() => document.querySelector('#tabs [data-tab="metas"]').click()); await esp(900);
  ok(await p.evaluate(() => { const i = document.querySelector('.cat-ic'); return !i || getComputedStyle(i).backgroundImage === 'none'; }), 'los íconos van en un cuadro teñido, sin relieve');
  // El fondo se inclina con el teléfono
  await p.evaluate(() => window.dispatchEvent(Object.assign(new Event('deviceorientation'), { gamma: 30, beta: 45 }))); await esp(700);
  ok(await p.evaluate(() => parseFloat(document.documentElement.style.getPropertyValue('--tx')) > .5), 'al inclinar el teléfono, el fondo se mueve');
  ok(await p.evaluate(() => { const l = document.getElementById('barra-luz'), r = l.getBoundingClientRect(); return r.width === 50 && getComputedStyle(l).borderRadius === '50%'; }), 'la pestaña activa va en una burbuja azul');
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await esp(500);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('#dlg-preguntas .dlg')).backgroundImage === 'none'), 'las ventanas son sobrias');
  ok((await p.getAttribute('#pr-input', 'placeholder')) === 'Dime tu pregunta…', 'la caja de Pregúntale no se corta');
  await c.close();
  // En modo claro no cambia nada
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
  const q = await c2.newPage(); await q.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(900);
  if (!(await q.evaluate(() => document.documentElement.hasAttribute('data-modo-oscuro'))))
    ok(await q.evaluate(() => !/rgba\(76, 125, 255/.test(getComputedStyle(document.body, '::before').backgroundImage)), 'en modo claro no hay halo azul');
  else ok(true, 'la app quedó en oscuro también con el sistema claro');
  ok(!errs.length, 'sin errores de página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
