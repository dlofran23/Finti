// Pantalla de entrada con el diseño Noche (29-nov-2026): el cielo con el sol, "contigo" dorado, tarjetas, casilla
// redonda, el título sin recuadro de foco y el botón de Google en español.
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-CO' });
  let gis = '';
  await c.route('https://accounts.google.com/gsi/client*', (r) => { gis = r.request().url(); r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){}}}};' }); });
  await c.addInitScript(() => { localStorage.setItem('fintelligente-historia', 'vista'); localStorage.removeItem('fintelligente-bienvenida'); sessionStorage.removeItem('fintelligente-sin-cuenta'); });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1500);
  if (await p.evaluate(() => document.getElementById('dlg-bienvenida').hidden)) { console.log('(la entrada no se muestra en este modo; nada que revisar)'); await b.close(); process.exit(0); }
  ok(await p.evaluate(() => { const s = document.querySelector('.bienv-sol'); return !!s && getComputedStyle(s).borderRadius === '50%'; }), 'arriba está el sol de Finti');
  ok(await p.evaluate(() => /background-clip|text/.test(getComputedStyle(document.querySelector('.bienv-oro')).backgroundClip) && document.getElementById('bienv-t').textContent === 'Tu plata, siempre contigo'), '"contigo" va en dorado y el título se lee completo');
  ok(await p.evaluate(() => { const h = document.getElementById('bienv-t'); h.tabIndex = -1; h.focus(); return getComputedStyle(h).outlineStyle === 'none'; }), 'el título no muestra el recuadro de foco');
  ok(await p.evaluate(() => !!document.getElementById('bienv-paso') && document.getElementById('bienv-paso').nextElementSibling.id === 'bienv-acepto'), '"Antes de entrar" agrupa la fecha y la aceptación');
  ok(await p.evaluate(() => { const i = document.querySelector('#bienv-acepto .acepto-chk input[data-k="ok"]'); return i && getComputedStyle(i).borderRadius === '50%' && i.getBoundingClientRect().width >= 24; }), 'la casilla de aceptar es grande y redonda');
  ok(!gis || /hl=es/.test(gis), 'el botón de Google se pide en español' + (gis ? ' (' + gis + ')' : ''));
  ok(!errs.length, 'sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
