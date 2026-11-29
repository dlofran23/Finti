// Prima, renta y 4x1000 (29-nov-2026): las cuentas de Colombia, el aviso de temporada en Inicio y Pregúntale.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
async function abrir(b, mes, dia) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(([m, d]) => { const D = Date, f = new D(2026, m, d, 10, 0).getTime(); Date = class extends D { constructor(...a) { super(...(a.length ? a : [f])); } static now() { return f; } }; }, [mes, dia]);
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1000);
  return { c, p, errs };
}
const txt = (p, sel) => p.evaluate((s) => document.querySelector(s).textContent.replace(/ /g, ' '), sel);
(async () => {
  const b = await chromium.launch();
  let { c, p, errs } = await abrir(b, 10, 29);
  // Aviso de temporada
  ok(await p.evaluate(() => !document.getElementById('nudge-prima').hidden), 'a final de noviembre, Inicio avisa que se viene la prima');
  await p.evaluate(() => document.getElementById('nudge-prima-si').click()); await esp(400);
  ok(await p.evaluate(() => !document.getElementById('dlg-col').hidden), 'el aviso abre la calculadora');
  // Prima con el mínimo (lleva auxilio de transporte), todo el año trabajado
  await p.fill('#col-sal', '1750905'); await p.dispatchEvent('#col-sal', 'input'); await esp(200);
  let r = await txt(p, '#col-prima-res');
  ok(/Tu prima de diciembre\$ 1\.000\.000/.test(r), 'prima de diciembre con el mínimo y el auxilio: $ 1.000.000');
  ok(/Cesantías de 2026.*\$ 2\.000\.000/.test(r) && /Intereses de cesantías.*\$ 240\.000/.test(r), 'cesantías $ 2.000.000 e intereses $ 240.000');
  ok(/¿Qué hacer con la prima\?/.test(r) && /Aparta para enero/.test(r) && /Disfruta diciembre/.test(r), 'trae una idea para repartirla, con enero');
  // Entró el 1 de octubre: 90 días del semestre
  await p.fill('#col-ing', '2026-10-01'); await p.dispatchEvent('#col-ing', 'change'); await esp(200);
  r = await txt(p, '#col-prima-res');
  ok(/\$ 500\.000.*por 90 días/.test(r), 'si entró el 1 de octubre, la prima es por 90 días: ' + r.slice(0, 90));
  // Salario integral
  await p.fill('#col-sal', '30000000'); await p.dispatchEvent('#col-sal', 'input'); await esp(200);
  ok(/salario integral/.test(await txt(p, '#col-prima-res')), 'con salario integral explica que ya viene incluida');
  // Renta
  await p.click('#col-tabs [data-tab="renta"]'); await esp(200);
  ok(/Para lo que ganaste en 2026 \(se declara en 2027\)/.test(await txt(p, '#col-renta-hint')), 'la renta es la del año gravable 2026');
  for (const id of ['col-r-ing', 'col-r-pat', 'col-r-tc', 'col-r-com', 'col-r-con']) await p.fill('#' + id, '');
  await p.fill('#col-r-ing', '50000000'); await p.dispatchEvent('#col-r-ing', 'input'); await esp(200);
  r = await txt(p, '#col-renta-res');
  ok(/Por ahora no te toca/.test(r) && /Tope: \$ 73\.323\.600/.test(r) && /Faltan \$ 23\.323\.600/.test(r), 'con $ 50.000.000 no le toca y dice cuánto falta');
  await p.fill('#col-r-pat', '240000000'); await p.dispatchEvent('#col-r-pat', 'input'); await esp(200);
  r = await txt(p, '#col-renta-res');
  ok(/Sí te toca declarar/.test(r) && /Tope: \$ 235\.683\.000Pasa el tope/.test(r), 'con más de 4.500 UVT en bienes sí le toca');
  // 4x1000
  await p.click('#col-tabs [data-tab="gmf"]');
  await p.fill('#col-g-mov', '3000000'); await p.dispatchEvent('#col-g-mov', 'input'); await esp(200);
  r = await txt(p, '#col-gmf-res');
  ok(/\$ 12\.000 al mes/.test(r) && /\$ 144\.000 al año/.test(r) && /te ahorrarías \$ 144\.000/i.test(r), '4x1000 de $ 3.000.000: $ 12.000 al mes y cómo ahorrarlo');
  await p.check('#col-g-ex'); await p.dispatchEvent('#col-g-ex', 'change'); await esp(200);
  ok(/\$ 0 al mes/.test(await txt(p, '#col-gmf-res')), 'con cuenta exenta no paga');
  await p.keyboard.press('Escape'); await esp(300);
  // Cerrar el aviso lo esconde en esta temporada
  await p.evaluate(() => document.getElementById('nudge-prima-x').click()); await esp(200);
  await p.reload({ waitUntil: 'networkidle' }); await esp(800);
  ok(await p.evaluate(() => document.getElementById('nudge-prima').hidden), 'si lo cierras, no vuelve en esta temporada');
  // Pregúntale
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await esp(500);
  async function preg(q) { await p.fill('#pr-input', q); await p.press('#pr-input', 'Enter'); await esp(700); return p.evaluate(() => { const m = document.querySelectorAll('#pr-log .pr-msg.app'); return m[m.length - 1].textContent.replace(/ /g, ' '); }); }
  r = await preg('cuanto me dan de prima si gano 2 millones');
  ok(/tu prima de diciembre es de unos \$ 1\.124\.548/.test(r), 'Pregúntale calcula la prima: ' + r.slice(0, 100));
  r = await preg('debo declarar renta?');
  ok(/te toca declarar renta si pasas uno de estos topes/.test(r) && /\$ 73\.323\.600/.test(r), 'Pregúntale explica los topes de la renta');
  r = await preg('cuanto pago de 4x1000');
  ok(/de 4x1000 al mes|\$ 4 por cada \$ 1\.000/.test(r), 'Pregúntale explica el 4x1000: ' + r.slice(0, 80));
  r = await preg('cuanto le debo a mi prima');
  ok(!/tu prima de diciembre/.test(r), '"mi prima" (familiar) no se confunde con la prima de servicios');
  await p.evaluate(() => { const b = [...document.querySelectorAll('#pr-log [data-pr-col]')].pop(); b.click(); }); await esp(400);
  ok(await p.evaluate(() => !document.getElementById('dlg-col').hidden && !document.querySelector('#dlg-col [data-panel="gmf"]').hidden), 'el botón de la respuesta abre la calculadora en su pestaña');
  ok(!errs.length, 'sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await c.close();
  // Fuera de temporada no hay aviso
  ({ c, p, errs } = await abrir(b, 8, 10));
  ok(await p.evaluate(() => document.getElementById('nudge-prima').hidden), 'en septiembre no hay aviso de prima');
  await c.close();
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
