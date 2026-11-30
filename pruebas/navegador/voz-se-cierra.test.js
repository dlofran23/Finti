// El micrófono que "se abre y se cierra al mismo tiempo" (30-nov-2026): el reconocedor del navegador termina solo apenas
// arranca. La sesión de voz lo vuelve a abrir, junta lo dicho entre aperturas y, si nunca oye nada, lo explica y deja
// listo el micrófono del teclado.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
async function abrirPr(b, guion, movil) {
  const c = await b.newContext(movil ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: ANDROID } : { viewport: { width: 1280, height: 800 } });
  await c.addInitScript((g) => {
    window.__starts = 0; window.__cont = [];
    // Cada apertura sigue el guion: "corta" termina enseguida sin oír; "dice:texto" entrega una frase final y termina;
    // "error:codigo" falla con ese código. Después del guion, termina enseguida.
    class SR {
      start() { const paso = g[window.__starts++] || 'corta'; window.__cont.push(this.continuous);
        setTimeout(() => {
          if (paso.startsWith('dice:')) { const x = [{ transcript: paso.slice(5) }]; x.isFinal = true; this.onresult && this.onresult({ results: [x] }); }
          if (paso.startsWith('error:')) this.onerror && this.onerror({ error: paso.slice(6) });
          this.onend && this.onend();
        }, paso === 'corta' ? 30 : 200); }
      stop() {} abort() {}
    }
    window.SpeechRecognition = SR; window.webkitSpeechRecognition = SR;
  }, guion);
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(900);
  await p.evaluate(() => document.getElementById('btn-preguntas-menu').click()); await esp(500);
  return { c, p, errs };
}
const ultima = (p) => p.evaluate(() => { const m = document.querySelectorAll('#pr-log .pr-msg.app'); return m.length ? m[m.length - 1].textContent : ''; });
const mia = (p) => p.evaluate(() => { const m = document.querySelectorAll('#pr-log .pr-msg:not(.app)'); return m.length ? m[m.length - 1].textContent : ''; });
(async () => {
  const b = await chromium.launch();
  // 1. En Android se cierra dos veces apenas abre, luego oye la pregunta en dos pedazos: no se pierde nada
  let { c, p, errs } = await abrirPr(b, ['corta', 'corta', 'dice:cuánto gasté', 'dice:en comida este mes'], true);
  await p.click('#pr-voz'); await esp(900);
  ok((await p.getAttribute('#pr-voz', 'aria-pressed')) === 'true', 'aunque el reconocedor se cierre solo, el micrófono sigue escuchando');
  await esp(4200);
  ok(/cuánto gasté en comida este mes/i.test(await mia(p)), 'junta lo dicho entre aperturas y pregunta: ' + (await mia(p)));
  ok(/Este mes llevas \$/.test(await ultima(p)), 'y Finti responde');
  ok(await p.evaluate(() => window.__cont.every((x) => x === false)), 'en el celular no usa el modo continuo');
  ok(!errs.length, 'sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await c.close();
  // 2. Se cierra siempre: lo dice claro y deja lista la caja para el micrófono del teclado
  ({ c, p, errs } = await abrirPr(b, [], true));
  await p.click('#pr-voz'); await esp(2500);
  ok(/se cierra solo/.test(await ultima(p)) && /Toca el micrófono de tu teclado/.test(await ultima(p)), 'si se cierra siempre, lo explica: ' + (await ultima(p)).slice(0, 90));
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'pr-input' && document.getElementById('pr-voz').getAttribute('aria-pressed') === 'false'), 'y deja la caja lista para dictar con el teclado');
  ok(await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('finti-voz-diag') || '[]'); return l.length && l[l.length - 1].e === 'se-cierra'; }), 'queda el diagnóstico en el teléfono');
  await c.close();
  // 3. Otra app usa el micrófono
  ({ c, p, errs } = await abrirPr(b, ['error:audio-capture'], false));
  await p.click('#pr-voz'); await esp(1200);
  ok(/lo está usando otra app/.test(await ultima(p)), 'si otra app tiene el micrófono, lo dice');
  await c.close();
  // 4. Sin permiso
  ({ c, p, errs } = await abrirPr(b, ['error:not-allowed'], false));
  await p.click('#pr-voz'); await esp(1200);
  ok(/Necesito permiso para usar el micrófono/.test(await ultima(p)), 'sin permiso, explica dónde darlo');
  await c.close();
  // 5. En el computador usa el modo continuo, y tocar el micrófono otra vez termina y pregunta
  ({ c, p, errs } = await abrirPr(b, ['dice:cuánto puedo gastar hoy'], false));
  await p.evaluate(() => { const S = window.SpeechRecognition; window.SpeechRecognition = window.webkitSpeechRecognition = class extends S { start() { window.__cont.push(this.continuous); const x = [{ transcript: 'cuánto puedo gastar hoy' }]; x.isFinal = true; setTimeout(() => this.onresult({ results: [x] }), 100); } stop() { setTimeout(() => this.onend && this.onend(), 50); } }; });
  await p.click('#pr-voz'); await esp(600); await p.click('#pr-voz'); await esp(900);
  ok(/cuánto puedo gastar hoy/i.test(await mia(p)), 'al tocar otra vez, usa lo que oyó');
  await c.close();
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
