// Pregúntale responde lo que preguntas (10 de diciembre de 2026): ¿y si…?, comparar dos categorías, plazos de deudas,
// diferir a cuotas, qué es…, invertir, colchón, resumen, por qué, qué subió, lo que queda después de pagar algo, en qué
// gasté y promedios por mes. Y el cierre del mes es el mismo en "¿cómo voy?", "¿cómo cierro el mes?" y Análisis.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const cifra = (s) => { const m = /\$\s?([\d.]+)/.exec(s || ''); return m ? +m[1].replace(/\./g, '') : NaN; };

(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await c.clock.setFixedTime(new Date('2026-12-10T12:00:00'));
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(process.env.BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
  // Un guardado deja los datos de ejemplo como propios; se suma noviembre y movimientos de domicilios y de ayer
  await p.evaluate(() => { const f = document.getElementById('f-letra'); f.checked = true; f.dispatchEvent(new Event('change')); f.checked = false; f.dispatchEvent(new Event('change')); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const K = Object.keys(localStorage).find((k) => /sin-cuenta$/.test(k)), S = JSON.parse(localStorage.getItem(K));
    const k = Object.keys(S.meses).sort().pop(), nov = JSON.parse(JSON.stringify(S.meses[k]));
    nov.gastos.forEach((g) => { g.real = g.plan; if (g.cat === 'ocio') g.real = Math.round(g.plan * 0.6); if (g.cat === 'transporte') g.real = Math.round(g.plan * 0.8); });
    nov.ingresos.forEach((x) => { x.real = x.plan; });
    S.meses['2026-11'] = nov;
    const mov = (id, f, m, c, cat) => S.movs.push({ id, f, h: 20, t: 'g', cat, c, m, com: '' });
    mov('r1', '2026-10-20', 38000, 'Rappi hamburguesa', 'ocio'); mov('r2', '2026-11-05', 42000, 'Rappi pizza', 'ocio');
    mov('r3', '2026-11-22', 35000, 'Domicilio pollo', 'ocio'); mov('r4', '2026-12-04', 45000, 'Rappi sushi', 'ocio');
    mov('a1', '2026-12-09', 18500, 'Almuerzo corrientazo', 'alimentacion'); mov('a2', '2026-12-09', 6400, 'Bus al trabajo', 'transporte');
    localStorage.setItem(K, JSON.stringify(S)); localStorage.setItem(K + '-t', String(Date.now() + 60000));
  });
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await p.waitForTimeout(300);
  const preg = async (q) => {
    await p.fill('#pr-input', q); await p.press('#pr-input', 'Enter'); await p.waitForTimeout(120);
    return p.evaluate(() => { const m = [...document.querySelectorAll('#pr-log .pr-msg.app')].pop().cloneNode(true); m.querySelectorAll('details').forEach((d) => d.remove()); return m.textContent.replace(/\s+/g, ' '); });
  };
  const intent = (q) => p.evaluate((q) => window.FinPreguntas.entender(q).intent, q);

  // 0. Pregúntale es una pantalla debajo de Análisis. Abre preguntando (charla corta: 77-el-asesor-empieza-preguntando.js)
  // y el panorama completo sigue a un toque: Lo pendiente, las cifras del mes, cómo vas, un consejo y "¿En qué te puedo ayudar hoy?"
  ok(await p.isVisible('#vista-preguntale') && await p.evaluate(() => document.body.dataset.vista === 'preguntale' && !document.querySelector('.dlg-backdrop:not([hidden])')), 'Pregúntale abre como pantalla, no como ventana');
  const ini = await p.evaluate(() => { const m = document.querySelector('#pr-log .pr-charla-ini'); return m ? { t: m.textContent.replace(/\s+/g, ' '), datos: m.querySelectorAll('.pr-dato').length } : null; });
  ok(ini && /^ ?Buenas tardes\. /.test(ini.t) && /\?/.test(ini.t) && ini.datos === 0, 'saluda según la hora y empieza con una pregunta, sin informe: ' + (ini && ini.t.slice(0, 90)));
  ok((await p.$$('#pr-chips.respuestas .pr-chip')).length >= 2 && (await p.$$eval('#pr-chips .pr-chip', (l) => l.map((x) => x.textContent))).some((x) => /Ver todo mi mes|Todavía no/.test(x)), 'con respuestas para tocar');
  if (await p.locator('#pr-chips .pr-chip', { hasText: 'Todavía no' }).count()) { await p.locator('#pr-chips .pr-chip', { hasText: 'Todavía no' }).click(); await p.waitForTimeout(700); }
  await p.locator('#pr-chips .pr-chip', { hasText: 'Ver todo mi mes' }).click(); await p.waitForTimeout(700);
  const pano = await p.evaluate(() => { const m = [...document.querySelectorAll('#pr-log .pr-msg.app')].pop(); return m ? { t: m.textContent.replace(/\s+/g, ' '), datos: m.querySelectorAll('.pr-dato').length } : null; });
  ok(pano && /^ ?Así va tu plata este mes: Salud financiera de \d+ de 100/.test(pano.t), '"Ver todo mi mes" dice cómo va, sin volver a saludar: ' + (pano && pano.t.slice(0, 90)));
  ok(pano && pano.datos === 4 && /Entró/.test(pano.t) && /Cierre estimado/.test(pano.t) && /Ahorro/.test(pano.t), 'muestra las cifras del mes en cuatro datos');
  ok(pano && /Lo pendiente/.test(pano.t) && /(Va bien|Ojo con esto)/.test(pano.t) && /Mi consejo:/.test(pano.t), 'dice lo pendiente, cómo vas y un consejo');
  ok(pano && /¿En qué te puedo ayudar hoy\?$/.test(pano.t.trim()), 'termina preguntando en qué te ayuda');
  ok((await p.$$('#pr-chips .pr-chip')).length >= 3, 'con sugerencias según tus números');
  let r0 = await preg('explícame'); ok(/Te explico cómo llegué/.test(r0) && /Salud financiera: Hasta 35 puntos/.test(r0), 'el panorama se puede explicar: ' + r0.slice(0, 60));

  // 1. ¿Y si…? con lo que encuentra en los movimientos, y el seguimiento
  let r = await preg('¿Cuánto me ahorro si dejo de pedir domicilios?');
  const dom = cifra(/te quedan (\$\s[\d.]+) al mes/.exec(r) && /te quedan (\$\s[\d.]+) al mes/.exec(r)[1]);
  ok(/^ ?Si dejas de gastar en domicilios, te quedan \$\s[\d.]+ al mes/.test(r) && dom > 60000 && dom < 120000, '¿y si dejo los domicilios?: usa los Rappi y domicilios anotados (' + dom + ')');
  ok(/sales de ellas \d+ mes(es)? antes/.test(r), 'dice qué logras con eso (salir antes de las deudas)');
  r = await preg('¿Y si fuera la mitad?');
  const mitad = cifra(/te quedan (\$\s[\d.]+)/.exec(r) && /te quedan (\$\s[\d.]+)/.exec(r)[1]);
  ok(Math.abs(mitad - dom / 2) <= 1000, 'el seguimiento "¿y si fuera la mitad?" calcula la mitad (' + mitad + ')');
  r = await preg('si dejo de comprar cigarrillos cuánto ahorro');
  ok(/¿Cuánto gastas en eso al mes, más o menos\?/.test(r), 'sin datos de eso, pregunta cuánto gasta');
  r = await preg('$ 80.000');
  ok(/te quedan \$\s80\.000 al mes/.test(r) && /\$\s960\.000 en un año/.test(r), 'con el monto que le dicen, hace la cuenta');
  r = await preg('¿Qué pasa si recorto el mercado un 10 %?');
  ok(/Si recortas mercado un 10\s%/.test(r), 'un recorte en porcentaje de una categoría');

  // 2. Comparar dos categorías
  r = await preg('compara comida y transporte');
  ok(/Alimentación/.test(r) && /Transporte/.test(r) && /El mes pasado/.test(r) && !/Ojo/.test(r), 'compara dos categorías, con el mes pasado');

  // 3. Deudas: plazo, abonos, diferir
  r = await preg('¿En cuánto tiempo pago todas mis deudas?');
  ok(/sales de todas tus deudas en \d+ meses/.test(r) && /intereses/.test(r), 'el plazo para salir de deudas');
  r = await preg('¿Y si abono $ 200.000 al mes?');
  ok(/Abonando \$\s200\.000 más cada mes/.test(r) && /meses antes/.test(r) && /Te ahorras unos \$/.test(r), 'el efecto de abonar cada mes');
  r = await preg('si abono un millón a la tarjeta');
  ok(/una vez a Tarjeta de crédito/.test(r), 'un abono único a una deuda nombrada');
  r = await preg('¿me conviene diferir a 12 cuotas una compra de 1 millón?');
  ok(/A una cuota no pagas intereses/.test(r) && /12 cuotas: \$\s[\d.]+ al mes; pagas \$\s[\d.]+ de intereses/.test(r), 'diferir a cuotas: cuánto cuesta cada plazo');

  // 4. ¿Qué es…?
  r = await preg('¿Qué es un CDT?'); ok(/plazo fijo/.test(r) && /Fogafín/.test(r), 'qué es un CDT');
  r = await preg('cual es la regla 50 30 20'); ok(/50\s% para lo necesario/.test(r) && /Este mes vas así/.test(r), 'la regla 50/30/20 con sus números');
  r = await preg('que es la tasa de usura'); ok(/Superintendencia Financiera/.test(r), 'la tasa de usura');
  r = await preg('prima'); ok(/tu prima de diciembre/.test(r), '"prima" sola va al cálculo de la prima');
  ok(await intent('que es la prima') === 'glosario' && await intent('cuanto invierto en el carro') !== 'invertir', 'qué es la prima explica; cuánto invierto en el carro no es invertir');

  // 5. Invertir y colchón
  r = await preg('¿Debería invertir?'); ok(/Primero, la deuda cara/.test(r) && /Superintendencia Financiera/.test(r), 'invertir: primero la deuda cara, con cuidado de estafas');
  r = await preg('¿Tengo fondo de emergencia?'); ok(/colchón para imprevistos cubre de 3 a 6 meses/.test(r), 'el colchón para imprevistos con sus números');

  // 6. Resumen, por qué, qué subió
  r = await preg('Resúmeme el mes'); ok(/en pocas palabras/.test(r) && /Entró:/.test(r) && /Gastaste:/.test(r), 'el resumen del mes');
  r = await preg('¿Por qué gasté tanto este mes?'); ok(/explica tus gastos/.test(r) && /(se pasó|subió)/.test(r), 'por qué gasté tanto: lo que se pasó o subió');
  r = await preg('¿Qué categoría subió más?'); ok(/Frente a noviembre/.test(r) && /subió \$/.test(r), 'qué subió frente al mes pasado');

  // 7. Después de pagar, proyección, en qué gasté, promedio por mes
  r = await preg('¿Cuánto me queda después de pagar el arriendo?'); ok(/(ya está pagado|te quedarían)/.test(r), 'lo que queda después de pagar el arriendo');
  r = await preg('¿En qué gasté ayer?'); ok(/Ayer gastaste \$\s24\.900/.test(r) && /corrientazo/.test(r), 'en qué gasté ayer, con la lista');
  r = await preg('¿Cuánto gasto en promedio en mercado cada mes?'); ok(/al mes<?\/?b?>? ?en alimentación|al mes en alimentación/.test(r), 'el promedio por mes de una categoría');
  r = await preg('¿Cuánto gasto al día?'); ok(/En promedio gastas \$\s[\d.]+ al día en mercado/.test(r) && /Contando el arriendo/.test(r), 'el promedio diario separa el día a día de los pagos fijos');

  // 9. Sigue la conversación (12-dic-2026): "los compré" después de "¿me alcanza?" anota la compra
  const cerrarCharla = async () => { await p.keyboard.press('Escape'); await p.waitForTimeout(250); };
  await preg('¿Me alcanza para algo de $ 200.000?');
  r = await preg('LOS COMPRE'); await p.waitForTimeout(300);
  ok(/Lo anoto: gasté 200\.000/.test(r) && await p.isVisible('#dlg-charla'), '"los compré" anota la compra de $ 200.000 en Cuéntame un gasto: ' + r.slice(0, 70));
  await cerrarCharla(); ok(await p.isVisible('#vista-preguntale'), 'al cerrar Cuéntame, sigues en Pregúntale');
  await preg('¿Me alcanza para unos tenis de $ 400.000?');
  r = await preg('mejor no los compro'); ok(/Bien pensado/.test(r), '"mejor no los compro" lo toma bien: ' + r.slice(0, 50));
  r = await preg('gasté 20 mil en almuerzo'); await p.waitForTimeout(300);
  ok(/Lo anoto: gasté 20 mil en almuerzo/.test(r) && await p.isVisible('#dlg-charla'), 'contarle un gasto lo anota');
  await cerrarCharla();
  await preg('¿Qué tengo que pagar?');
  r = await preg('ya lo pagué'); ok(/(¿Cuál pagaste\?|Te abro)/.test(r), '"ya lo pagué" pregunta cuál o abre el pago: ' + r.slice(0, 50));
  if (await p.isVisible('#dlg-pagar')) await cerrarCharla();
  await preg('¿Cómo cierro el mes?');
  r = await preg('explícame'); ok(/Te explico cómo llegué/.test(r), '"explícame" explica el cálculo anterior');

  // 8. Un solo cierre: "¿cómo voy?", "¿cómo cierro el mes?" y Análisis dicen la misma cifra
  const voy = cifra(await preg('¿Cómo voy?')), cierro = cifra(await preg('¿Cómo cierro el mes?'));
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.evaluate(() => document.querySelector('#tabs [data-tab="analisis"]').click()); await p.waitForTimeout(300);
  const an = cifra(await p.textContent('#an-cierre'));
  ok(voy > 0 && voy === cierro && cierro === an, 'el cierre es el mismo en ¿cómo voy?, ¿cómo cierro el mes? y Análisis (' + [voy, cierro, an].join(', ') + ')');

  // 10. De madrugada saluda distinto y va al grano
  await c.clock.setFixedTime(new Date('2026-12-11T02:30:00'));
  await p.evaluate(() => document.querySelector('#tabs [data-tab="preguntale"]').click()); await p.waitForTimeout(400);
  await p.click('#pr-limpiar'); await p.waitForTimeout(300);
  ok(/^ ?Buena madrugada\./.test(await p.textContent('#pr-log .pr-charla-ini')), 'de madrugada: "Buena madrugada"');
  await p.evaluate(() => document.querySelector('#tabs [data-tab="analisis"]').click()); await p.waitForTimeout(300);
  ok(!(await p.isVisible('#vista-preguntale')), 'al ir a Análisis, Pregúntale se va');

  ok(errs.length === 0, 'sin errores: ' + errs.join(' | '));
  await b.close(); process.exit(fallas ? 1 : 0);
})();
