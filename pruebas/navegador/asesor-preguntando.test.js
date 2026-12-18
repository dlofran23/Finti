// El asesor empieza preguntando (18 de diciembre de 2026): Al entrar a Pregúntale, Finti no muestra un informe; abre con
// una charla corta, una pregunta a la vez con respuestas para tocar. Lo escrito también cuenta, una pregunta larga va
// a Pregúntale como siempre, lo urgente va primero y el informe completo sigue en "Ver todo mi mes".
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const cifra = (s) => { const m = /\$\s?([\d.]+)/.exec(s || ''); return m ? +m[1].replace(/\./g, '') : NaN; };

(async () => {
  const b = await chromium.launch(); const errs = [];
  async function abrir(hora) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await c.clock.setFixedTime(new Date(hora));
    const p = await c.newPage(); p.on('pageerror', (e) => { if (!/gis is not defined/.test(e.message)) errs.push(e.message); });
    await p.goto(process.env.BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
    await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
    return p;
  }
  const ultimo = (p) => p.evaluate(() => { const m = [...document.querySelectorAll('#pr-log .pr-msg.app')].pop().cloneNode(true); m.querySelectorAll('details').forEach((d) => d.remove()); return m.textContent.replace(/\s+/g, ' '); });
  const opciones = (p) => p.$$eval('#pr-chips .pr-chip', (l) => l.map((x) => x.textContent));
  const tocar = async (p, t) => { await p.locator('#pr-chips .pr-chip', { hasText: t }).first().click(); await p.waitForTimeout(250); return ultimo(p); };
  const escribir = async (p, t) => { await p.fill('#pr-input', t); await p.press('#pr-input', 'Enter'); await p.waitForTimeout(250); return ultimo(p); };

  // 1. Abre con una pregunta, sin informe
  let p = await abrir('2026-12-16T21:00:00');
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await p.waitForTimeout(300);
  let t = await ultimo(p), op = await opciones(p);
  ok(/^ ?Buenas noches\. Antes de mostrarte números, cuéntame: ¿Cómo sientes la plata este mes\?/.test(t), 'saluda y pregunta cómo sientes la plata: ' + t.slice(0, 80));
  ok(!(await p.$('#pr-log .pr-dato')) && !/Salud financiera/.test(t), 'no abre con el informe');
  ok(await p.$('#pr-chips.respuestas') && op.join('|') === 'Me alcanza bien|Un poco apretada|No sé, por eso vengo|Ver todo mi mes', 'respuestas para tocar: ' + op.join(' | '));
  ok(await p.$eval('#pr-log .pr-charla-ini', (m) => !!m.querySelector('.pr-voz')), 'la pregunta va grande');

  // 2. Una pregunta a la vez: Cómo se siente, qué le importa, un dato y el paso siguiente
  t = await tocar(p, 'Un poco apretada'); op = await opciones(p);
  ok(/Te entiendo/.test(t) && /¿Qué te importa más ahora\?$/.test(t.trim()), 'responde con calma y pregunta qué le importa: ' + t);
  ok(op.includes('Llegar bien a fin de mes') && op.includes('Mis deudas') && op.includes('Ver todo mi mes'), 'temas según sus números (tiene deudas): ' + op.join(' | '));
  ok(await p.$eval('#pr-log', (l) => [...l.querySelectorAll('.pr-pregunta')].pop().textContent === '¿Qué te importa más ahora?'), 'la pregunta del final se destaca');
  t = await escribir(p, 'llegar a fin de mes');
  const falta = cifra(t);
  ok(/al final del mes te faltarían unos \$/.test(t) && /¿Quieres que veamos cómo evitarlo\?$/.test(t.trim()), 'lo escrito cuenta como respuesta; un solo dato en palabras sencillas: ' + t.slice(0, 120));
  t = await tocar(p, '¿De dónde sale esa cifra?');
  ok(/llevas \$ [\d.]+ gastados/.test(t) && /te entran/.test(t), 'explica de dónde sale la cifra: ' + t.slice(0, 120));
  t = await tocar(p, 'Sí, muéstrame'); op = await opciones(p);
  ok(/menos al día/.test(t) && op.includes('¿Cuánto puedo gastar hoy?'), 'da el paso siguiente y lleva a preguntas que Finti ya responde: ' + op.join(' | '));
  t = await escribir(p, '¿Cómo cierro el mes?');
  ok(cifra(t) === falta, 'el dato de la charla es el mismo del cierre (' + falta + ', ' + cifra(t) + ')');

  // 3. Una pregunta larga no se toma como respuesta; "mal" sí
  await p.click('#pr-limpiar'); await p.waitForTimeout(300);
  t = await escribir(p, 'cuánto gasté en transporte este mes');
  ok(/transporte/.test(t) && !/Te entiendo|¿Qué te importa/.test(t), 'una pregunta larga la responde Pregúntale como siempre: ' + t.slice(0, 80));
  await p.click('#pr-limpiar'); await p.waitForTimeout(300);
  t = await escribir(p, 'mal');
  ok(/Te entiendo/.test(t), '"mal" cuenta como "Un poco apretada"');
  t = await tocar(p, 'Saber en qué se me va');
  ok(/Donde más te pasaste de lo que planeaste es en/.test(t) && /¿Sientes que ese gasto valió la pena\?$/.test(t.trim()), 'en qué se le va: la categoría que más se pasó y una pregunta: ' + t.slice(0, 100));
  t = await tocar(p, 'No tanto'); t = await tocar(p, 'Sí, muéstrame');
  ok(/Si recortas .* un 20 %/.test(t), 'y le muestra cuánto se ahorra recortando ahí: ' + t.slice(0, 90));

  // 4. Si llega con una pregunta desde Inicio, la responde sin la charla de entrada
  const p2 = await abrir('2026-12-16T21:00:00');
  await p2.evaluate(() => { document.getElementById('preg-ini').value = '¿En qué gasto más?'; document.getElementById('preg-ini-form').requestSubmit(); }); await p2.waitForTimeout(800);
  ok(!(await p2.$('#pr-log .pr-charla-ini')) && /se va sobre todo en/.test(await ultimo(p2)), 'con una pregunta desde Inicio, va directo a la respuesta');

  // 5. Lo urgente va primero: Un pago que vence mañana
  const p3 = await abrir('2026-12-19T09:00:00');
  await p3.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await p3.waitForTimeout(300);
  t = await ultimo(p3);
  ok(/^ ?Buenos días\. Antes de todo, una pregunta rápida: Internet y plan de celular \(\$ 120\.000\) vence mañana\. ¿Ya lo pagaste\?/.test(t), 'pregunta primero por el pago que vence mañana: ' + t.slice(0, 110));
  t = await tocar(p3, 'Todavía no');
  ok(/Pagarlo a tiempo/.test(t) && /¿Cómo sientes la plata este mes\?$/.test(t.trim()), 'y sigue con cómo siente la plata');

  ok(errs.length === 0, 'sin errores: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
