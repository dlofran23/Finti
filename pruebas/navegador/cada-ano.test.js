// Lo de cada año (12-dic-2026): las cuentas por pagar anuales se reparten en los meses que faltan; lo de este mes sale
// primero de lo libre del presupuesto y el resto del día a día, que "Hoy puedes gastar" ya descuenta. "Ya lo aparté".
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const estado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')));
const T = async (p, s) => (await p.textContent(s)).replace(/[  ]/g, ' ');
const pestana = (p, t) => p.evaluate((x) => document.querySelector('#tabs [data-tab="' + x + '"]').click(), t);
async function sinGuiado(p) { if (await p.isVisible('#dlg-inicio')) { await p.keyboard.press('Escape'); await esp(300); } }
(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  // Hora fija: 12 de diciembre de 2026 (quedan 20 días contando hoy)
  await c.addInitScript(() => {
    const D = Date, fixed = new D(2026, 11, 12, 10, 0).getTime();
    Date = class extends D { constructor(...a) { super(...(a.length ? a : [fixed])); } static now() { return fixed; } };
  });
  await c.addInitScript(() => {
    if (localStorage.getItem('presupuesto-web-sin-cuenta')) return;
    const pp = (id, nombre, monto, fecha, cat) => ({ id, nombre, monto, f: 'anual', dia: 1, fecha, cat, cuenta: '', aviso: 7, creado: '2026-12-01', pagos: {} });
    localStorage.setItem('presupuesto-web-sin-cuenta', JSON.stringify({ mes: '2026-12', meses: { '2026-12': {
      ingresos: [{ id: 'i1', concepto: 'Sueldo', plan: 3000000, real: 3000000 }],
      gastos: [{ id: 'g1', concepto: 'Arriendo', cat: 'vivienda', dia: 5, plan: 1200000, real: 1200000 }, { id: 'g2', concepto: 'Mercado', cat: 'alimentacion', dia: 0, plan: 900000, real: 0 },
        { id: 'g3', concepto: 'Ahorro', cat: 'ahorro', dia: 0, plan: 300000, real: 0 }] } },
      porPagar: [pp('p1', 'SOAT', 1200000, '2027-03-15', 'transporte'), pp('p2', 'Predial', 2400000, '2027-04-30', 'vivienda'), pp('p3', 'Regalos de diciembre', 500000, '2026-12-20', 'compras')] }));
  });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1000); await sinGuiado(p);

  // El cálculo: SOAT $ 1.200.000 en 3 meses = $ 400.000; predial $ 2.400.000 en 4 = $ 600.000; regalos se pagan este mes
  const plan = await p.evaluate(() => { const x = window.__cadaAno.plan(); return { total: x.total, items: x.items.map((i) => [i.b.nombre, i.meses, i.cuota].join(':')) }; });
  ok(plan.total === 1000000 && plan.items.join() === 'Regalos de diciembre:0:0,SOAT:3:400000,Predial:4:600000', 'reparte cada pago en los meses que faltan: ' + JSON.stringify(plan));
  const dd = await p.evaluate(() => window.__cadaAno.delDiaADia());
  ok(dd.libre === 600000 && dd.flex === 400000, 'saca primero lo libre del presupuesto ($ 600.000) y el resto del día a día ($ 400.000)');

  // Hoy puedes gastar: $ 900.000 / 20 = $ 45.000 sin lo de cada año; con $ 400.000 × 20/31 repartido en 20 días, unos $ 32.000
  ok(/\$ 32\.000/.test(await T(p, '#hoy-v')), 'Hoy puedes gastar ya descuenta lo de cada año: ' + await T(p, '#hoy-v'));
  ok(/Ya aparté \$ 258\.000 para lo de cada año\./.test(await T(p, '#hoy-s')), 'y lo dice: ' + await T(p, '#hoy-s'));

  await p.evaluate(() => { location.hash = '#por-pagar'; }); await esp(400);
  ok(!(await p.isVisible('#cadaano-body')) && /1\.000\.000/.test(await T(p, '#cadaano-res')), 'plegada, ya dice el total: ' + await T(p, '#cadaano-res')); await p.click('#cadaano-ver'); await esp(200);
  ok(await p.isVisible('#cadaano-panel'), 'Cuentas tiene la sección Lo de cada año');
  ok(/\$ 1\.000\.000 este mes/.test(await T(p, '#cadaano-chip')), 'con el total del mes');
  const cuerpo = await T(p, '#cadaano-body');
  ok(/Este mes aparta \$ 1\.000\.000 para lo de cada año\. Sale \$ 600\.000 de lo que tu presupuesto deja libre y \$ 400\.000 del día a día/.test(cuerpo), 'explica de dónde sale');
  ok(/Aparta \$ 400\.000 este mes \(3 meses hasta el pago\)\./.test(cuerpo) && /Se paga este mes\./.test(cuerpo), 'dice cuánto apartar en cada una y cuál se paga este mes');

  // Ya lo aparté y deshacer
  await p.click('[data-ca-listo="p1"]'); await esp(500);
  let st = await estado(p);
  ok(st.cadaAno && st.cadaAno.p1 && st.cadaAno.p1.a === 400000 && st.cadaAno.p1.m === '2026-12' && st.cadaAno.p1.v === '2027-03-15', 'Ya lo aparté guarda lo apartado: ' + JSON.stringify(st.cadaAno));
  ok(/Listo este mes: Apartaste \$ 400\.000\. Llevas \$ 400\.000\./.test(await T(p, '[data-ca="p1"]')), 'y la fila lo muestra');
  ok((await p.evaluate(() => window.__cadaAno.plan().total)) === 1000000, 'el total del mes no cambia al marcarlo');
  await p.click('[data-ca-deshacer="p1"]'); await esp(400);
  st = await estado(p);
  ok(st.cadaAno.p1.a === 0 && st.cadaAno.p1.m === '', 'Deshacer lo devuelve');

  // Agregar una sugerida
  await p.click('#cadaano-body [data-ca-nueva="Matrícula"]'); await esp(500);
  st = await estado(p); const mt = st.porPagar.find((x) => x.nombre === 'Matrícula');
  ok(mt && mt.f === 'anual' && mt.fecha === '2027-01-15' && mt.cat === 'educacion', 'Matrícula se agrega como pago de cada año en enero: ' + JSON.stringify(mt));
  ok(await p.evaluate(() => document.activeElement && document.activeElement.dataset.f === 'monto'), 'y deja lista la casilla del valor');

  // Sobrevive a recargar
  await p.click('[data-ca-listo="p2"]'); await esp(400);
  await p.reload({ waitUntil: 'networkidle' }); await esp(1000); await sinGuiado(p);
  st = await estado(p);
  ok(st.cadaAno.p2 && st.cadaAno.p2.a === 600000, 'lo apartado se conserva al recargar');
  await p.evaluate(() => { location.hash = '#por-pagar'; }); await esp(500); await p.click('#cadaano-ver'); await esp(200);
  await p.evaluate(() => document.querySelector('#cadaano-panel').scrollIntoView());
  await esp(300); await p.screenshot({ path: __dirname + '/capturas/cada-ano.png' });

  ok(!errs.length, 'sin errores en la página: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien');
  process.exit(fallas ? 1 : 0);
})();
