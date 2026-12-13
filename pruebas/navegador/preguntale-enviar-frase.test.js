// Una frase que Finti no entendió solo sale del teléfono si la persona toca "Sí, enviarla", después de ver cómo saldría:
// Sin cifras, correos ni nombres. Con "No, solo guardarla" no se envía nada.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await p.waitForTimeout(400);
  const preg = async (q) => { await p.fill('#pr-input', q); await p.press('#pr-input', 'Enter'); await p.waitForTimeout(650); };
  const ultimo = () => p.evaluate(() => [...document.querySelectorAll('#pr-log .pr-msg.app')].pop().textContent);
  const frases = async () => { const s = await (await fetch(BASE + '/__salud')).json(); return Object.keys(s).filter((k) => /^frases\//.test(k)).flatMap((k) => Object.values(s[k])); };

  // 1. No la quiere enviar: Nada sale
  await preg('zzz qwerty el gato de Mario');
  await p.click('#pr-chips [data-no-entendi]'); await p.waitForTimeout(300);
  ok(/¿Me dejas enviarla/.test(await ultimo()) && /"zzz qwerty el gato de \[nombre\]"/.test(await ultimo()), 'muestra cómo saldría la frase, sin el nombre (' + (await ultimo()).slice(0, 200) + ')');
  await p.click('#pr-chips [data-ne-no]'); await p.waitForTimeout(500);
  ok(/queda solo en tu teléfono/.test(await ultimo()) && !(await frases()).length, 'con "No, solo guardarla" no se envía nada');

  // 2. Sí la quiere enviar: Llega limpia
  await preg('asdf me prestó 50.000 Carlos, escríbele a carlos@correo.co');
  await p.click('#pr-chips [data-no-entendi]'); await p.waitForTimeout(300);
  await p.click('#pr-chips [data-ne-enviar]'); await p.waitForTimeout(800);
  const f = await frases();
  ok(/¡Gracias! Ya la recibimos/.test(await ultimo()), 'agradece el envío');
  ok(f.length === 1 && f[0].t === 'asdf me prestó # [nombre], escríbele a [correo]' && f[0].de === 'pregunta', 'llega sin cifras, nombres ni correos (' + JSON.stringify(f) + ')');
  const est = await p.evaluate(() => { const K = Object.keys(localStorage).find((k) => /sin-cuenta$/.test(k)); return JSON.parse(localStorage.getItem(K)).noEntendi.length; });
  ok(est === 2, 'las dos quedan guardadas también en el teléfono');
  if (errs.length) ok(false, 'errores en la página: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
