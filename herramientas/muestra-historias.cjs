// Muestra de "Tu año contado" con música: un año de ejemplo (2026), cada escena en captura y un video con su música.
// Uso (con el servidor de pruebas corriendo: node pruebas/navegador/servidor.mjs 8890):
//   node herramientas/muestra-historias.cjs http://localhost:8890 /tmp/muestra-historias [--sin-video]
// Deja escena-NN-<id>.png (celular 390 x 844) y, si hay ffmpeg, tu-ano-contado.mp4: las imágenes salen de la pantalla
// mientras la historia corre y la música se compone después con la misma línea de escenas (OfflineAudioContext), así
// que suena igual que en el teléfono. Los datos son inventados; nada sale del navegador de prueba.
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const P = path.join(__dirname, '..', 'pruebas', 'navegador');
require(path.join(P, 'sin-bienvenida.js')); require(path.join(P, 'inicio-visto.js')); require(path.join(P, 'acepto-previo.js'));
const { chromium } = require('playwright');
const [BASE = 'http://localhost:8890', DIR = '/tmp/muestra-historias'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const SIN_VIDEO = process.argv.includes('--sin-video');
fs.mkdirSync(DIR, { recursive: true });

// Un año inventado con forma de verdad: sueldo, arriendo, mercado, domicilios que crecen en el segundo semestre,
// una semana muy liviana en julio, metas y una racha de 23 días.
function anioDeEjemplo() {
  let semilla = 42; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  const meses = {}, movs = [], actividad = [];
  const plan = { vivienda: 1100000, servicios: 300000, alimentacion: 650000, transporte: 200000, salud: 90000, ocio: 260000, compras: 140000, suscripciones: 60000, ahorro: 450000 };
  const pad = (n) => String(n).padStart(2, '0');
  for (let m = 1; m <= 12; m++) {
    const k = '2026-' + pad(m), dm = new Date(2026, m, 0).getDate(), hasta = m === 12 ? 13 : dm;
    const sube = m >= 7 ? 1.55 : 1, real = {};
    Object.keys(plan).forEach((c) => { real[c] = 0; });
    for (let d = 1; d <= hasta; d++) {
      const f = '2026-' + pad(m) + '-' + pad(d), wd = new Date(2026, m - 1, d).getDay(), liviana = m === 7 && d >= 13 && d <= 19;
      const n = liviana ? 1 : (wd === 6 ? 4 : wd === 5 ? 3 : 2) + (azar() < 0.4 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const r = azar();
        const cat = r < 0.32 ? 'alimentacion' : r < 0.52 ? 'transporte' : r < 0.74 ? 'ocio' : r < 0.86 ? 'compras' : r < 0.93 ? 'salud' : 'servicios';
        let monto = { alimentacion: 21000, transporte: 7500, ocio: 26000 * sube, compras: 30000, salud: 18000, servicios: 25000 }[cat] * (0.5 + azar());
        if (wd === 6 || wd === 5) monto *= 1.35;
        if (liviana) monto *= 0.45;
        monto = Math.round(monto / 100) * 100;
        real[cat] += monto;
        const h = cat === 'ocio' ? 19 + Math.floor(azar() * 4) : 7 + Math.floor(azar() * 12);
        movs.push({ id: 'm' + movs.length, f, h, t: 'g', cat, c: cat === 'ocio' ? (azar() < 0.6 ? 'Domicilio' : 'Salida') : 'Compra', m: monto });
      }
      const enRacha = m === 10 && d >= 2 && d <= 24;
      if (enRacha || azar() < 0.62) actividad.push(f);
    }
    const g = (id, concepto, cat, p, r) => ({ id, concepto, cat, dia: 0, plan: p, real: Math.round(r) });
    const fijos = m === 12 ? 0.5 : 1;
    meses[k] = {
      ingresos: [{ id: 'i1', concepto: 'Salario neto', plan: 3200000, real: m === 12 ? 1600000 : m === 6 ? 4800000 : 3200000 }],
      gastos: [
        g('g1', 'Arriendo', 'vivienda', plan.vivienda, plan.vivienda * fijos), g('g2', 'Servicios', 'servicios', plan.servicios, 180000 * fijos + real.servicios),
        g('g3', 'Mercado', 'alimentacion', plan.alimentacion, real.alimentacion), g('g4', 'Transporte', 'transporte', plan.transporte, real.transporte),
        g('g5', 'Salud', 'salud', plan.salud, real.salud), g('g6', 'Salidas y domicilios', 'ocio', plan.ocio, real.ocio),
        g('g7', 'Ropa y cuidado', 'compras', plan.compras, real.compras), g('g8', 'Streaming', 'suscripciones', plan.suscripciones, 60000 * fijos),
        g('g9', 'Fondo de emergencia', 'ahorro', plan.ahorro, m === 6 ? 1400000 : m === 12 ? 200000 : 300000 + Math.round(azar() * 300000)),
      ],
    };
  }
  return {
    v: 3, titulo: 'Mi presupuesto', prefs: { idv: 3, tema: 'finti', modo: 'oscuro', musica: true }, meses, mes: '2026-12', movs: movs.slice(-1500),
    actividad: actividad.slice(-400), registros: actividad.slice(-400),
    metas: [{ id: 'a', nombre: 'Viaje a Cartagena', objetivo: 2500000, ahorrado: 2500000 }, { id: 'b', nombre: 'Fondo de emergencia', objetivo: 6000000, ahorrado: 4100000 }, { id: 'c', nombre: 'Portátil', objetivo: 3200000, ahorrado: 1150000 }],
  };
}

(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  await c.route('https://accounts.google.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  const datos = JSON.stringify(anioDeEjemplo());
  await c.addInitScript((datos) => {
    const F = Date, fijo = new F(2026, 11, 14, 20, 0, 0).getTime(), delta = fijo - F.now();
    class D extends F { constructor(...a) { super(...(a.length ? a : [F.now() + delta])); } static now() { return F.now() + delta; } }
    window.Date = D;
    try { if (!sessionStorage.getItem('muestra')) { sessionStorage.setItem('muestra', '1'); localStorage.setItem('presupuesto-web-sin-cuenta', datos); localStorage.setItem('presupuesto-web-sin-cuenta-t', String(fijo)); } } catch (e) {}
  }, datos);
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(2800);

  // 1. Capturas: cada escena, ya asentada
  await p.evaluate(() => document.getElementById('btn-anio-menu').click()); await p.waitForTimeout(400);
  const n = await p.$$eval('#hi-barras span', (l) => l.length);
  for (let i = 0; i < n; i++) {
    const id = await p.$eval('#dlg-historia', (d) => d.dataset.escena);
    if (id === 'juego') { await p.waitForTimeout(1500); await p.screenshot({ path: path.join(DIR, `escena-${String(i + 1).padStart(2, '0')}-juego-pregunta.png`) }); await p.click('.hi-op:nth-child(2)'); }
    await p.waitForTimeout(id === 'portada' ? 3200 : 2600);
    await p.screenshot({ path: path.join(DIR, `escena-${String(i + 1).padStart(2, '0')}-${id}.png`) });
    if (i < n - 1) { await p.evaluate(() => document.getElementById('hi-sig').click()); await p.waitForTimeout(150); }
  }
  await p.click('#hi-cerrar'); await p.waitForTimeout(700);
  console.log('capturas:', n, 'escenas');
  if (SIN_VIDEO) { await b.close(); console.log(errs.length ? 'errores: ' + errs.join(' | ') : 'sin errores'); return; }

  // 2. Video: la historia corre sola; se guardan los cuadros de la pantalla con su hora
  const cuadros = path.join(DIR, 'cuadros'); fs.rmSync(cuadros, { recursive: true, force: true }); fs.mkdirSync(cuadros);
  const cdp = await c.newCDPSession(p); const lista = [];
  cdp.on('Page.screencastFrame', (f) => { const nombre = path.join(cuadros, String(lista.length).padStart(5, '0') + '.jpg'); fs.writeFileSync(nombre, Buffer.from(f.data, 'base64')); lista.push({ nombre, t: f.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
  await p.waitForTimeout(500);
  const t0 = Date.now() / 1000;
  await p.evaluate(() => document.getElementById('btn-anio-menu').click());
  for (;;) {
    await p.waitForTimeout(250);
    const e = await p.evaluate(() => { const d = document.getElementById('dlg-historia'); return d.hidden ? 'fin' : d.dataset.escena; });
    if (e === 'juego' && !(await p.$('.hi-op:disabled'))) { await p.waitForTimeout(2600); await p.click('.hi-op:last-child'); }
    if (e === 'final') { await p.waitForTimeout(7000); break; }
  }
  const linea = await p.evaluate(() => window.__historias.linea());
  await cdp.send('Page.stopScreencast');
  const dur = Date.now() / 1000 - t0;
  // La música, compuesta igual que en vivo, como WAV
  const wav = await p.evaluate(async ([linea, dur]) => {
    const buf = await window.__historias.grabar(linea, dur), ch = [buf.getChannelData(0), buf.getChannelData(1)], n = buf.length;
    const dv = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
    dv.setUint32(24, 44100, true); dv.setUint32(28, 44100 * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 4, true);
    for (let i = 0, o = 44; i < n; i++) for (let k = 0; k < 2; k++, o += 2) dv.setInt16(o, Math.max(-1, Math.min(1, ch[k][i])) * 32767, true);
    let s = ''; const u = new Uint8Array(dv.buffer); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }, [linea, dur + 0.5]);
  fs.writeFileSync(path.join(DIR, 'musica.wav'), Buffer.from(wav, 'base64'));
  await b.close();
  // Cuadros con su duración real (el primero empieza cuando se abrió la historia)
  const concat = lista.filter((x) => x.t >= t0 - 0.05).map((x, i, l) => `file '${x.nombre}'\nduration ${Math.max(0.001, ((l[i + 1] ? l[i + 1].t : x.t + 0.04) - x.t)).toFixed(3)}`).join('\n');
  fs.writeFileSync(path.join(DIR, 'cuadros.txt'), concat + '\n');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(DIR, 'cuadros.txt'), '-i', path.join(DIR, 'musica.wav'),
    '-vf', 'fps=30,scale=780:-2,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', path.join(DIR, 'tu-ano-contado.mp4')]);
  console.log('video:', path.join(DIR, 'tu-ano-contado.mp4'), dur.toFixed(1) + ' s,', lista.length, 'cuadros');
  console.log(errs.length ? 'errores: ' + errs.join(' | ') : 'sin errores');
})();
