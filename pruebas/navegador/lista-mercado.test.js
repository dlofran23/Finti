// Lista de mercado (29-nov-2026): agregar con cantidades, precio estimado, marcar en el carrito, "Ya compré",
// pasar desde ¿Dónde compro? y Pregúntale.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { const D = Date, f = new D(2026, 10, 29, 10, 0).getTime(); Date = class extends D { constructor(...a) { super(...(a.length ? a : [f])); } static now() { return f; } }; });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1000);
  // Lo que entiende
  const ent = await p.evaluate(() => ['2 kilos de papa', 'una docena de huevos', 'leche', 'media libra de queso', '3 limones', '1,5 kg de tomate', 'lentejas'].map((t) => { const x = __lista.entender(t); return x.n + '|' + x.q + '|' + x.u; }));
  ok(ent.join(' ; ') === 'Papa|2|kg ; Huevos|12|u ; Leche|1| ; Queso|0.5|lb ; Limones|3| ; Tomate|1.5|kg ; Lentejas|1|', 'entiende cantidades y unidades: ' + ent.join(' ; '));
  // Abrir desde el menú
  await p.evaluate(() => document.getElementById('btn-lista-menu').click()); await esp(600);
  ok(await p.evaluate(() => !document.getElementById('dlg-lista').hidden && /Tu lista está vacía/.test(document.getElementById('lm-total').textContent)), 'se abre vacía y explica cómo empezar');
  await p.fill('#lm-nuevo', '2 kilos de papa, leche y pan'); await p.press('#lm-nuevo', 'Enter'); await esp(800);
  ok(await p.evaluate(() => document.querySelectorAll('#lm-lista .lm-item').length === 3), 'agrega tres productos de una frase');
  ok(await p.evaluate(() => document.querySelector('#lm-lista .lm-item small').textContent === '2 kilos'), 'muestra la cantidad');
  await p.fill('#lm-nuevo', 'papa'); await p.press('#lm-nuevo', 'Enter'); await esp(300);
  ok(await p.evaluate(() => document.querySelectorAll('#lm-lista .lm-item').length === 3), 'no repite lo que ya está');
  // Precio: con un precio propio de leche simulado y con el DANE si lo hay
  const est = await p.evaluate(() => { const x = { n: 'Leche', q: 2, u: '' }; return __lista.precio(x, [{ k: __lista.clave('leche'), n: 'leche', veces: 3, ult: { pu: 4500, unidad: '' }, lugares: [{ lugar: 'D1', pu: 4300 }] }], ''); });
  ok(est && est.v === 9000 && est.de === 'tuyo' && est.lugar === 'D1', 'con lo que pagaste: 2 leches a $ 4.500 son $ 9.000');
  const kilo = await p.evaluate(() => __lista.precio({ n: 'Papa', q: 1, u: 'lb' }, [{ k: __lista.clave('papa'), n: 'papa', ult: { pu: 3000, unidad: 'kg' }, lugares: [] }], ''));
  ok(kilo && kilo.v === 1500, 'convierte el kilo a libra');
  const total = await p.evaluate(() => document.querySelector('.lm-v') && document.querySelector('.lm-v').textContent);
  ok(await p.evaluate(() => /\d/.test(document.querySelector('.lm-v').textContent) || /Aún sin precios/.test(document.querySelector('.lm-v').textContent)), 'muestra el total o dice que aún no hay precios: ' + total);
  // Marcar en el carrito
  await p.evaluate(() => { const i = document.querySelector('#lm-lista [data-lm-hecho]'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); }); await esp(300);
  ok(await p.evaluate(() => { const l = document.querySelectorAll('#lm-lista .lm-item'); return l[l.length - 1].classList.contains('hecho') && /En el carrito: 1 de 3/.test(document.getElementById('lm-total').textContent); }), 'lo marcado baja, se tacha y cuenta en el carrito');
  // Se guarda en el teléfono
  await p.reload({ waitUntil: 'networkidle' }); await esp(800);
  await p.evaluate(() => document.getElementById('btn-lista-menu').click()); await esp(500);
  ok(await p.evaluate(() => document.querySelectorAll('#lm-lista .lm-item').length === 3 && document.querySelectorAll('#lm-lista .lm-item.hecho').length === 1), 'la lista sigue ahí al volver');
  // Quitar lo comprado
  await p.click('#lm-limpiar'); await esp(300);
  ok(await p.evaluate(() => document.querySelectorAll('#lm-lista .lm-item').length === 2), 'quita lo comprado');
  // Ya compré
  await p.click('#lm-compre'); await esp(800);
  ok(await p.evaluate(() => !document.getElementById('dlg-add').hidden && /mercado/.test(document.getElementById('add-texto').value)), '"Ya compré" abre el registro con el mercado');
  await p.keyboard.press('Escape'); await esp(400);
  // Desde ¿Dónde compro?
  await p.evaluate(() => document.getElementById('btn-donde-menu').click()); await esp(600);
  await p.fill('#dc-lista', 'arroz, cebolla'); await p.click('#dc-a-lista'); await esp(600);
  ok(await p.evaluate(() => !document.getElementById('dlg-lista').hidden && document.querySelectorAll('#lm-lista .lm-item').length === 4), '¿Dónde compro? pasa los productos a la lista');
  await p.keyboard.press('Escape'); await esp(400);
  // Pregúntale
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await esp(500);
  async function preg(q) { await p.fill('#pr-input', q); await p.press('#pr-input', 'Enter'); await esp(700); return p.evaluate(() => { const m = document.querySelectorAll('#pr-log .pr-msg.app'); return m[m.length - 1].textContent.replace(/ /g, ' '); }); }
  let r = await preg('agrega aguacate y 2 libras de carne a la lista');
  ok(/agregué 2 productos/.test(r), 'Pregúntale agrega a la lista: ' + r.slice(0, 80));
  r = await preg('que hay en mi lista?');
  ok(/tienes 6 productos/.test(r) && /aguacate/.test(r), 'Pregúntale dice qué hay en la lista: ' + r.slice(0, 100));
  ok(!errs.length, 'sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
