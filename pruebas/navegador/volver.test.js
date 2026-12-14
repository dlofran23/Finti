// Volver sin culpa (12-dic-2026): tras 3 días o más sin actividad, Inicio recibe sin regaños y ofrece pasos cortos para
// ponerse al día (bandeja, pagos que se pasaron, efectivo y cuadrar la billetera). "Listo, estoy al día" lo cierra por hoy.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const estado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')));
const T = async (p, s) => (await p.textContent(s)).replace(/[  ]/g, ' ');
async function sinGuiado(p) { if (await p.isVisible('#dlg-inicio')) { await p.keyboard.press('Escape'); await esp(300); } }
function datos(ultimo, extra) {
  return Object.assign({ mes: '2026-12', meses: { '2026-12': { ingresos: [{ id: 'i1', concepto: 'Sueldo', plan: 3000000, real: 3000000 }], gastos: [{ id: 'g1', concepto: 'Mercado', cat: 'alimentacion', dia: 0, plan: 600000, real: 100000 }] } },
    actividad: [ultimo], registros: [ultimo] }, extra || {});
}
async function abrir(b, st) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => {   // 12 de diciembre de 2026, 10 a. m.
    const D = Date, fixed = new D(2026, 11, 12, 10, 0).getTime();
    Date = class extends D { constructor(...a) { super(...(a.length ? a : [fixed])); } static now() { return fixed; } };
  });
  await c.addInitScript((s) => { if (!localStorage.getItem('presupuesto-web-sin-cuenta')) localStorage.setItem('presupuesto-web-sin-cuenta', s); }, JSON.stringify(st));
  const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1200); await sinGuiado(p);
  return p;
}
(async () => {
  const b = await chromium.launch(); const errs = [];
  // Una semana sin abrir, con 2 movimientos en la bandeja y un pago que se pasó
  const p = await abrir(b, datos('2026-12-05', {
    pendientes: [{ id: 'q1', origen: 'android', banco: 'Bancolombia', tipo: 'gasto', monto: 25000, comercio: 'Exito', fecha: '2026-12-08', hora: '10:00', confianza: 'alta' },
      { id: 'q2', origen: 'android', banco: 'Nequi', tipo: 'gasto', monto: 12000, comercio: 'Rappi', fecha: '2026-12-10', hora: '20:00', confianza: 'alta' }],
    porPagar: [{ id: 'p1', nombre: 'Internet', monto: 90000, f: 'mensual', dia: 8, fecha: '', cat: 'servicios', cuenta: '', aviso: 2, creado: '2026-11-01', pagos: { '2026-11': '2026-11-08' } }] }));
  ok(await p.isVisible('#volver'), 'tras 7 días sin actividad, Inicio muestra el repaso');
  ok(/Pasaron 7 días desde la última vez\. No pasa nada: Te pones al día en un minuto\./.test(await T(p, '#volver-p')), 'lo dice sin regañar: ' + await T(p, '#volver-p'));
  const pasos = await p.$$eval('#volver-pasos [data-volver]', (l) => l.map((x) => x.dataset.volver).join());
  ok(pasos === 'bandeja,pagos,efectivo,cuadre', 'pasos: bandeja, pagos, efectivo y cuadre: ' + pasos);
  const txt = await T(p, '#volver-pasos');
  ok(/Llegaron 2 movimientos de tu banco por confirmar\./.test(txt) && /Se pasó la fecha de Internet\./.test(txt), 'cuenta lo de la bandeja y el pago que se pasó');
  await p.screenshot({ path: __dirname + '/capturas/volver.png' });
  await p.click('[data-volver="bandeja"]'); await esp(500);
  ok(await p.isVisible('#dlg-bandeja'), 'Revisarlos abre la bandeja');
  await p.keyboard.press('Escape'); await esp(400);
  ok(await p.$eval('#volver-pasos li:first-child', (x) => x.classList.contains('hecho')), 'y queda marcado como hecho');
  await p.click('[data-volver="efectivo"]'); await esp(500);
  ok(await p.isVisible('#dlg-charla'), 'Cuéntamelo abre Cuéntame un gasto');
  await p.keyboard.press('Escape'); await esp(400);
  await p.click('[data-volver="cuadre"]'); await esp(900);
  ok(/billetera/i.test(await T(p, '#ch-log')), 'Cuadrar mi billetera pregunta cuánto hay en la billetera: ' + (await T(p, '#ch-log')).slice(-90));
  await p.keyboard.press('Escape'); await esp(400);
  await p.click('#volver-listo'); await esp(600);
  ok(!(await p.isVisible('#volver')), 'Listo, estoy al día lo cierra');
  const st = await estado(p);
  ok(st.actividad.includes('2026-12-12'), 'y cuenta hoy como día con actividad');
  await p.reload({ waitUntil: 'networkidle' }); await esp(1200); await sinGuiado(p);
  ok(!(await p.isVisible('#volver')), 'no vuelve a salir hoy');
  errs.push(...p.errs);

  // Ayer hubo actividad: no sale
  const p2 = await abrir(b, datos('2026-12-11'));
  ok(!(await p2.isVisible('#volver')), 'con actividad ayer no sale');
  errs.push(...p2.errs);
  // Dos días: tampoco
  const p3 = await abrir(b, datos('2026-12-10'));
  ok(!(await p3.isVisible('#volver')), 'con 2 días sin abrir tampoco');
  errs.push(...p3.errs);
  // Sin bandeja ni pagos vencidos: solo efectivo y cuadre
  const p4 = await abrir(b, datos('2026-12-01'));
  ok(await p4.isVisible('#volver') && (await p4.$$eval('#volver-pasos [data-volver]', (l) => l.map((x) => x.dataset.volver).join())) === 'efectivo,cuadre', 'sin bandeja ni pagos vencidos, solo efectivo y cuadre');
  await p4.click('#volver-x'); await esp(400);
  ok(!(await p4.isVisible('#volver')), 'la × también lo cierra por hoy');
  errs.push(...p4.errs);

  ok(!errs.length, 'sin errores en la página: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien');
  process.exit(fallas ? 1 : 0);
})();
