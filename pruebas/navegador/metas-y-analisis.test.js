// Análisis en una sola pantalla con sus páginas (26-dic-2026); Metas en tres pestañas, los campos de una meta detrás de
// "Editar", y Herramientas y Ajustes en listas (24-dic-2026). Las pestañas de Cuentas se prueban en interfaz-corta.test.js.
require('./sin-bienvenida.js'); const { chromium } = require('playwright'); const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8787';
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok' : 'FALLA') + ' - ' + m); if (!c) fallas++; };
const esp = (n) => new Promise((r) => setTimeout(r, n));
const estado = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')));
const ir = async (p, v) => { await p.evaluate((x) => { location.hash = '#' + x; }, v); await esp(500); };
const foto = (p, n) => p.screenshot({ path: path.join(__dirname, 'capturas', n + '.png') });
// La pantalla abierta, la pestaña marcada y las partes a la vista de esa pantalla
const donde = (p) => p.evaluate(() => { const v = document.querySelector('.view:not([hidden])');
  return [v.dataset.view, [...v.querySelectorAll('.cta-tabs [aria-selected="true"]')].map((x) => x.textContent.trim()).join('+'), [...v.querySelectorAll('.cta-parte:not([hidden])')].map((x) => x.id).join('+')].join('/'); });

