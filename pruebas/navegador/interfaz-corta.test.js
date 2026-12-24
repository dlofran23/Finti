// Una interfaz más corta (24-dic-2026): Tu presupuesto por filas en el celular, Cuentas en tres pestañas, una sola lista
// de gastos en Inicio y Pregúntale en la barra de abajo. En el computador siguen las tablas del presupuesto.
require('./sin-bienvenida.js'); const { chromium } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8787';
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok' : 'FALLA') + ' - ' + m); if (!c) fallas++; };
const esp = (n) => new Promise((r) => setTimeout(r, n));
const estado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')));
const mes = async (p) => { const s = await estado(p); return s.meses[s.mes]; };
const ir = async (p, v) => { await p.evaluate((x) => { location.hash = '#' + x; }, v); await esp(500); };
const foto = (p, n) => p.screenshot({ path: path.join(__dirname, 'capturas', n + '.png') });
const pestana = (p) => p.evaluate(() => ({ vista: document.body.dataset.vista, sel: document.querySelector('#cta-tabs [aria-selected="true"]').textContent.trim(),
  plata: !document.getElementById('cta-plata').hidden, pagar: !document.getElementById('cta-pagar').hidden, deben: !document.getElementById('cta-deben').hidden }));

(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1000);

  // --- Tu presupuesto en el celular ---
  await ir(p, 'presupuesto');
  ok(await p.isVisible('#pf-cel') && !(await p.isVisible('#tb-gas')) && !(await p.isVisible('#tb-ing')), 'en el celular el presupuesto son filas, no tablas');
  ok((await p.$$eval('#pf-gastos .pf-cab h3', (l) => l.map((x) => x.textContent).join())) === 'Necesidades,Gustos,Ahorro', 'agrupadas en Necesidades, Gustos y Ahorro');
  await foto(p, 'corta-presupuesto');
  // Editar
  const id = await p.$eval('#pf-gastos .pf-fila', (x) => x.dataset.pf);
  const filas = (await p.$$('#pf-gastos .pf-fila')).length;
  await p.click('#pf-gastos .pf-fila >> nth=0'); await esp(300);
  ok(await p.isVisible('#dlg-fila') && (await p.textContent('#pf-t')) === 'Editar gasto', 'tocar una fila abre la hoja para editarla');
  await foto(p, 'corta-hoja');
  await p.fill('#pf-plan', ''); await p.type('#pf-plan', '1250000');
  ok((await p.inputValue('#pf-plan')) === '1.250.000', 'el monto muestra los puntos al escribir');
  ok(!/1\.250\.000/.test(await p.textContent('.pf-fila[data-pf="' + id + '"]')), 'nada cambia hasta tocar Guardar');
  await p.click('#pf-form [type="submit"]'); await esp(400);
  ok(!(await p.isVisible('#dlg-fila')) && (await mes(p)).gastos.find((x) => x.id === id).plan === 1250000, 'Guardar cambia lo planeado');
  ok(/1\.250\.000/.test(await p.textContent('.pf-fila[data-pf="' + id + '"]')), 'y la fila lo muestra');
  const n0 = (await mes(p)).gastos.length;
  ok(filas === n0, 'hay una fila por cada gasto: ' + n0);
  // Cerrar sin guardar no cambia nada
  await p.click('.pf-fila[data-pf="' + id + '"]'); await esp(200); await p.fill('#pf-plan', '1'); await p.keyboard.press('Escape'); await esp(300);
  ok((await mes(p)).gastos.find((x) => x.id === id).plan === 1250000, 'cerrar la hoja sin guardar no cambia nada');
  // Agregar: pide el nombre y, si se anota solo, el día
  await p.click('#pf-add-gas'); await esp(300);
  ok(!(await p.isVisible('#pf-borrar')), 'un gasto nuevo no ofrece Eliminar');
  await p.click('#pf-form [type="submit"]');
  ok(/nombre/.test(await p.textContent('#pf-err')) && (await mes(p)).gastos.length === n0, 'sin nombre no se guarda y dice por qué');
  await p.fill('#pf-nombre', 'Gimnasio'); await p.fill('#pf-plan', '90000'); await p.click('label[for="pf-auto"] b');
  await p.click('#pf-form [type="submit"]');
  ok(/día de pago/.test(await p.textContent('#pf-err')), 'para anotarse solo pide el día de pago');
  await p.fill('#pf-dia', '31'); await p.click('#pf-form [type="submit"]'); await esp(400);
  const gim = (await mes(p)).gastos.find((x) => x.concepto === 'Gimnasio');
  ok(gim && gim.plan === 90000 && gim.dia === 31 && gim.auto === true, 'el gasto nuevo queda con su monto, su día y Auto: ' + JSON.stringify(gim));
  // Eliminar y deshacer
  await p.click('.pf-fila[data-pf="' + gim.id + '"]'); await esp(200); await p.click('#pf-borrar'); await esp(400);
  ok(!(await mes(p)).gastos.some((x) => x.id === gim.id) && !(await p.$('.pf-fila[data-pf="' + gim.id + '"]')), 'Eliminar lo quita');
  await p.locator('button', { hasText: 'Deshacer' }).last().click(); await esp(400);
  ok((await mes(p)).gastos.some((x) => x.id === gim.id) && await p.isVisible('.pf-fila[data-pf="' + gim.id + '"]'), 'Deshacer lo devuelve');
  await p.click('#pf-add-ing'); await esp(200);
  ok((await p.textContent('#pf-t')) === 'Agregar ingreso' && !(await p.isVisible('#pf-dia')), 'un ingreso no pide categoría ni día');
  await p.fill('#pf-nombre', 'Clases'); await p.fill('#pf-real', '200000'); await p.click('#pf-form [type="submit"]'); await esp(300);
  ok((await mes(p)).ingresos.some((x) => x.concepto === 'Clases' && x.real === 200000), 'agregar un ingreso funciona');

  // --- Cuentas en pestañas ---
  await ir(p, 'cuentas'); let t = await pestana(p);
  ok(t.vista === 'cuentas' && /^Mi plata/.test(t.sel) && t.plata && !t.pagar && !t.deben, 'Cuentas abre en Mi plata: ' + JSON.stringify(t));
  await foto(p, 'corta-mi-plata');
  await p.locator('#cta-tabs [role="tab"]', { hasText: 'Por pagar' }).click(); await esp(300); t = await pestana(p);
  ok(t.pagar && !t.plata && await p.isVisible('#porpagar-body'), 'tocar Por pagar muestra solo esa parte');
  await foto(p, 'corta-por-pagar');
  ok(!(await p.isVisible('#calpag-grid')) && (await p.getAttribute('#calpag-ver', 'aria-expanded')) === 'false', 'en el celular el calendario empieza plegado');
  await p.click('#calpag-ver'); await esp(300);
  ok(await p.isVisible('#calpag-grid') && (await p.getAttribute('#calpag-ver', 'aria-expanded')) === 'true', 'y se abre al tocar su título');
  await p.focus('#cta-tabs [aria-selected="true"]'); await p.keyboard.press('ArrowRight'); await esp(200); t = await pestana(p);
  ok(t.deben && /^Te deben/.test(t.sel), 'con el teclado, la flecha pasa a Te deben');
  for (const [h, k] of [['por-pagar', 'pagar'], ['te-deben', 'deben'], ['mi-plata', 'plata']]) {
    await ir(p, h); t = await pestana(p);
    ok(t.vista === 'cuentas' && t[k], 'el enlace #' + h + ' abre su pestaña');
  }
  // Saldo con puntos y negativo
  await p.click('#cta-editar'); await esp(300);
  const saldo = '.acct.sel [data-f="saldo"]', cid = await p.$eval('.acct.sel', (x) => x.dataset.id);
  await p.fill(saldo, ''); await p.type(saldo, '-1850000');
  const escrito = await p.inputValue(saldo);
  ok(escrito === '-1.850.000', 'el saldo muestra puntos y deja el signo menos: ' + escrito);
  await p.press(saldo, 'Tab'); await esp(300);
  ok((await estado(p)).cuentas.find((x) => x.id === cid).saldo === -1850000, 'y se guarda negativo');

  // --- Inicio y la barra de abajo ---
  await ir(p, 'inicio');
  ok((await p.textContent('#ct-t')) === '¿Cómo van tus gastos?' && !(await p.$('[data-view="inicio"] #h-donut')) && !!(await p.$('[data-view="analisis"] #h-donut')), 'Inicio tiene una sola lista de gastos; la dona pasó a Análisis');
  const lista = await p.$$eval('#ct-grid .pf-fila[data-cat]', (l) => l.map((x) => x.textContent));
  ok(lista.length >= 1 && lista.length <= 5 && !lista.some((x) => /^Ahorro.*Te pasaste/.test(x)), 'máximo cinco filas, y ahorrar nunca cuenta como pasarse: ' + lista.length);
  await foto(p, 'corta-inicio');
  ok((await p.$$eval('#barra [data-ir]', (l) => l.map((x) => x.dataset.ir).join())) === 'inicio,movimientos,preguntale,mas', 'la barra de abajo lleva Inicio, Movimientos, Pregúntale y Más');
  ok(await p.isVisible('#f-mes'), 'en Inicio se elige el mes');
  await p.click('#barra [data-ir="preguntale"]'); await esp(700);
  ok(await p.evaluate(() => document.body.dataset.vista) === 'preguntale' && (await p.getAttribute('#barra [data-ir="preguntale"]', 'aria-current')) === 'page', 'Pregúntale abre desde la barra y queda marcado');
  await ir(p, 'metas');
  ok((await p.getAttribute('#barra-mas', 'aria-current')) === 'page' && !(await p.isVisible('#f-mes')), 'Metas queda bajo Más, sin el selector del mes');
  for (const v of ['inicio', 'presupuesto', 'mi-plata', 'por-pagar', 'te-deben']) {
    await ir(p, v);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), v + ' cabe a lo ancho');
  }
  await c.close();

  // --- En el computador siguen las tablas y el calendario va al lado ---
  const c2 = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const q = await c2.newPage(); q.on('pageerror', (e) => errs.push(e.message));
  await q.goto(BASE + '/#presupuesto', { waitUntil: 'networkidle' }); await esp(1000);
  ok(await q.isVisible('#tb-gas') && !(await q.isVisible('#pf-cel')), 'en el computador el presupuesto sigue en tablas');
  await ir(q, 'por-pagar');
  const xy = await q.evaluate(() => { const r = (i) => document.getElementById(i).getBoundingClientRect(); return { a: r('porpagar-body').left, b: r('calpag-grid').left, v: r('calpag-grid').height }; });
  ok(xy.v > 50 && xy.b > xy.a + 300, 'y en Por pagar el calendario va a la derecha de la lista');

  ok(!errs.length, 'sin errores en la página: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
