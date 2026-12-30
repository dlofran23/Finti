// Salario mínimo por año (30 de diciembre de 2026): SMMLV_TABLA trae el de 2026 y el de 2027, y la app usa el del año en
// curso. Así el de 2027 se puede publicar en diciembre sin que cambie nada hasta el 1 de enero.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const minimo = async (fecha, q) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.clock.setFixedTime(new Date(fecha));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(process.env.BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
    const t = await p.evaluate((q) => window.FinPreguntas.responder(q || '¿Qué es el salario mínimo?').html.replace(/<[^>]+>/g, ' '), q);
    await c.close(); return t;
  };
  let t = await minimo('2026-12-30T10:00:00');
  ok(/Para 2026 es de \$\s1\.750\.905/.test(t) && /\$\s249\.095/.test(t), 'el 30 de diciembre sigue el de 2026: ' + t.slice(0, 140));
  t = await minimo('2026-12-30T10:00:00', '¿de cuánto es el salario mínimo 2027?');
  ok(/Para 2027 el salario mínimo es de\s+\$\s1\.927\.746/.test(t) && /Rige desde el 1 de enero de 2027/.test(t), 'en diciembre ya puede decir el de 2027 si se lo preguntan: ' + t.slice(0, 140));
  t = await minimo('2027-01-01T08:00:00');
  ok(/Para 2027 es de \$\s1\.927\.746/.test(t) && /\$\s294\.254/.test(t), 'el 1 de enero cambia solo al de 2027: ' + t.slice(0, 140));
  // El anuncio en Inicio: Del 1 al 31 de enero, y se cierra con la ×
  const aviso = async (fecha, cerrar) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.clock.setFixedTime(new Date(fecha));
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(process.env.BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
    const leer = () => p.evaluate(() => { const el = document.getElementById('nudge-minimo'); return el.hidden ? '' : el.textContent.replace(/\s+/g, ' '); });
    let t = await leer(), luego = null;
    if (cerrar && t) { await p.evaluate(() => document.getElementById('nudge-minimo-x').click()); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(900); luego = await leer(); }
    await c.close(); return { t, luego };
  };
  let a = await aviso('2026-12-30T10:00:00');
  ok(a.t === '', 'el 30 de diciembre no hay anuncio');
  a = await aviso('2027-01-01T00:30:00', true);
  ok(/Nuevo salario mínimo 2027: \$\s1\.927\.746/.test(a.t) && /Sube 10,1 %/.test(a.t) && /\$\s294\.254: \$\s2\.222\.000 en total/.test(a.t), 'el 1 de enero sale el anuncio: ' + a.t.slice(0, 160));
  ok(a.luego === '', 'cerrado con la ×, no vuelve');
  a = await aviso('2027-02-01T10:00:00');
  ok(a.t === '', 'en febrero ya no sale');
  ok(!errs.length, 'sin errores de página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  if (fallas) { console.log(fallas + ' fallas'); process.exit(1); }
})();
