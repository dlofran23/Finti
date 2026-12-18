// Pregúntale entiende por el sentido, en el teléfono (18 de diciembre de 2026): Prueba el mecanismo con un modelo de
// juguete servido por la prueba (el real sale de herramientas/modelo-sentido.py): Se descarga al abrir Pregúntale, solo
// actúa cuando las reglas no entienden, responde la pregunta conocida más parecida diciendo qué entendió y, sin modelo,
// todo sigue igual. Ninguna frase de la persona se envía: Solo se piden los dos archivos del modelo.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };

// Modelo de juguete: "zorblat" y "quimpo" son palabras inventadas que valen lo mismo que "en qué gasto más" juntas (así
// la frase cae sobre "¿En qué gasto más?"); "flumen", lo mismo que "cuánto puedo gastar hoy". Las demás, al azar.
function juguete() {
  const dims = 16, palabras = [], vecs = [];
  let semilla = 7; const azar = () => { semilla = (semilla * 16807) % 2147483647; return (semilla / 2147483647) * 2 - 1; };
  const nuevo = () => Array.from({ length: dims }, azar);
  const base = {};
  const poner = (w, v) => { palabras.push(w); vecs.push(v); base[w] = v; };
  'en que gasto mas cuanto puedo gastar hoy como cierro el mes me queda este tengo pagar voy plata'.split(' ').forEach((w) => { if (!base[w]) poner(w, nuevo()); });
  const suma = (ws) => Array.from({ length: dims }, (_, k) => ws.reduce((a, w) => a + base[w][k], 0));
  poner('zorblat', suma(['en', 'que', 'gasto', 'mas'])); poner('quimpo', suma(['en', 'que', 'gasto', 'mas'])); poner('flumen', suma(['cuanto', 'puedo', 'gastar', 'hoy']));
  const n = palabras.length, esc = new Float32Array(n), q = new Int8Array(n * dims);
  vecs.forEach((v, i) => { const m = Math.max(...v.map(Math.abs)) / 127 || 1; esc[i] = m; v.forEach((x, k) => { q[i * dims + k] = Math.round(x / m); }); });
  const bin = Buffer.concat([Buffer.from(esc.buffer), Buffer.from(q.buffer)]);
  return { json: JSON.stringify({ v: 1, dims, palabras }), bin };
}

(async () => {
  const b = await chromium.launch(); const errs = [], pedidos = [];
  async function abrir(conModelo) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await c.clock.setFixedTime(new Date('2026-12-16T21:00:00'));
    const m = juguete();
    await c.route('**/modelos/sentido-es-v1.*', (r) => {
      pedidos.push(r.request().url() + ' ' + r.request().method() + ' ' + (r.request().postData() || ''));
      if (!conModelo) return r.fulfill({ status: 404, body: '' });
      return /\.json$/.test(r.request().url()) ? r.fulfill({ contentType: 'application/json', body: m.json }) : r.fulfill({ contentType: 'application/octet-stream', body: m.bin });
    });
    const p = await c.newPage(); p.on('pageerror', (e) => { if (!/gis is not defined/.test(e.message)) errs.push(e.message); });
    await p.goto(process.env.BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const responder = (p, t) => p.evaluate((t) => { window.FinPreguntas.reiniciar(); const r = window.FinPreguntas.responder(t); const d = document.createElement('div'); d.innerHTML = r.html; return { t: d.textContent, intent: r.intent }; }, t);

  // 1. Antes de abrir Pregúntale no se descarga nada; al abrirlo, sí
  let p = await abrir(true);
  ok(pedidos.length === 0, 'no descarga el modelo antes de abrir Pregúntale');
  ok((await p.evaluate(() => window.FinPreguntas.sentido().estado)) === 'sin', 'sin abrir Pregúntale, el modelo no está');
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await p.waitForTimeout(2500);
  const est = await p.evaluate(() => window.FinPreguntas.sentido());
  ok(est.estado === 'listo' && est.palabras > 10, 'al abrir Pregúntale, el modelo baja y queda listo (' + JSON.stringify(est) + ')');
  ok(pedidos.length === 2 && pedidos.every((x) => / GET $/.test(x)), 'solo pide los dos archivos del modelo, sin enviar frases');

  // 2. Lo que las reglas no entienden, lo entiende por el sentido
  let r = await responder(p, 'zorblat quimpo');
  ok(/Entendí que preguntas: ¿En qué gasto más\?/.test(r.t) && /\$\s?\d/.test(r.t) && /^sentido:/.test(r.intent), 'una frase rara cae en la pregunta más parecida y la responde (' + r.intent + ')');
  r = await responder(p, 'flumen flumen');
  ok(/¿Cuánto puedo gastar hoy\?/.test(r.t), 'otra frase, otra pregunta');
  // 3. Lo que las reglas ya entienden no cambia
  r = await responder(p, '¿Cuánto puedo gastar hoy?');
  ok(!/Entendí que preguntas/.test(r.t) && r.intent === 'hoy', 'lo que ya se entiende responde igual que antes');
  // 4. Si no se parece a nada, dice que no entendió
  r = await responder(p, 'brumpo trasvaldo');
  ok(/no la entendí/.test(r.t), 'si no se parece a nada conocido, lo dice');

  // 5. Sin modelo (no se pudo descargar), todo sigue igual
  p = await abrir(false);
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await p.waitForTimeout(2500);
  ok((await p.evaluate(() => window.FinPreguntas.sentido().estado)) === 'falta', 'si el modelo no baja, queda como "falta"');
  r = await responder(p, 'zorblat quimpo');
  ok(/no la entendí/.test(r.t), 'sin modelo, responde como antes');

  ok(!errs.length, 'sin errores: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
