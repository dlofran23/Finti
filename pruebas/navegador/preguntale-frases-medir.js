// Corre la batería de preguntale-frases.js en la app y dice cuántas respuestas son correctas, por grupo.
// Uso: BASE=http://localhost:PUERTO node pruebas/navegador/preguntale-frases-medir.js [--nuevas|--examen|--examen2|--examen3|--examen4|--examen5|--examen6|--examen7|--examen8] [--detalle] [--todo]
const { chromium } = require('playwright');
const { casos } = require('./preguntale-frases.js');
const { casosNuevos } = require('./preguntale-frases-nuevas.js');
const { casosExamen } = require('./preguntale-frases-examen.js');
const { casosExamen2 } = require('./preguntale-frases-examen2.js');
const { casosExamen3 } = require('./preguntale-frases-examen3.js');
const { casosExamen4 } = require('./preguntale-frases-examen4.js');
const { casosExamen5 } = require('./preguntale-frases-examen5.js');
const { casosExamen6 } = require('./preguntale-frases-examen6.js');
const { casosExamen7 } = require('./preguntale-frases-examen7.js');
const { casosExamen8 } = require('./preguntale-frases-examen8.js');

async function medir(base, propia) {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await c.clock.setFixedTime(new Date('2026-12-13T10:00:00'));
  await c.addInitScript(() => { try { localStorage.setItem('fintelligente-bienvenida', '1'); localStorage.setItem('fintelligente-historia', 'vista'); sessionStorage.setItem('fintelligente-sin-cuenta', '1'); } catch (e) {} });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(base, { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
  // Los datos de ejemplo quedan como propios, con una cuenta por pagar vencida (Internet, el 5 de cada mes)
  await p.evaluate(() => { const f = document.getElementById('f-letra'); f.checked = true; f.dispatchEvent(new Event('change')); f.checked = false; f.dispatchEvent(new Event('change')); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const K = Object.keys(localStorage).find((k) => /sin-cuenta$/.test(k)), S = JSON.parse(localStorage.getItem(K));
    S.ejemplo = false;
    S.porPagar = (S.porPagar || []).filter((x) => !/internet/i.test(x.nombre));
    S.porPagar.push({ id: 'internet-prueba', nombre: 'Internet', monto: 95000, f: 'mensual', dia: 5, cat: 'servicios', aviso: 2, creado: '2026-10-01', pagos: { '2026-11': '2026-11-05' } });
    // Noviembre: Una copia de diciembre, para "¿y el mes pasado?"; y unos domicilios de Rappi este mes
    if (S.meses && S.meses['2026-12'] && !S.meses['2026-11']) S.meses['2026-11'] = JSON.parse(JSON.stringify(S.meses['2026-12']));
    S.movs = (S.movs || []).concat([
      { id: 'rappi-1', t: 'g', f: '2026-12-06', m: 38000, cat: 'ocio', c: 'Rappi hamburguesa' },
      { id: 'rappi-2', t: 'g', f: '2026-12-10', m: 27000, cat: 'ocio', c: 'Domicilio Rappi' },
      { id: 'nov-1', t: 'g', f: '2026-11-12', m: 210000, cat: 'alimentacion', c: 'Mercado del mes' }
    ]);
    localStorage.setItem(K, JSON.stringify(S)); localStorage.setItem(K + '-t', String(Date.now() + 60000));
  });
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  const lista = propia || casos();
  const res = await p.evaluate((lista) => lista.map((cs) => {
    window.FinPreguntas.reiniciar();
    let r = null;
    cs.d.forEach((t) => { r = window.FinPreguntas.responder(t); });
    const div = document.createElement('div'); div.innerHTML = r.html; div.querySelectorAll('details').forEach((d) => d.remove());
    return { forma: window.FinPreguntas.forma ? window.FinPreguntas.forma(cs.d[cs.d.length - 1]) : '', t: div.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim(), intent: r.intent, noEntendi: r.noEntendi };
  }), lista);
  await b.close();
  const grupos = {};
  lista.forEach((cs, i) => {
    const r = res[i], g = grupos[cs.g] = grupos[cs.g] || { bien: 0, total: 0, errores: [] };
    const malSi = (cs.e.si || []).filter((re) => !re.test(r.t)), malNo = (cs.e.no || []).filter((re) => re.test(r.t));
    g.total++;
    if (!malSi.length && !malNo.length) g.bien++;
    else g.errores.push('» ' + cs.d.join(' → ') + '  [' + (r.intent || 'sin intención') + ']\n    ' + r.t.slice(0, 220) + '\n    falta: ' + malSi.map(String).join(' ') + (malNo.length ? '  sobra: ' + malNo.map(String).join(' ') : ''));
  });
  return { grupos, errs, res };
}
module.exports = { medir };

if (require.main === module) {
  (async () => {
    // FRASES="quiero una pizza||¿cuánto puedo gastar hoy? -> ¿y mañana?" muestra la respuesta completa de cada una
    if (process.env.FRASES) {
      const propia = process.env.FRASES.split('||').map((d) => ({ g: 'prueba', d: d.split(' -> '), e: {} }));
      const { res, errs } = await medir(process.env.BASE, propia);
      propia.forEach((cs, i) => console.log('» ' + cs.d.join(' → ') + '\n  forma: ' + res[i].forma + '\n  [' + res[i].intent + '] ' + res[i].t + '\n'));
      if (errs.length) console.log('Errores de página: ' + errs.join(' | '));
      return;
    }
    const { grupos, errs } = await medir(process.env.BASE, process.argv.includes('--nuevas') ? casosNuevos() : process.argv.includes('--examen') ? casosExamen() : process.argv.includes('--examen2') ? casosExamen2() : process.argv.includes('--examen3') ? casosExamen3() : process.argv.includes('--examen4') ? casosExamen4() : process.argv.includes('--examen5') ? casosExamen5() : process.argv.includes('--examen6') ? casosExamen6() : process.argv.includes('--examen7') ? casosExamen7() : process.argv.includes('--examen8') ? casosExamen8() : null);
    let b = 0, t = 0;
    Object.keys(grupos).forEach((k) => { const g = grupos[k]; b += g.bien; t += g.total; console.log(k.padEnd(28) + String(g.bien).padStart(4) + ' / ' + String(g.total).padEnd(4) + Math.round((g.bien / g.total) * 100) + ' %'); });
    console.log('TOTAL'.padEnd(28) + String(b).padStart(4) + ' / ' + String(t).padEnd(4) + Math.round((b / t) * 100) + ' %');
    if (errs.length) console.log('Errores de página: ' + errs.join(' | '));
    if (process.argv.includes('--detalle')) Object.keys(grupos).forEach((k) => { if (grupos[k].errores.length) console.log('\n=== ' + k + '\n' + grupos[k].errores.slice(0, process.argv.includes('--todo') ? 999 : 25).join('\n')); });
  })();
}
