// Pantalla de entrada al estilo del sello (10-dic-2026; antes, diseño Noche): fondo grafito, el sello grande, sin sol
// ni dorado, "¿Cuándo naciste?" en su propio paso, el título sin recuadro de foco y el botón de Google en español.
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'es-CO' });
  let gis = '';
  await c.route('https://accounts.google.com/gsi/client*', (r) => { gis = r.request().url(); r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){}}}};' }); });
  await c.addInitScript(() => { localStorage.setItem('fintelligente-historia', 'vista'); localStorage.removeItem('fintelligente-bienvenida'); sessionStorage.removeItem('fintelligente-sin-cuenta'); sessionStorage.removeItem('fintelligente-acepto'); localStorage.removeItem('fintelligente-acepto'); });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'networkidle' }); await esp(1500);
  if (await p.evaluate(() => document.getElementById('dlg-bienvenida').hidden)) { console.log('(la entrada no se muestra en este modo; nada que revisar)'); await b.close(); process.exit(0); }
  ok(await p.evaluate(() => !document.querySelector('.bienv-sol') && !document.querySelector('.bienv-oro') && getComputedStyle(document.getElementById('dlg-bienvenida')).backgroundColor === 'rgb(11, 13, 18)'), 'fondo grafito, sin sol ni dorado');
  ok(await p.evaluate(() => { const l = document.querySelector('#bv-uno .logo-vivo.lv-sello'); return !!l && l.getBoundingClientRect().width >= 100 && document.getElementById('bienv-t').textContent === 'Finti'; }), 'el sello grande y el nombre');
  ok(await p.evaluate(() => { const h = document.getElementById('bienv-t'); h.tabIndex = -1; h.focus(); return getComputedStyle(h).outlineStyle === 'none'; }), 'el título no muestra el recuadro de foco');
  ok(!(await p.isVisible('#bienv-acepto')) && await p.isVisible('#bienv-correo'), 'la entrada solo muestra las formas de entrar');
  await p.click('#bienv-correo'); await esp(300);
  ok(await p.isVisible('#bv-dos') && /¿Cuándo naciste\?/.test(await p.textContent('#bienv-paso')) && await p.isVisible('#bienv-acepto .nac-btn'), 'sin aceptar, el correo lleva primero a "¿Cuándo naciste?"');
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('bv-seguir')).backgroundColor === 'rgb(244, 244, 242)'), 'el botón principal va en marfil');
  await p.click('#bv-atras'); await esp(200);
  ok(await p.isVisible('#bv-uno') && !(await p.isVisible('#bv-dos')), 'la flecha vuelve a la entrada');
  ok(await p.evaluate(() => { const i = document.getElementById('cta-clave-in'), v = document.getElementById('cta-clave-ver'); v.click(); const t1 = i.type; v.click(); return t1 === 'text' && i.type === 'password'; }), 'el ojo deja ver la clave de cifrado y la vuelve a ocultar');
  ok(!gis || /hl=es/.test(gis), 'el botón de Google se pide en español' + (gis ? ' (' + gis + ')' : ''));
  ok(!errs.length, 'sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
