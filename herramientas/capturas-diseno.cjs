// Capturas de todas las pantallas para revisar el diseño antes y después de un cambio.
// Uso (con el servidor de pruebas corriendo: node pruebas/navegador/servidor.mjs 8890):
//   node herramientas/capturas-diseno.cjs http://localhost:8890 /tmp/antes
// Toma cada pestaña (y las ventanas más usadas) en celular oscuro, celular claro y computador oscuro, con el
// presupuesto de ejemplo y sin la bienvenida. Las capturas son de página completa; los nombres son estables
// para poder compararlas archivo por archivo.
const path = require('path');
const P = path.join(__dirname, '..', 'pruebas', 'navegador');
require(path.join(P, 'sin-bienvenida.js')); require(path.join(P, 'inicio-visto.js')); require(path.join(P, 'acepto-previo.js'));
const { chromium } = require('playwright');
const fs = require('fs');
const [BASE = 'http://localhost:8890', DIR = '/tmp/capturas-diseno'] = process.argv.slice(2);
fs.mkdirSync(DIR, { recursive: true });

const VISTAS = ['inicio', 'movimientos', 'metas', 'cuentas', 'analisis', 'presupuesto'];
const VENTANAS = [['registrar', '#barra-registrar'], ['premium', '#btn-premium']];
const MODOS = [
  ['celular-oscuro', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark' }],
  ['celular-claro', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'light' }],
  ['computador-oscuro', { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }],
];

(async () => {
  const b = await chromium.launch();
  for (const [modo, opciones] of MODOS) {
    const c = await b.newContext({ ...opciones, reducedMotion: 'reduce' });
    await c.route('https://accounts.google.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    // Fecha fija: las capturas no cambian con el día en que se toman
    await c.addInitScript(() => { const F = Date, fijo = new F(2026, 11, 10, 10, 0, 0).getTime(), delta = fijo - F.now();
      class D extends F { constructor(...a) { super(...(a.length ? a : [F.now() + delta])); } static now() { return F.now() + delta; } }
      window.Date = D; });
    const p = await c.newPage();
    await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
    for (const v of VISTAS) {
      await p.evaluate((v) => { location.hash = '#' + v; }, v); await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(DIR, `${modo}-${v}.png`), fullPage: true });
    }
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(DIR, `${modo}-inicio-pliegue.png`) });
    for (const [nombre, sel] of VENTANAS) {
      const el = await p.$(sel); if (!el || !(await el.isVisible())) continue;
      await el.click(); await p.waitForTimeout(700);
      await p.screenshot({ path: path.join(DIR, `${modo}-ventana-${nombre}.png`) });
      await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    }
    await c.close();
  }
  await b.close();
  console.log('capturas en', DIR, fs.readdirSync(DIR).length);
})();
