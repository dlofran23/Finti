// Pregúntale propone y tú decides (30 de diciembre de 2026): Pregúntale arma el cambio y nada cambia hasta que la persona
// toca "Sí, hazlo" o escribe "sí". Después se puede deshacer. Cambia el plan de una categoría, crea una meta, agrega una
// cuenta a Por pagar y le suma a una meta. Con "No, déjalo así" no cambia nada.
require('./sin-bienvenida.js');
const path = require('path');
const { chromium } = require('playwright');
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const estado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')));
const planDe = (s, cat) => s.meses[s.mes].gastos.filter((g) => g.cat === cat).reduce((a, g) => a + g.plan, 0);

(async () => {
  // Licencia de prueba firmada con la clave del servidor de pruebas (no es la de producción): Con Premium hay metas sin tope
  const P = await import(path.join(__dirname, '../../netlify/lib/pagos.mjs'));
  const lic = { ref: 'PRE-PRUEBASHAZLO', token: P.tokenLicencia('PRE-PRUEBASHAZLO', 's3cr3t') };
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await c.clock.setFixedTime(new Date('2026-12-13T10:00:00'));
  await c.addInitScript((l) => { try { localStorage.setItem('presupuesto-licencia', JSON.stringify(l)); localStorage.setItem('presupuesto-licencia-revisada', String(Date.now())); } catch (e) {} }, lic);
  const p = await c.newPage(); p.on('pageerror', (e) => { if (!/gis is not defined/.test(e.message)) errs.push(e.message); });
  await p.goto(process.env.BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await p.waitForTimeout(400);
  const ultimo = () => p.evaluate(() => [...document.querySelectorAll('#pr-log .pr-msg.app')].pop().textContent.replace(/\s+/g, ' '));
  const escribir = async (t) => { await p.fill('#pr-input', t); await p.press('#pr-input', 'Enter'); await p.waitForTimeout(400); return ultimo(); };
  const tocar = async (sel) => { await p.locator('#pr-log ' + sel).last().click(); await p.waitForTimeout(400); return ultimo(); };
  const botones = () => p.$$eval('#pr-log .pr-hazlo button', (l) => l.map((x) => x.textContent));

  // 1. El plan de una categoría: Propone, y solo cambia con "Sí, hazlo"
  // El ejemplo: Alimentación $ 650.000 y Transporte $ 180.000 de plan (los datos se guardan desde el primer cambio)
  const comida = 650000, transp = 180000; let s;
  let t = await escribir('sube el plan de comida a 700 mil');
  ok(/¿Paso alimentación de \$ 650\.000 a \$ 700\.000 en diciembre\?/.test(t), 'propone el cambio del plan: ' + t.slice(0, 90));
  ok((await botones()).join('|') === 'Sí, hazlo|No, déjalo así', 'con los botones "Sí, hazlo" y "No, déjalo así"');
  ok(!(await estado(p)) || planDe(await estado(p), 'alimentacion') === comida, 'todavía no cambia nada');
  t = await tocar('[data-hazlo]');
  ok(/Listo: Alimentación queda con \$ 700\.000 en diciembre/.test(t), 'con "Sí, hazlo" lo cambia: ' + t.slice(0, 80));
  ok(planDe(await estado(p), 'alimentacion') === 700000, 'el plan quedó guardado en $ 700.000');
  ok(!(await p.$('#pr-log [data-hazlo]')), 'los botones de la propuesta se van');
  t = await tocar('[data-hazlo-deshacer]');
  ok(/lo dejé como estaba/.test(t) && planDe(await estado(p), 'alimentacion') === comida, 'Deshacer vuelve al plan de antes');

  // 2. "No, déjalo así" y escribir "no" no cambian nada; "súbele a transporte" sin monto pregunta cuánto
  t = await escribir('bájale 50 mil a transporte');
  t = await tocar('[data-hazlo-no]');
  ok(/no cambio nada/.test(t) && planDe(await estado(p), 'transporte') === transp, '"No, déjalo así" no cambia nada');
  t = await escribir('súbele a transporte');
  ok(/¿Cuánto le subo\?/.test(t), 'sin monto, pregunta cuánto: ' + t.slice(0, 80));
  t = await escribir('20 mil');
  ok(/a \$ 200\.000/.test(t), 'con el monto, propone: ' + t.slice(0, 80));
  t = await escribir('sí, hazlo');
  ok(/Listo: Transporte queda con \$ 200\.000/.test(t) && planDe(await estado(p), 'transporte') === 200000, 'escribir "sí, hazlo" también lo hace');
  t = await escribir('deshazlo');
  ok(/lo dejé como estaba/.test(t) && planDe(await estado(p), 'transporte') === transp, 'escribir "deshazlo" lo deshace');

  // 3. Una meta nueva
  const metas = (await estado(p)).metas.length;
  t = await escribir('crea una meta para un viaje de 3 millones');
  ok(/\$ 250\.000 al mes/.test(t) && /¿Creo la meta Viaje de \$ 3\.000\.000/.test(t), 'propone la meta: ' + t.slice(-80));
  t = await tocar('[data-hazlo]');
  s = await estado(p);
  ok(/Creé la meta Viaje/.test(t) && s.metas.length === metas + 1 && s.metas.some((g) => g.nombre === 'Viaje' && g.objetivo === 3000000), 'crea la meta');

  // 4. Sumarle a una meta
  const viaje = s.metas.find((g) => g.nombre === 'Viaje');
  t = await escribir('abona 100 mil a la meta del viaje');
  ok(/¿Le sumo \$ 100\.000 a Viaje\?/.test(t), 'propone el abono a la meta que nombras: ' + t.slice(0, 80));
  await tocar('[data-hazlo]');
  ok((await estado(p)).metas.find((g) => g.id === viaje.id).ahorrado === 100000, 'le suma a la meta');

  // 5. Una cuenta nueva en Por pagar, y una que ya existe
  t = await escribir('recuérdame pagar el gimnasio de 90 mil el 10 de cada mes');
  ok(/¿Agrego Gimnasio a Por pagar: \$ 90\.000 el 10 de cada mes\?/.test(t), 'propone la cuenta por pagar: ' + t.slice(0, 80));
  t = await escribir('dale');
  ok(/Gimnasio quedó en Por pagar/.test(t) && (await estado(p)).porPagar.some((x) => x.nombre === 'Gimnasio' && x.monto === 90000 && x.dia === 10), 'la agrega a Por pagar');
  t = await escribir('recuérdame pagar el arriendo de 1.200.000 el 5 de cada mes');
  ok(/Ya tienes Arriendo en Por pagar: \$ 1\.100\.000/.test(t) && /¿Lo cambio a \$ 1\.200\.000\?/.test(t), 'si ya existe, propone cambiarle el valor: ' + t.slice(0, 90));
  t = await escribir('mejor no');
  ok(/no cambio nada/.test(t) && (await estado(p)).porPagar.find((x) => x.nombre === 'Arriendo').monto === 1100000, '"mejor no" lo deja igual');

  // 6. Un "sí" sin nada pendiente sigue siendo una respuesta normal, no un cambio
  const datos = (x) => JSON.stringify([x.meses, x.metas, x.porPagar]), antes = datos(await estado(p));
  await escribir('sí');
  ok(datos(await estado(p)) === antes, 'un "sí" suelto no cambia nada');

  await p.screenshot({ path: path.join(__dirname, 'capturas', 'preguntale-hazlo.png') });
  ok(!errs.length, 'sin errores de página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  if (fallas) { console.log(fallas + ' fallas'); process.exit(1); }
})();
