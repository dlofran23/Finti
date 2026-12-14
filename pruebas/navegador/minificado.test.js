// En Cloudflare, app.js se publica minificado (cloudflare/construir.mjs). Esta prueba arma la misma salida con esbuild,
// la sirve en lugar de public/app.js y revisa que la app funcione igual: mismos nombres globales, mismas cifras en cada
// pestaña, sin errores, y que se pueda anotar un gasto.
require('./sin-bienvenida.js');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const VISTAS = ['inicio', 'movimientos', 'metas', 'cuentas', 'analisis', 'presupuesto'];

(async () => {
  const { minificar } = await import('../../cloudflare/construir.mjs');
  const original = fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'app.js'), 'utf8');
  const m = await minificar(original, require('esbuild'));
  ok(m.codigo.length < original.length * 0.8 && /sourceMappingURL=\/app\.js\.map/.test(m.codigo) && JSON.parse(m.mapa).sources.length === 1, 'app.js sale minificado y con su mapa');

  const b = await chromium.launch();
  async function recorrer(minificado) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await c.route('https://accounts.google.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    if (minificado) await c.route(/\/app\.js(\?|$)/, (r) => r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: m.codigo }));
    const p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const largo = await p.evaluate(() => fetch(document.querySelector('script[src*="app.js"]').src).then((r) => r.text()).then((t) => t.length));
    if (minificado) ok(largo === m.codigo.length, 'la página carga el app.js minificado');
    const globales = await p.evaluate(() => Object.keys(window).sort().join(','));
    const vistas = {};
    for (const v of VISTAS) {
      await p.evaluate((v) => { location.hash = '#' + v; }, v); await p.waitForTimeout(500);
      vistas[v] = await p.evaluate((v) => { const e = document.querySelector('[data-view="' + v + '"]'); return e ? [...e.querySelectorAll('h1, h2, h3')].map((x) => x.textContent.trim()).join('|') : ''; }, v);
    }
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForTimeout(400);
    return { c, p, errs, globales, vistas, hoy: await p.textContent('#hoy-v') };
  }
  const a = await recorrer(false), z = await recorrer(true);
  ok(z.errs.length === 0, 'la app minificada abre sin errores: ' + JSON.stringify(z.errs.slice(0, 3)));
  ok(a.globales === z.globales, 'los nombres globales no cambian (el index.html los usa)');
  ok(z.hoy === a.hoy && /\d/.test(z.hoy), '"Hoy puedes gastar" da la misma cifra: ' + z.hoy);
  for (const v of VISTAS) ok(z.vistas[v] === a.vistas[v] && z.vistas[v].length > 0, 'la pestaña ' + v + ' muestra lo mismo');

  // Anotar un gasto con la versión minificada
  const p = z.p;
  await p.click((await p.isVisible('#btn-registrar-top')) ? '#btn-registrar-top' : '#barra-registrar'); await p.waitForTimeout(300);
  await p.fill('#add-texto', 'almuerzo 18 mil'); await p.waitForTimeout(450);
  await p.click('#add-save'); await p.waitForTimeout(500);
  const mov = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('presupuesto-web-sin-cuenta')); return s.movs[s.movs.length - 1]; });
  ok(mov && mov.m === 18000, 'se anota un gasto: ' + JSON.stringify(mov && { m: mov.m, n: mov.n }));
  ok(z.errs.length === 0, 'sin errores de página: ' + JSON.stringify(z.errs.slice(0, 3)));
  await b.close();
  console.log(fallas ? `${fallas} fallas` : 'todo bien');
  process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error('FALLA', e); process.exit(1); });
