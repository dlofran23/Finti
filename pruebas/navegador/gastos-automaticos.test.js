// Gastos fijos automáticos (12-dic-2026): con "Auto" encendido en un gasto con día de pago, al llegar ese día lo
// planeado pasa solo a Real, una sola vez por mes y solo si Real sigue en 0. Y los montos de la tabla muestran los
// puntos de miles mientras se escriben.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const estado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')));
const fila = (st, id) => st.meses['2026-12'].gastos.find((g) => g.id === id);
const pestana = (p, t) => p.evaluate((x) => document.querySelector('#tabs [data-tab="' + x + '"]').click(), t);
async function sinGuiado(p) { if (await p.isVisible('#dlg-inicio')) { await p.keyboard.press('Escape'); await esp(300); } }
(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  // Hora fija: 12 de diciembre de 2026
  await c.addInitScript(() => {
    const D = Date, fixed = new D(2026, 11, 12, 10, 0).getTime();
    Date = class extends D { constructor(...a) { super(...(a.length ? a : [fixed])); } static now() { return fixed; } };
  });
  await c.addInitScript(() => {
    if (localStorage.getItem('presupuesto-web-sin-cuenta')) return;
    localStorage.setItem('presupuesto-web-sin-cuenta', JSON.stringify({ mes: '2026-12', meses: { '2026-12': {
      ingresos: [{ id: 'i1', concepto: 'Sueldo', plan: 4000000, real: 4000000 }],
      gastos: [
        { id: 'g1', concepto: 'Seguridad social', cat: 'salud', dia: 5, plan: 600000, real: 0, auto: true },
        { id: 'g2', concepto: 'Arriendo', cat: 'vivienda', dia: 20, plan: 1200000, real: 0, auto: true },
        { id: 'g3', concepto: 'Netflix', cat: 'suscripciones', dia: 3, plan: 30000, real: 26900, auto: true },
        { id: 'g4', concepto: 'Gimnasio', cat: 'salud', dia: 1, plan: 100000, real: 0 },
        { id: 'g5', concepto: 'Internet', cat: 'vivienda', dia: 0, plan: 90000, real: 0 },
        { id: 'g6', concepto: 'Mercado', cat: 'alimentacion', dia: 0, plan: 900000, real: 0 },
      ] } } }));
  });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#presupuesto', { waitUntil: 'networkidle' }); await esp(1200); await sinGuiado(p);
  await pestana(p, 'presupuesto'); await esp(400);

  // Al abrir: el que ya llegó a su día se aplica; el que no, espera; el que ya tenía algo anotado no se toca
  let st = await estado(p);
  ok(fila(st, 'g1').real === 600000 && fila(st, 'g1').hecho === '2026-12-12', 'Seguridad social (día 5) pasó sola a Real: ' + JSON.stringify(fila(st, 'g1')));
  ok(fila(st, 'g2').real === 0 && !fila(st, 'g2').hecho, 'Arriendo (día 20) todavía no se aplica');
  ok(fila(st, 'g3').real === 26900 && fila(st, 'g3').hecho, 'Netflix ya tenía algo anotado: Finti no lo toca');
  ok(fila(st, 'g4').real === 0, 'sin "Auto" no se aplica nada');
  const mov = st.movs.find((m) => m.c === 'Seguridad social');
  ok(mov && mov.f === '2026-12-05' && mov.m === 600000 && mov.o === 'auto', 'queda en los movimientos con la fecha del pago: ' + JSON.stringify(mov));
  ok(/Llegó el día: Seguridad social pasó a Real con \$\s600\.000/.test(await p.textContent('#toasts')), 'avisa que se aplicó solo: ' + await p.textContent('#toasts'));
  ok(await p.getAttribute('#tb-gas tr[data-id="g1"] [data-auto]', 'aria-pressed') === 'true', 'el botón Auto se ve encendido');
  ok((await p.inputValue('#gas-r-g1')) === '600.000', 'la tabla muestra el Real aplicado');
  await p.screenshot({ path: __dirname + '/capturas/gastos-automaticos.png' });

  // Al volver a abrir no se aplica dos veces
  await p.reload({ waitUntil: 'networkidle' }); await esp(1200); await sinGuiado(p);
  st = await estado(p);
  ok(st.movs.filter((m) => m.c === 'Seguridad social').length === 1 && fila(st, 'g1').real === 600000, 'al volver a abrir no se aplica dos veces');
  await pestana(p, 'presupuesto'); await esp(400);

  // Encender Auto en un gasto cuyo día ya pasó lo aplica de una vez, y se puede deshacer
  await p.click('#tb-gas tr[data-id="g4"] [data-auto]'); await esp(400);
  st = await estado(p);
  ok(fila(st, 'g4').auto === true && fila(st, 'g4').real === 100000, 'encender Auto con el día ya pasado lo aplica: ' + JSON.stringify(fila(st, 'g4')));
  await p.click('#toasts .toast:last-child button'); await esp(400);
  st = await estado(p);
  ok(fila(st, 'g4').real === 0 && !st.movs.some((m) => m.c === 'Gimnasio') && fila(st, 'g4').hecho, 'Deshacer lo devuelve a 0 y no se vuelve a aplicar este mes');
  await p.reload({ waitUntil: 'networkidle' }); await esp(1200); await sinGuiado(p);
  ok(fila(await estado(p), 'g4').real === 0, 'tras deshacer y volver a abrir sigue en 0');
  await pestana(p, 'presupuesto'); await esp(400);

  // Sin día de pago, Auto pide el día; al ponerlo (ya cumplido) se aplica
  await p.click('#tb-gas tr[data-id="g5"] [data-auto]'); await esp(300);
  ok(/Ponle el día de pago/.test(await p.textContent('#toasts')), 'sin día, pide el día de pago');
  ok(fila(await estado(p), 'g5').real === 0, 'sin día no aplica nada');
  await p.fill('#gas-d-g5', '10'); await p.press('#gas-d-g5', 'Tab'); await esp(400);
  st = await estado(p);
  ok(fila(st, 'g5').dia === 10 && fila(st, 'g5').real === 90000, 'al poner el día 10 se aplica');

  // Apagar Auto lo quita del estado
  await p.click('#tb-gas tr[data-id="g2"] [data-auto]'); await esp(300);
  ok(!('auto' in fila(await estado(p), 'g2')), 'apagar Auto lo quita');

  // Montos con puntos de miles mientras se escriben
  await p.click('#gas-p-g6', { clickCount: 3 }); await p.keyboard.type('1500000'); await esp(200);
  ok((await p.inputValue('#gas-p-g6')) === '1.500.000', 'al escribir 1500000 se ve 1.500.000: ' + await p.inputValue('#gas-p-g6'));
  ok(fila(await estado(p), 'g6').plan === 1500000, 'y se guarda 1500000');
  // Corregir en la mitad: el cursor se queda después del mismo dígito
  await p.evaluate(() => { const i = document.getElementById('gas-p-g6'); i.focus(); i.setSelectionRange(3, 3); });
  await p.keyboard.type('2'); await esp(200);
  const cur = await p.evaluate(() => { const i = document.getElementById('gas-p-g6'); return [i.value, i.selectionStart]; });
  ok(cur[0] === '15.200.000' && cur[1] === 4, 'escribir en la mitad deja el cursor en su sitio: ' + cur.join(' @ '));
  await p.keyboard.press('Backspace'); await esp(200);
  ok((await p.inputValue('#gas-p-g6')) === '1.500.000', 'borrar en la mitad también reacomoda los puntos');
  await p.click('#gas-p-g6', { clickCount: 3 }); await p.keyboard.press('Backspace'); await p.keyboard.type('0'); await p.keyboard.type('8'); await esp(200);
  ok((await p.inputValue('#gas-p-g6')) === '8', 'sin ceros a la izquierda');

  // Un mes nuevo copiado conserva "Auto" pero no lo ya aplicado
  await p.evaluate(() => {
    document.getElementById('btn-nuevo-mes').click();
    document.getElementById('f-nuevo-mes').value = '2027-01'; document.getElementById('f-copiar').checked = true;
    document.getElementById('btn-crear-mes').click();
  });
  await esp(600);
  st = await estado(p);
  const ene = st.meses['2027-01'] && st.meses['2027-01'].gastos.find((g) => g.concepto === 'Seguridad social');
  ok(ene && ene.auto === true && !ene.hecho && ene.real === 0, 'el mes nuevo conserva Auto sin lo aplicado: ' + JSON.stringify(ene));

  await p.setViewportSize({ width: 390, height: 844 }); await pestana(p, 'presupuesto'); await esp(500);
  await p.evaluate(() => document.getElementById('h-gas').scrollIntoView());
  await esp(300);
  await p.screenshot({ path: __dirname + '/capturas/gastos-automaticos-celular.png' });

  ok(!errs.length, 'sin errores en la página: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien');
  process.exit(fallas ? 1 : 0);
})();
