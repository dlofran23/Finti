// Tarjetas de crédito (12-dic-2026): día de corte, día de pago y tasa en la cuenta de la tarjeta; a qué corte entra una
// compra de hoy, hasta cuándo se paga, el mejor día para comprar y "¿A cuántas cuotas?" con lo que cuesta diferir.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const estado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')));
const T = async (p, s) => (await p.textContent(s)).replace(/[\u00a0\u202f]/g, ' ');
const pestana = (p, t) => p.evaluate((x) => document.querySelector('#tabs [data-tab="' + x + '"]').click(), t);
async function sinGuiado(p) { if (await p.isVisible('#dlg-inicio')) { await p.keyboard.press('Escape'); await esp(300); } }
const miles = (n) => '$ ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  // Hora fija: 12 de diciembre de 2026
  await c.addInitScript(() => {
    const D = Date, fixed = new D(2026, 11, 12, 10, 0).getTime();
    Date = class extends D { constructor(...a) { super(...(a.length ? a : [fixed])); } static now() { return fixed; } };
  });
  await c.addInitScript(() => {
    if (localStorage.getItem('presupuesto-web-sin-cuenta')) return;
    localStorage.setItem('presupuesto-web-sin-cuenta', JSON.stringify({ mes: '2026-12', meses: { '2026-12': { ingresos: [{ id: 'i1', concepto: 'Sueldo', plan: 3000000, real: 3000000 }], gastos: [] } },
      cuentas: [{ id: 'c1', nombre: 'Visa Bancolombia', tipo: 'tarjeta', saldo: 800000, cupo: 4000000, ini: true }, { id: 'c2', nombre: 'Ahorros', tipo: 'banco', saldo: 1200000, ini: true }] }));
  });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1000); await sinGuiado(p);
  await pestana(p, 'cuentas'); await esp(400); await p.click('#cta-editar'); await esp(200);

  // Solo la tarjeta lleva los datos nuevos
  ok(await p.$$eval('#cuentas-body .tj-datos', (l) => l.map((x) => x.dataset.tjId).join()) === 'c1', 'solo la tarjeta de crédito tiene corte, pago y tasa');
  ok(/Pon el día de corte y el de pago/.test(await T(p, '[data-tj-id="c1"]')), 'sin datos, pide el día de corte y el de pago');

  // Corte el 15, pago el 2 del mes siguiente, tasa 26,5 % E. A.
  await p.fill('[data-tj-id="c1"] [data-tj="corte"]', '15'); await p.press('[data-tj-id="c1"] [data-tj="corte"]', 'Tab'); await esp(200);
  await p.fill('[data-tj-id="c1"] [data-tj="pagoDia"]', '2'); await p.press('[data-tj-id="c1"] [data-tj="pagoDia"]', 'Tab'); await esp(200);
  await p.fill('[data-tj-id="c1"] [data-tj="tasa"]', '26,5'); await p.press('[data-tj-id="c1"] [data-tj="tasa"]', 'Tab'); await esp(300);
  const st = await estado(p), tj = st.cuentas.find((x) => x.id === 'c1');
  ok(tj.corte === 15 && tj.pagoDia === 2 && tj.tasa === 26.5 && tj.cupo === 4000000, 'guarda corte, día de pago y tasa en la cuenta: ' + JSON.stringify(tj));
  ok(!('corte' in st.cuentas.find((x) => x.id === 'c2')), 'la cuenta de ahorros no recibe esos campos');
  const txt = await T(p, '[data-tj-id="c1"]');
  ok(/Lo que compres hoy entra al corte del 15 de diciembre y lo pagas hasta el 2 de enero \(en 21 días\)\./.test(txt), 'dice a qué corte entra una compra de hoy y hasta cuándo se paga: ' + txt.slice(0, 160));
  ok(/Mejor día para comprar: El 16 de diciembre, justo después del corte\. Esa compra la pagas hasta el 2 de febrero: 48 días después\./.test(txt), 'y el mejor día para comprar');

  // Fechas en los bordes: corte el 31 en febrero, y una compra el mismo día del corte entra en ese corte
  const bordes = await p.evaluate(() => {
    const f = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), t = window.__tarjetas;
    const a = t.ciclo({ corte: 31, pagoDia: 15 }, new Date(2027, 1, 10)), b2 = t.ciclo({ corte: 15, pagoDia: 30 }, new Date(2026, 11, 15));
    return [f(a.corte), f(a.pago), f(b2.corte), f(b2.pago)].join(' ');
  });
  ok(bordes === '2027-2-28 2027-3-15 2026-12-15 2026-12-30', 'el corte del 31 cae el último día de febrero y el día del corte entra en ese corte: ' + bordes);

  // ¿A cuántas cuotas?
  await p.click('[data-tj-cuotas="c1"]'); await esp(400);
  ok(await p.isVisible('#dlg-cuotas'), 'abre ¿A cuántas cuotas?');
  ok(await p.inputValue('#cu-tasa') === '26,5' && /Visa Bancolombia/.test(await T(p, '#cu-tasa-nota')), 'usa la tasa guardada en la tarjeta');
  await p.fill('#cu-monto', '1.000.000'); await esp(200);
  const filas = await p.$$eval('#cu-res .cu-tabla tbody tr', (l) => l.map((r) => [...r.cells].map((x) => x.textContent.replace(/[\u00a0\u202f]/g, ' '))));
  ok(filas.map((f) => f[0]).join() === '1,2,3,6,12,24,36', 'muestra 1, 2, 3, 6, 12, 24 y 36 cuotas');
  ok(filas[0][1] === '$ 1.000.000' && filas[0][3] === 'Sin intereses', 'a una cuota no hay intereses');
  const r = Math.pow(1.265, 1 / 12) - 1, c36 = 1e6 * r / (1 - Math.pow(1 + r, -36));
  ok(filas[6][1] === miles(c36) && filas[6][2] === miles(c36 * 36) && filas[6][3] === miles(c36 * 36 - 1e6), 'a 36 cuotas calcula cuota, total e intereses: ' + filas[6].join(' | '));
  ok(new RegExp('A 36 cuotas pagas ' + miles(c36 * 36).replace(/\$/, '\\$').replace(/\./g, '\\.')).test(await T(p, '#cu-res')), 'lo dice en una frase');
  await p.screenshot({ path: __dirname + '/capturas/tarjetas-cuotas.png' });
  await p.fill('#cu-monto', '1 millón'); await esp(200);
  ok((await p.$$eval('#cu-res .cu-tabla tbody tr', (l) => l.length)) === 7, 'entiende "1 millón"');
  await p.fill('#cu-tasa', '0'); await esp(200);
  ok(/Escribe la tasa efectiva anual/.test(await T(p, '#cu-res')), 'sin tasa, la pide');
  await p.keyboard.press('Escape'); await esp(300);

  // Sin tasa guardada, supone la de usura y lo dice
  await p.fill('[data-tj-id="c1"] [data-tj="tasa"]', ''); await p.press('[data-tj-id="c1"] [data-tj="tasa"]', 'Tab'); await esp(300);
  ok(!('tasa' in (await estado(p)).cuentas.find((x) => x.id === 'c1')), 'borrar la tasa la quita');
  await p.click('[data-tj-cuotas="c1"]'); await esp(400);
  ok(/tasa de usura/.test(await T(p, '#cu-tasa-nota')) && (await p.inputValue('#cu-tasa')) !== '', 'sin tasa guardada, supone la de usura y lo dice');
  await p.keyboard.press('Escape'); await esp(300);
  await p.screenshot({ path: __dirname + '/capturas/tarjetas-cuenta.png', fullPage: false });

  ok(!errs.length, 'sin errores en la página: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien');
  process.exit(fallas ? 1 : 0);
})();
