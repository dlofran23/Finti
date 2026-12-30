// Pregúntale, más pulido (21 de diciembre de 2026): En la pantalla de verdad, lo nuevo se ve como debe. Una pregunta con
// un monto no abre Cuéntame un gasto, "Perdí el trabajo" se entiende aunque Finti esté en la charla de entrada, los
// consejos van de a uno con "Otro consejo" y el aviso de los números del ejemplo sale una sola vez.
// Las respuestas mismas las mide el sexto examen (preguntale-frases-examen6.js).
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };

(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await c.clock.setFixedTime(new Date('2026-12-13T10:00:00'));
  const p = await c.newPage(); p.on('pageerror', (e) => { if (!/gis is not defined/.test(e.message)) errs.push(e.message); });
  await p.goto(process.env.BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
  // Con los números del ejemplo, para ver su aviso
  await p.evaluate(() => { const f = document.getElementById('f-letra'); f.checked = true; f.dispatchEvent(new Event('change')); f.checked = false; f.dispatchEvent(new Event('change')); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const K = Object.keys(localStorage).find((k) => /sin-cuenta$/.test(k)); if (!K) return; const S = JSON.parse(localStorage.getItem(K)); S.ejemplo = true; localStorage.setItem(K, JSON.stringify(S)); localStorage.setItem(K + '-t', String(Date.now() + 60000)); });
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  const ultimo = () => p.evaluate(() => { const m = [...document.querySelectorAll('#pr-log .pr-msg.app')].pop().cloneNode(true); m.querySelectorAll('details').forEach((d) => d.remove()); return m.textContent.replace(/\s+/g, ' '); });
  const opciones = () => p.$$eval('#pr-chips .pr-chip', (l) => l.map((x) => x.textContent));
  const escribir = async (t) => { await p.fill('#pr-input', t); await p.press('#pr-input', 'Enter'); await p.waitForTimeout(400); return ultimo(); };
  const avisos = () => p.$$eval('#pr-log .pr-nota', (l) => l.filter((x) => /números del ejemplo/.test(x.textContent)).length);

  // La app abre con los números del ejemplo y Pregúntale empieza con la charla
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await p.waitForTimeout(400);
  ok(/¿Cómo sientes la plata este mes\?/.test(await ultimo()), 'abre con la charla de entrada');
  const antes = await avisos(), ejemplo = await p.evaluate(() => /números del ejemplo/.test(document.getElementById('pr-log').textContent));

  // 1. Lo que se escribe en la charla también cuenta si es otra cosa
  let t = await escribir('perdí el trabajo');
  ok(/Lo siento mucho/.test(t) && /cesantías/.test(t) && /caja de compensación/.test(t), 'entiende "perdí el trabajo" en medio de la charla: ' + t.slice(0, 90));

  // 2. Una pregunta con un monto no abre Cuéntame un gasto
  t = await escribir('debo 2 palos en la tarjeta, qué hago');
  await p.waitForTimeout(1200);
  ok(/Debes \$ 2\.000\.000 en la tarjeta/.test(t), 'responde la deuda con su monto: ' + t.slice(0, 80));
  ok(!(await p.evaluate(() => { const d = document.getElementById('ch-log'); const dl = d && d.closest('dialog'); return !!(dl && dl.open); })), 'no abre Cuéntame un gasto');

  // 3. Un consejo a la vez
  t = await escribir('dame un tip');
  let op = await opciones();
  ok(op.includes('Otro consejo'), 'ofrece "Otro consejo": ' + op.join(' | '));
  ok((t.match(/pidió más de lo planeado/g) || []).length <= 1, 'muestra un solo consejo');
  await p.locator('#pr-chips .pr-chip', { hasText: 'Otro consejo' }).first().click(); await p.waitForTimeout(400);
  const t2 = await ultimo();
  ok(t2 !== t && /\$/.test(t2), 'el botón trae el siguiente consejo: ' + t2.slice(0, 80));

  // 4. El aviso de los números del ejemplo, una sola vez en la conversación
  await escribir('¿Cómo cierro el mes?'); await escribir('¿Tengo fondo de emergencia?');
  ok(ejemplo !== undefined && (await avisos()) === 1, 'el aviso del ejemplo sale una vez y no se repite (' + antes + ' al entrar, ' + (await avisos()) + ' al final)');

  // 5. Olvídalo deja la conversación limpia
  t = await escribir('olvídalo');
  ok(/lo dejamos ahí/.test(t), 'olvídalo: ' + t);

  // 6. Tercera ronda: El resumen del año abre "Tu año contado" y crear una meta trae la guía paso a paso
  t = await escribir('cómo me fue en 2026');
  ok(/Así va tu 2026/.test(t), 'resume el año: ' + t.slice(0, 80));
  await p.locator('#pr-log [data-p3-historia]').last().click(); await p.waitForTimeout(600);
  ok(await p.evaluate(() => !document.getElementById('dlg-historia').hidden), 'el botón abre Tu año contado');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.evaluate(() => { const d = document.getElementById('dlg-historia'); if (!d.hidden) { const c = d.querySelector('[data-cerrar], .hi-cerrar, #hi-cerrar'); if (c) c.click(); } });
  await p.waitForTimeout(400);
  t = await escribir('crea una meta para un viaje de 3 millones');
  op = await opciones();
  ok(/\$ 250\.000 al mes/.test(t) && op.includes('Ver la guía paso a paso'), 'crear una meta: El plan y la guía (' + op.join(' | ') + ')');

  ok(!errs.length, 'sin errores de página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  if (fallas) { console.log(fallas + ' fallas'); process.exit(1); }
})();