(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#analisis', { waitUntil: 'networkidle' }); await esp(1000);

  // --- Análisis ---
  ok((await donde(p)) === 'analisis//an-resumen' && !(await p.$('[data-view="analisis"] [role="tab"]')), 'Análisis es una sola pantalla, sin pestañas');
  for (const [h, d] of [['habitos', 'analisis//an-habitos'], ['notas', 'analisis//an-notas'], ['historial', 'analisis//an-historial'], ['asesor', 'analisis//an-asesor'], ['analisis', 'analisis//an-resumen'],
    ['retos', 'metas/Retos/mt-retos'], ['deudas', 'metas/Deudas/mt-deudas'], ['mis-metas', 'metas/Mis metas/mt-metas'], ['por-pagar', 'cuentas/Por pagar/cta-pagar']]) {
    await ir(p, h); const x = await donde(p); ok(x === d, '#' + h + ' lleva a su parte: ' + x);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), h + ' cabe a lo ancho');
  }
  await ir(p, 'constructor'); ok((await donde(p)).startsWith('inicio/'), 'un nombre que no existe lleva a Inicio');
  await ir(p, 'analisis');
  const n = (s) => p.textContent(s).then((x) => +x.replace('−', '-').replace(/[^\d-]/g, ''));
  ok(await n('#an-entra') - await n('#an-gasto') === await n('#an-queda'), 'las tres cifras cuadran: lo que entró menos lo gastado es lo que queda');
  ok(await p.evaluate(() => { const s = document.getElementById('pron-svg'); return Math.abs(s.viewBox.baseVal.width - s.getBoundingClientRect().width) < 2; }), 'la gráfica se dibuja al ancho de la pantalla');
  // Una columna por día: crecen, las que faltan van pálidas, y lo que pasa de lo que entra va en coral, encima de la línea
  const dias = await p.$$eval('#pron-svg .pr-col', (l) => l.map((x) => { const r = x.getBoundingClientRect(); return { d: +x.dataset.d, viene: /pr-viene/.test(x.getAttribute('class')), mal: /mal/.test(x.getAttribute('class')), t: r.top, b: r.bottom, h: r.height, x: r.left }; }));
  const base = dias.filter((x) => !x.mal), hoy = new Date().getDate(), ult = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  if (hoy >= 3) {
    ok(base.length === ult && base.every((x, i) => x.d === i + 1 && x.viene === (x.d > hoy) && (!i || (x.h >= base[i - 1].h - 0.2 && x.x > base[i - 1].x))), 'una columna por día, que solo crece; las que faltan van pálidas');
    const lin = await p.$eval('#pron-svg .pr-ing', (x) => x.getBoundingClientRect().top + x.getBoundingClientRect().height / 2);
    ok(dias.every((x) => x.mal ? x.b <= lin + 1 : x.t >= lin - 1) && (hoy < 4 || dias.some((x) => x.mal) === /^[−-]/.test(await p.textContent('#an-cierre'))), 'lo que pasa de lo que entra va aparte, encima de la línea');
    const c1 = base[base.length - 1]; await p.mouse.move(c1.x + 3, c1.b - 5); await esp(100);
    ok(new RegExp('^Día ' + ult).test(await p.textContent('#pron-tip')) && (await p.$$eval('#pron-svg .ve', (l) => [...new Set(l.map((x) => x.dataset.d))].join())) === String(ult), 'al tocar una columna dice su día y su cifra');
    await p.mouse.move(2, 2); await esp(100); ok(!(await p.isVisible('#pron-tip')) && !(await p.$('#pron-svg .ve')), 'y al salir se apaga');
  } else ok(!(await p.isVisible('#pron')), 'los dos primeros días no hay gráfica');
  // El mapa: cada cuadro mide lo que se lleva, sin montarse ni dejar huecos
  const mapa = await p.$$eval('#mapa .mp', (l) => l.map((x) => { const r = x.getBoundingClientRect(); return { id: x.dataset.id, a: r.width * r.height, w: r.width, h: r.height, l: r.left, t: r.top, v: +x.querySelector('.mp-v').textContent.replace(/\D/g, ''), cl: x.className, al: x.getAttribute('aria-label') }; }));
  const area = await p.$eval('#mapa', (x) => { const r = x.getBoundingClientRect(); return r.width * r.height; }), suma = (k) => mapa.reduce((q, x) => q + x[k], 0);
  ok(Math.abs(suma('a') / area - 1) < 0.01 && mapa.every((x, i) => mapa.every((y, j) => i === j || x.l + x.w <= y.l + 1 || y.l + y.w <= x.l + 1 || x.t + x.h <= y.t + 1 || y.t + y.h <= x.t + 1)), 'los cuadros llenan el mapa y no se montan');
  ok(mapa.every((x) => Math.abs(x.a / suma('a') - x.v / suma('v')) < 0.02), 'el tamaño de cada cuadro es lo que se lleva');
  ok(suma('v') === await n('#mapa-v') && suma('v') === await n('#an-gasto'), 'y entre todos suman lo gastado');
  ok(mapa.every((x) => x.w >= 44 && x.h >= 44 && /del total/.test(x.al)), 'todos se pueden tocar y dicen su cifra y su parte');
  ok(mapa.some((x) => /mal/.test(x.cl)) && mapa.filter((x) => /mal/.test(x.cl)).every((x) => /Te pasaste \$/.test(x.al)), 'pasarse se dice con palabras, no solo con color');
  await foto(p, 'analisis-una-pantalla');
  const total = +(await p.textContent('#an-todas')).replace(/\D/g, '');
  await p.click('#mapa .mp[data-id="__otras"]'); await esp(300);
  ok(await p.isVisible('#an-lista') && (await p.$$('#an-lista .an-fila')).length === total && (await p.getAttribute('#an-todas', 'aria-expanded')) === 'true', '"Otras" abre la lista con las ' + total);
  await p.focus('#an-lista .an-fila'); await p.keyboard.press('Enter'); await esp(400);
  ok(await p.isVisible('#dlg-cat'), 'con el teclado, una categoría abre su detalle');
  await p.click('#dlg-cat [data-close]'); await esp(300);
  await p.click('#an-todas'); await esp(200); ok(!(await p.isVisible('#an-lista')), 'y se puede ocultar');
  await p.click('#mapa-modo [data-dm="semana"]'); await esp(200);
  ok((await p.textContent('#mapa-k')) === 'esta semana' && !(await p.isVisible('#mapa-ley')) && await p.evaluate(() => localStorage.getItem('fintelligente-donut') === 'semana'), 'se puede ver solo la semana, y lo recuerda');
  await p.click('#mapa-modo [data-dm="mes"]'); await esp(200);
  // 50/30/20
  ok((await p.$$('#rule .rep-ley li')).length === 3 && /puntos? de m|Bien/.test(await p.textContent('#rule')) && !(await p.isVisible('#rule-legend')), 'la regla 50/30/20 va en una barra con sus tres partes');
  // Las páginas y "atrás"
  await p.click('.an-mas [data-an-ir="habitos"]'); await esp(500);
  ok((await donde(p)) === 'analisis//an-habitos' && await p.isVisible('.score-card') && await p.evaluate(() => document.activeElement.id === 'an-habitos-tt'), '"Salud y rachas" abre su página y el foco va al título');
  await p.goBack(); await esp(500); ok((await donde(p)) === 'analisis//an-resumen', 'atrás vuelve a Análisis');
  await p.click('.an-mas [data-an-ir="historial"]'); await esp(500); await p.click('#an-historial [data-an-ir]'); await esp(500);
  ok((await donde(p)) === 'analisis//an-resumen' && await p.evaluate(() => document.activeElement.dataset.anIr === 'historial'), 'el botón "Análisis" vuelve, y el foco queda donde estaba');

  // --- Una meta: lo que importa a la vista, los campos en "Editar" ---
  await ir(p, 'mis-metas');
  const m = '#metas-body .goal >> nth=0';
  ok(!(await p.isVisible(m + ' >> .goal-fields')) && (await p.getAttribute(m + ' >> [data-edita]', 'aria-expanded')) === 'false' && await p.isVisible(m + ' >> .goal-note'), 'los campos esperan en "Editar"');
  await foto(p, 'pestanas-metas');
  await p.click(m + ' >> [data-edita]'); await esp(200);
  ok(await p.isVisible(m + ' >> [data-f="ahorrado"]') && (await p.textContent(m + ' >> [data-edita]')) === 'Listo' && await p.evaluate(() => document.activeElement.hasAttribute('data-edita')), '"Editar" los abre y el foco se queda en el botón');
  await p.fill(m + ' >> [data-f="ahorrado"]', '1500000'); await p.keyboard.press('Tab'); await esp(300);
  ok((await estado(p)).metas[0].ahorrado === 1500000 && await p.isVisible(m + ' >> [data-f="ahorrado"]') && /1\.500\.000/.test(await p.textContent(m + ' >> .goal-cifra')), 'cambiar lo ahorrado se ve al instante y los campos siguen abiertos');
  await p.click(m + ' >> [data-edita]'); await esp(200);
  ok(!(await p.isVisible(m + ' >> .goal-fields')), '"Listo" los cierra');
  await p.click(m + ' >> [data-edita]'); await p.click(m + ' >> .goal-borrar'); await esp(200);
  while ((await estado(p)).metas.length) { await p.click(m + ' >> [data-edita]'); await p.click(m + ' >> .goal-borrar'); await esp(200); }
  ok(await p.isVisible('#metas-body .empty'), '"Borrar meta" está dentro de "Editar"');
  await p.click('#add-meta'); await esp(300);
  ok(await p.isVisible(m + ' >> [data-f="objetivo"]') && !(await p.$('#metas-body [data-edita]')) && await p.evaluate(() => document.activeElement.dataset.f === 'nombre'), 'una meta nueva trae los campos abiertos y el foco en el nombre');
  await p.fill(m + ' >> [data-f="objetivo"]', '900000'); await p.keyboard.press('Tab'); await esp(300);
  ok(await p.isVisible(m + ' >> [data-f="fecha"]') && (await p.textContent(m + ' >> [data-edita]')) === 'Listo', 'al ponerle valor siguen abiertos para terminar');

  // Ahorrar de más no es pasarse
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')); s.meses[s.mes].gastos.filter((g) => g.cat === 'ahorro').forEach((g) => { g.real = g.plan * 2; }); localStorage.setItem('presupuesto-web-sin-cuenta', JSON.stringify(s)); });
  await ir(p, 'analisis'); await p.reload({ waitUntil: 'networkidle' }); await esp(900); await p.click('#an-todas'); await esp(200);
  ok(/aho/.test(await p.getAttribute('#mapa [data-id="ahorro"]', 'class')) && /Ya guardaste/.test(await p.textContent('#an-lista [data-cat="ahorro"]')), 'ahorrar más de lo planeado dice "¡Ya guardaste!", no "Te pasaste"');

  // Un mes que ya pasó: cuenta lo que entró de verdad, sin pronóstico ni "Semana"
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')), [y, m] = s.mes.split('-').map(Number), d = new Date(y, m - 2, 1), k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
    s.meses[k] = JSON.parse(JSON.stringify(s.meses[s.mes])); s.mes = k; localStorage.setItem('presupuesto-web-sin-cuenta', JSON.stringify(s)); });
  await p.reload({ waitUntil: 'networkidle' }); await esp(900);
  if (/^Así cerraste /.test(await p.textContent('#an-k'))) ok(await n('#an-cierre') === Math.floor(Math.abs(await n('#an-queda')) / 1000) * 1000 * Math.sign(await n('#an-queda')) && !(await p.isVisible('#mapa-modo')) && !(await p.isVisible('#pron-ysi')), 'un mes que ya pasó dice con cuánto cerró');
  else ok(false, 'el mes pasado debía quedar abierto: ' + await p.textContent('#an-k'));

  // --- Herramientas y Ajustes: listas ---
  await ir(p, 'herramientas');
  ok(await p.evaluate(() => [...document.querySelectorAll('[data-view="herramientas"] .hz-grid')].every((g) => { const l = [...g.querySelectorAll('.hz-t:not([hidden])')].map((x) => x.getBoundingClientRect());
    return l.every((r, i) => r.height >= 44 && Math.round(r.width) >= g.clientWidth - 2 && (!i || r.top >= l[i - 1].bottom - 1)); })), 'cada tema es una lista de filas a todo el ancho');
  ok(!(await p.isVisible('#foot-note')), 'la nota del pie no se repite en cada pantalla');
  await p.click('[data-view="herramientas"] [data-clic="btn-retos-menu"]'); await esp(700);
  ok((await donde(p)) === 'metas/Retos/mt-retos' && await p.isVisible('#ra-nuevo'), 'Retos con amigos abre la pestaña Retos');
  await ir(p, 'ajustes'); ok(await p.isVisible('#foot-note') && await p.isVisible('#foot-legal a'), 'en Ajustes quedan la nota y los enlaces legales');
  await foto(p, 'listas-ajustes');
  await c.close();

  // --- En el computador ---
  const c2 = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const q = await c2.newPage(); q.on('pageerror', (e) => errs.push(e.message));
  await q.goto(BASE + '/#ajustes', { waitUntil: 'networkidle' }); await esp(900);
  ok(await q.evaluate(() => new Set([...document.querySelectorAll('[data-view="ajustes"] .hz-g')].map((x) => Math.round(x.getBoundingClientRect().left))).size === 2), 'en el computador los temas van en dos columnas');
  await ir(q, 'analisis');
  ok(await q.evaluate(() => { const r = (x) => document.querySelector(x).getBoundingClientRect(); return r('.an-mapa').left > r('.an-hero').right && Math.abs(r('.an-mapa').top - r('.an-hero').top) < 4; }), 'en el computador el mapa va al lado de la curva');
  ok(!errs.length, 'sin errores en la página: ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fallas ? 'FALLAS: ' + fallas : 'metas y análisis: todo bien'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
