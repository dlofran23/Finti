// Tu mes contado y Tu año contado: historias a pantalla completa e imagen para compartir sin montos.
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };

(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, reducedMotion: 'reduce' });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  await p.evaluate(() => document.getElementById('btn-historia-menu').click()); await p.waitForTimeout(300);
  ok(await p.isVisible('#dlg-historia'), 'Tu mes contado se abre a pantalla completa');
  ok(/Tu (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/.test(await p.textContent('#hi-t')), 'empieza con la portada del mes');
  const n = await p.$$eval('#hi-barras span', (l) => l.length);
  ok(n >= 4, 'tiene ' + n + ' historias con su barra de avance');
  const vistos = [];
  for (let i = 0; i < n; i++) { vistos.push(await p.textContent('#hi-escena .hi-k')); if (i < n - 1) await p.click('#hi-sig'); await p.waitForTimeout(80); }
  ok(vistos.some((t) => /En qué se fue/.test(t)) && vistos.some((t) => /estrella/.test(t)) && vistos.some((t) => /ahorro/i.test(t)) && /Lo mejor/.test(vistos[vistos.length - 1]), 'cuenta en qué se fue, la estrella, el ahorro y lo mejor: ' + vistos.join(' / '));
  const sinMontos = await p.$eval('#hi-escena', (x) => !/\$\s?\d/.test(x.textContent));
  ok(/compuso Finti con tus números/.test(await p.textContent('#hi-escena')), 'el final cuenta que la canción se compuso con sus números');
  ok(sinMontos, 'la última historia no muestra montos');
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), p.click('#hi-compartir')]);
  ok(!!dl && /-finti\.png$/.test(dl.suggestedFilename()), 'Compartir sin montos arma la imagen: ' + (dl && dl.suggestedFilename()));
  await p.click('#hi-ant'); await p.waitForTimeout(80);
  ok(await p.$$eval('#hi-barras span.ahora', (l) => l.length) === 1, 'se puede volver a la historia anterior');
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  ok(!(await p.isVisible('#dlg-historia')), 'Escape la cierra');
  await p.evaluate(() => document.getElementById('btn-anio-menu').click()); await p.waitForTimeout(300);
  ok(/Tu \d{4}/.test(await p.textContent('#hi-t')) && /año/.test(await p.textContent('#hi-escena .hi-k')), 'Tu año contado también existe');
  // La música: se compone en el dispositivo, el botón la silencia y la preferencia se recuerda
  ok(await p.isVisible('#hi-musica'), 'hay botón de música');
  const antes = await p.getAttribute('#hi-musica', 'aria-pressed');
  await p.click('#hi-musica'); await p.waitForTimeout(150);
  const despues = await p.getAttribute('#hi-musica', 'aria-pressed');
  ok(antes !== despues && /Música (encendida|apagada)/.test(await p.getAttribute('#hi-musica', 'aria-label')), 'el botón silencia y enciende la música: ' + antes + ' → ' + despues);
  ok(await p.evaluate(() => window.__historias.musica()) === (despues === 'true'), 'la música suena solo si el botón está encendido');
  await p.click('#hi-musica'); await p.waitForTimeout(150);
  const mel = await p.evaluate(() => window.__historias.melodia({ R: { movsN: 300, dias: 40, pAho: 0.12 }, contorno: [0.1, 0.2, 0.05, 0.3, 0.15] }));
  ok(mel.length === 64 && mel.some((n) => n > 0), 'la melodía nace de los números (' + mel.filter((n) => n > 0).length + ' notas)');
  const pico = await p.evaluate(async () => { const b = await window.__historias.grabar([{ t: 0, en: 4 }], 2); const d = b.getChannelData(0); let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); return m; });
  ok(pico > 0.02 && pico <= 1, 'la canción suena sin saturar (pico ' + pico.toFixed(2) + ')');
  await p.click('#hi-cerrar');
  ok(!errs.length, 'sin errores en la página: ' + errs.join(' | '));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
