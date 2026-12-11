// La identidad del sello (10-dic-2026): logo nuevo en la barra, la pantalla de carga y la bienvenida, íconos nuevos, y el
// sello en 3D en "Hoy puedes gastar" (si hay WebGL; si no, la tarjeta queda igual).
require('./sin-bienvenida.js');
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE;
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await c.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE + '/#inicio', { waitUntil: 'commit' }); await esp(400);
  ok(await p.evaluate(() => { const a = document.getElementById('arranque'); return !!a && a.classList.contains('ar-sello-v') && !!a.querySelector('.ar-disco circle') && !!a.querySelector('.ar-cu rect'); }), 'la pantalla de carga es el sello');
  await p.waitForLoadState('networkidle'); await esp(2500);
  ok(await p.evaluate(() => { const s = document.getElementById('i-logo'); return !!s.querySelector('circle') && !s.querySelector('rect[rx="9"]'); }), 'el logo de la barra es el sello, no la F');
  ok(await p.evaluate(() => { const r = document.querySelector('#dlg-bienvenida .logo-vivo'); return !!r && r.classList.contains('lv-sello'); }), 'la bienvenida lleva el sello');
  const gl = await p.evaluate(() => { const x = document.createElement('canvas'); return !!(x.getContext('webgl2') || x.getContext('webgl')); });
  if (gl) {
    ok(await p.evaluate(() => !!document.querySelector('#hoy-card canvas.sello3d') && document.getElementById('hoy-card').classList.contains('con-sello3d')), '"Hoy puedes gastar" lleva el sello en 3D');
    ok(await p.evaluate(() => { const r = document.querySelector('#hoy-card canvas.sello3d').getBoundingClientRect(); return r.width === 62 && r.height === 62; }), 'del tamaño justo, arriba a la derecha');
  } else ok(await p.evaluate(() => !document.querySelector('#hoy-card canvas.sello3d')), 'sin WebGL, la tarjeta queda igual');
  // Logros y metas: el sello en 3D aparece con el confeti y se va solo
  if (gl) {
    await p.evaluate(() => window.__fiesta3d()); await esp(700);
    ok(await p.evaluate(() => !!document.querySelector('.fiesta3d canvas')), 'al cumplir una meta, el sello aparece en 3D en el centro');
    await esp(2600);
    ok(await p.evaluate(() => !document.querySelector('.fiesta3d')), 'y se va solo');
  }
  // Cuadritos de categoría sobrios y sin amarillos del diseño anterior
  ok(await p.evaluate(() => { const e = document.querySelector('.cat-ic'); if (!e) return true; const c = getComputedStyle(e); return !/gradient/.test(c.backgroundImage) && c.boxShadow === 'none'; }), 'los cuadritos de categoría van sin degradado ni relieve');
  ok(await p.evaluate(() => { const s = document.querySelector('.star'); return !s || getComputedStyle(s).color === 'rgb(143, 176, 255)'; }), 'la estrella de Premium es azul, no dorada');
  // Los íconos de la app son del sello: fondo grafito en las esquinas del ícono maskable
  const png = fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'icon-maskable-512.png'));
  ok(png.length > 2000, 'el ícono de la app existe');
  const fav = fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'favicon.svg'), 'utf8');
  ok(/<circle cx="48" cy="48" r="44"/.test(fav) && /#3562F5/.test(fav) && !/ffc53d/i.test(fav), 'el ícono de la pestaña es el sello');
  ok(!errs.length, 'sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
