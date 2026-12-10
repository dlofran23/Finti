// Toda ventana se cierra con la ×, con Escape y tocando afuera (10-dic-2026: Prima, renta y 4x1000, Lista de mercado,
// Elegir banco, Dividir y PQR no se cerraban). Menos las que exigen respuesta: aceptar los términos y la mudanza.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const OBLIGADAS = ['dlg-acepto', 'dlg-mudanza'];
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1000);
  const ids = await p.evaluate((ob) => [...document.querySelectorAll('.dlg-backdrop[id]')].map((d) => d.id).filter((id) => !ob.includes(id) && document.querySelector('#' + id + ' [data-close]')), OBLIGADAS);
  const abrir = (id) => p.evaluate((id) => { document.getElementById(id).hidden = false; }, id);
  const abierta = (id) => p.evaluate((id) => !document.getElementById(id).hidden, id);
  const malX = [], malEsc = [], malFuera = [];
  for (const id of ids) {
    await abrir(id); await p.evaluate((id) => document.querySelector('#' + id + ' [data-close]').click(), id); await esp(60);
    if (await abierta(id)) { malX.push(id); await p.evaluate((id) => { document.getElementById(id).hidden = true; }, id); }
    await abrir(id); await p.keyboard.press('Escape'); await esp(60);
    if (await abierta(id)) { malEsc.push(id); await p.evaluate((id) => { document.getElementById(id).hidden = true; }, id); }
    await abrir(id); await p.evaluate((id) => document.getElementById(id).dispatchEvent(new MouseEvent('click', { bubbles: true })), id); await esp(60);
    if (await abierta(id)) { malFuera.push(id); await p.evaluate((id) => { document.getElementById(id).hidden = true; }, id); }
  }
  ok(ids.length >= 30, 'revisa ' + ids.length + ' ventanas');
  ok(!malX.length, 'todas se cierran con la ×' + (malX.length ? ': faltan ' + malX.join(', ') : ''));
  ok(!malEsc.length, 'todas se cierran con Escape' + (malEsc.length ? ': faltan ' + malEsc.join(', ') : ''));
  ok(!malFuera.length, 'todas se cierran tocando afuera' + (malFuera.length ? ': faltan ' + malFuera.join(', ') : ''));
  ok(ids.includes('dlg-col') && ids.includes('dlg-lista'), 'incluye Prima, renta y 4x1000 y Lista de mercado');
  ok(!errs.length, 'sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
