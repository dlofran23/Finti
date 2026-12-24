// La foto de Google en la cuenta: botón de arriba, menú lateral, "¡Listo!" y Tu cuenta. Sin foto, o si no carga, quedan las iniciales.
const CAPTURAS = require('path').join(__dirname, 'capturas'); require('fs').mkdirSync(CAPTURAS, { recursive: true });
const { chromium, devices } = require('playwright');
const escribirTitulo = require('./titulo.js');
const BASE = process.env.BASE;
const FAKE_GIS = `window.google={accounts:{id:{initialize:function(o){window.__gcb=o.callback;},renderButton:function(el){var b=document.createElement('button');b.type='button';b.textContent='Continuar con Google';b.className='fake-g btn full';b.onclick=function(){fetch('/__google-token?email='+encodeURIComponent(window.__gmail)+'&nombre=Laura%20G%C3%B3mez&foto='+encodeURIComponent(window.__foto||'')).then(function(r){return r.json()}).then(function(j){window.__gcb({credential:j.credential})});};el.appendChild(b);}}}};`;
const RETRATO = '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><rect width="192" height="192" fill="#e9b48a"/><circle cx="96" cy="78" r="38" fill="#6b3f2a"/><path d="M20 192c0-50 34-76 76-76s76 26 76 76z" fill="#1d6b57"/></svg>';
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok - ' : 'FALLA - ') + m); if (!c) fallas++; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const errs = [];
  async function entrar(dev, correo, foto, responde) {
    const c = await b.newContext(dev), pedidas = [];
    await c.route('https://accounts.google.com/gsi/client*', (r) => r.fulfill({ contentType: 'text/javascript', body: FAKE_GIS }));
    await c.route(/^https:\/\/(lh3\.googleusercontent\.com|otro-sitio\.example)\//, (r) => { pedidas.push({ url: r.request().url(), referer: r.request().headers().referer || '' }); return responde ? r.fulfill({ contentType: 'image/svg+xml', body: RETRATO }) : r.abort(); });
    await c.addInitScript(([g, f]) => { window.__gmail = g; window.__foto = f; }, [correo, foto]);
    const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) errs.push(m.text()); });
    await p.goto(BASE, { waitUntil: 'networkidle' }); await espera(800);
    await p.click('#bienv-google .fake-g'); await p.waitForSelector('#cta-listo:not([hidden])'); await espera(900);
    return { c, p, pedidas };
  }
  const cargada = (p, sel) => p.evaluate((s) => { const i = document.querySelector(s + ' img.cara-foto'); return !!i && i.complete && i.naturalWidth > 0; }, sel);

  // Celular, con foto
  let { c, p, pedidas } = await entrar(devices['Pixel 7'], 'foto@correo.com', 'https://lh3.googleusercontent.com/a/laura=s96-c', true);
  ok(await cargada(p, '#cta-listo-card .avatar'), 'al entrar con Google se ve la foto');
  ok(pedidas.length > 0 && pedidas.every((x) => x.url.endsWith('=s192-c')), 'la foto se pide nítida (192 px)');
  ok(pedidas.every((x) => !x.referer), 'a Google no se le dice desde qué página se pide');
  await p.click('#cta-listo [data-close]'); await espera(400);
  ok(await cargada(p, '#btn-cuenta'), 'la foto está en el botón de arriba');
  ok(await p.evaluate(() => { const a = document.querySelector('#btn-cuenta').getBoundingClientRect(), i = document.querySelector('#btn-cuenta img').getBoundingClientRect(); return i.width <= a.width && i.width >= a.width - 3 && Math.abs(i.width - i.height) < 0.5; }), 'llena el botón sin salirse');
  await p.screenshot({ path: CAPTURAS + '/foto-inicio-celular.png' });
  await p.click('#btn-cuenta'); await espera(900);
  ok(await cargada(p, '#perfil-who .avatar'), 'la foto está en Tu cuenta');
  await p.screenshot({ path: CAPTURAS + '/foto-perfil-celular.png' });
  await p.reload({ waitUntil: 'networkidle' }); await espera(900);
  ok(await cargada(p, '#btn-cuenta'), 'sigue ahí al volver a abrir la app');
  await p.evaluate(() => { window.__img = document.querySelector('#btn-cuenta img'); window.__est = []; new MutationObserver(() => window.__est.push(1)).observe(document.querySelector('#save-status'), { childList: true, characterData: true, subtree: true }); });
  await escribirTitulo(p, 'Plata de Laura'); await espera(3500);
  ok(await p.evaluate(() => window.__est.length > 0 && window.__img === document.querySelector('#btn-cuenta img')), 'no parpadea: guardar un cambio no vuelve a crear la foto');
  await c.close();

  // Computador, menú lateral
  ({ c, p } = await entrar({ viewport: { width: 1280, height: 860 } }, 'foto2@correo.com', 'https://lh3.googleusercontent.com/a/laura=s96-c', true));
  await p.click('#cta-listo [data-close]'); await espera(400);
  ok(await cargada(p, '#lat-cuenta .avatar'), 'la foto está en el menú lateral');
  await p.screenshot({ path: CAPTURAS + '/foto-computador.png' });
  await c.close();

  // La foto no carga: quedan las iniciales
  ({ c, p } = await entrar(devices['Pixel 7'], 'rota@correo.com', 'https://lh3.googleusercontent.com/a/rota=s96-c', false));
  ok(await p.evaluate(() => !document.querySelector('img.cara-foto')), 'si la foto no carga, se quita');
  ok((await p.textContent('#btn-cuenta')).trim() === 'LG', 'y quedan las iniciales');
  await c.close();

  // Una dirección que no es de Google no se pide
  ({ c, p, pedidas } = await entrar(devices['Pixel 7'], 'rara@correo.com', 'https://otro-sitio.example/x.png', true));
  ok(!pedidas.length && await p.evaluate(() => !document.querySelector('img.cara-foto')), 'solo se aceptan fotos de Google');
  await c.close();

  // Sin foto
  ({ c, p } = await entrar(devices['Pixel 7'], 'sinfoto@correo.com', '', true));
  ok((await p.textContent('#btn-cuenta')).trim() === 'LG' && await p.evaluate(() => !document.querySelector('img.cara-foto')), 'sin foto en Google se ven las iniciales');
  await c.close();

  ok(!errs.length, 'sin errores de página ni bloqueos de la política de seguridad ' + errs.join(' | '));
  console.log(fallas ? 'FALLAS: ' + fallas : 'TODO BIEN (foto de Google en la cuenta)');
  await b.close(); process.exit(fallas ? 1 : 0);
})();
