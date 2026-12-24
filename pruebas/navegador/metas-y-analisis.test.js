// Metas y Análisis en tres pestañas, los campos de una meta detrás de "Editar", y Herramientas y Ajustes en listas
// (24-dic-2026). Las pestañas de Cuentas se prueban en interfaz-corta.test.js.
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
  ok((await donde(p)) === 'analisis/Resumen/an-resumen', 'Análisis abre en Resumen');
  for (const [h, d] of [['graficas', 'analisis/Gráficas/an-graficas'], ['habitos', 'analisis/Hábitos/an-habitos'], ['resumen', 'analisis/Resumen/an-resumen'],
    ['retos', 'metas/Retos/mt-retos'], ['deudas', 'metas/Deudas/mt-deudas'], ['mis-metas', 'metas/Mis metas/mt-metas'], ['por-pagar', 'cuentas/Por pagar/cta-pagar']]) {
    await ir(p, h); const x = await donde(p); ok(x === d, '#' + h + ' lleva a su pestaña: ' + x);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), h + ' cabe a lo ancho');
  }
  await ir(p, 'constructor'); ok((await donde(p)).startsWith('inicio/'), 'un nombre que no existe lleva a Inicio');
  await ir(p, 'resumen');
  ok(!(await p.$('#t-hero')) && !(await p.$('#watch-list')) && !(await p.$('#cat-list')), 'las categorías se muestran una vez por pestaña, sin tarjetas repetidas');
  ok(await p.evaluate(() => { const e = document.getElementById('an-queda'); return !document.getElementById('an-queda-f').hidden && /^-?\$\s[\d.]+$/.test(e.textContent.replace(/\u00a0/g, ' ')); }), 'Resumen dice cuánto te queda de lo que ya entró');
  const filas = () => p.$$eval('#an-lista .an-fila', (l) => l.length);
  const n0 = await filas(), total = +(await p.textContent('#an-todas')).replace(/\D/g, '');
  ok(n0 === 6 && total > 6, 'muestra seis categorías y ofrece ver las ' + total);
  await p.click('#an-todas'); await esp(200);
  ok((await filas()) === total && (await p.textContent('#an-todas')) === 'Ver menos' && (await p.getAttribute('#an-todas', 'aria-expanded')) === 'true', '"Ver las N" las muestra todas');
  await p.click('#an-todas'); await esp(200);
  await p.focus('#an-lista .an-fila'); await p.keyboard.press('Enter'); await esp(400);
  ok(await p.isVisible('#dlg-cat'), 'con el teclado, una categoría abre su detalle');
  await p.click('#dlg-cat [data-close]'); await esp(300);
  await p.focus('#an-tab-resumen'); await p.keyboard.press('ArrowLeft'); await esp(200);
  ok((await donde(p)) === 'analisis/Hábitos/an-habitos' && await p.evaluate(() => document.activeElement.id === 'an-tab-habitos'), 'las flechas cambian de pestaña y dan la vuelta');
  await p.keyboard.press('Home'); await esp(200); ok((await donde(p)).includes('Resumen'), 'Inicio (Home) vuelve a la primera');
  await foto(p, 'pestanas-analisis');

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
  await ir(p, 'resumen'); await p.reload({ waitUntil: 'networkidle' }); await esp(900);
  ok((await p.$$eval('#an-lista [data-cat="ahorro"]', (l) => l.map((x) => x.dataset.est + x.hasAttribute('data-pasada')).join())) === 'listofalse', 'ahorrar más de lo planeado dice "Listo", no "Te pasaste"');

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
  await ir(q, 'graficas');
  ok(await q.evaluate(() => { const r = (s) => document.querySelector(s).closest('.panel').getBoundingClientRect(); const d = r('#h-donut'), g = r('#h-rule'); return d.left > g.right && d.top < g.top; }), 'en Gráficas las barras van al lado de las demás');
  ok(!errs.length, 'sin errores en la página: ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fallas ? 'FALLAS: ' + fallas : 'metas y análisis: todo bien'); process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
