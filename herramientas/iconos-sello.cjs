// Genera los íconos de Finti con el sello (identidad elegida por el dueño el 10 de diciembre de 2026): un círculo marfil
// con la flecha que sube calada y el cuadrito azul, sobre fondo grafito. Escribe directo en public/ y en los mipmap de
// Android, y deja copia en marca-finti/.
// Uso: node herramientas/iconos-sello.cjs   (necesita Playwright)
//      node herramientas/iconos-sello.cjs siluetas   (solo las siluetas blancas de avisos: badge-96 e ic_notif)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
// El sello en un cuadro de 96: círculo, flecha y cuadro. "escala" = qué parte del ícono ocupa el sello.
const SELLO = (tinta) => `<circle cx="48" cy="48" r="44" fill="#F4F4F2"/><path d="M24 62 48 36l24 26" fill="none" stroke="${tinta}" stroke-width="11" stroke-linecap="square"/><rect x="43" y="68" width="10" height="10" fill="#3562F5"/>`;
const icono = (lado, radio, escala) => {
  const s = 96 * escala, off = (96 - s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 96 96">` +
    `<rect width="96" height="96" rx="${radio}" fill="#0B0D12"/>` +
    `<g transform="translate(${off} ${off}) scale(${escala})">${SELLO('#0B0D12')}</g></svg>`;
};
const lista = [
  // [archivo, lado, radio de la esquina (0 = cuadrado completo), escala del sello]
  ['public/icon-192.png', 192, 22, 0.62], ['public/icon-512.png', 512, 22, 0.62],
  ['public/icon-maskable-512.png', 512, 0, 0.5], ['public/apple-touch-icon.png', 180, 0, 0.62],
  ['android/app/src/main/res/mipmap-mdpi/ic_launcher.png', 48, 22, 0.62], ['android/app/src/main/res/mipmap-hdpi/ic_launcher.png', 72, 22, 0.62],
  ['android/app/src/main/res/mipmap-xhdpi/ic_launcher.png', 96, 22, 0.62], ['android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png', 144, 22, 0.62],
  ['android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', 192, 22, 0.62],
  ['marca-finti/android/play-icono-512.png', 512, 0, 0.62]
];
// Silueta en un color para avisos (Android y el navegador solo usan la transparencia): aro, flecha y cuadrito en blanco.
// Reemplaza a la F de antes (13 de diciembre de 2026: la F ya no se usa en ninguna parte).
const SILUETA = (lado) => `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 32 32">` +
  '<circle cx="16" cy="16" r="13.4" fill="none" stroke="#fff" stroke-width="2.6"/>' +
  '<path d="M9.6 19.6 16 12.6l6.4 7" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="square"/>' +
  '<rect x="14.4" y="21.8" width="3.2" height="3.2" fill="#fff"/></svg>';
const siluetas = [['public/badge-96.png', 96]].concat([['mdpi', 24], ['hdpi', 36], ['xhdpi', 48], ['xxhdpi', 72], ['xxxhdpi', 96]]
  .map(([d, n]) => [`android/app/src/main/res/drawable-${d}/ic_notif.png`, n]));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [f, lado] of siluetas) {
    await p.setViewportSize({ width: lado, height: lado });
    await p.setContent(`<html><body style="margin:0;background:transparent">${SILUETA(lado)}</body></html>`);
    await p.screenshot({ path: path.join(RAIZ, f), omitBackground: true, clip: { x: 0, y: 0, width: lado, height: lado } });
  }
  fs.copyFileSync(path.join(RAIZ, 'public/badge-96.png'), path.join(RAIZ, 'marca-finti/web/badge-96.png'));
  for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) { const o = path.join(RAIZ, 'marca-finti/android/drawable-' + d); fs.mkdirSync(o, { recursive: true }); fs.copyFileSync(path.join(RAIZ, `android/app/src/main/res/drawable-${d}/ic_notif.png`), path.join(o, 'ic_notif.png')); }
  if (process.argv[2] === 'siluetas') { await b.close(); console.log('siluetas del sello listas:', siluetas.length); return; }
  for (const [f, lado, radio, escala] of lista) {
    const destino = path.join(RAIZ, f); fs.mkdirSync(path.dirname(destino), { recursive: true });
    await p.setViewportSize({ width: lado, height: lado });
    await p.setContent(`<html><body style="margin:0;background:transparent">${icono(lado, radio, escala)}</body></html>`);
    await p.screenshot({ path: destino, omitBackground: radio > 0, clip: { x: 0, y: 0, width: lado, height: lado } });
  }
  // El kit de marca (marca-finti/) guarda las mismas imágenes; pruebas/cabecera.test.mjs comprueba que coincidan
  for (const f of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) fs.copyFileSync(path.join(RAIZ, 'public', f), path.join(RAIZ, 'marca-finti/web', f));
  for (const d of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) { const o = path.join(RAIZ, 'marca-finti/android/mipmap-' + d); fs.mkdirSync(o, { recursive: true }); fs.copyFileSync(path.join(RAIZ, `android/app/src/main/res/mipmap-${d}/ic_launcher.png`), path.join(o, 'ic_launcher.png')); }
  // Favicon: el sello solo, sin fondo, para que se vea grande en la pestaña
  fs.writeFileSync(path.join(RAIZ, 'public/favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 96 96">${SELLO('#0B0D12').replace('stroke-width="11"', 'stroke-width="13"')}</svg>`);
  await b.close(); console.log('íconos del sello listos:', lista.length + 1);
})();
