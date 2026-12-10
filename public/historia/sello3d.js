// El sello de Finti en 3D (10 de diciembre de 2026), en la tarjeta "Hoy puedes gastar".
// Un disco marfil con volumen y la flecha que sube calada de lado a lado, y el cuadrito azul como un bloque. Llega desde
// el fondo, flota apenas y se inclina con el teléfono o el mouse (máximo unos 14°). No da vueltas: girando parecería una
// moneda, que el dueño descartó. Se detiene cuando no se ve. Lo carga fuente/logica/68-el-sello-en-3d.js.
import * as THREE from './three.module.min.js';

// La flecha del sello (en el cuadro de 96 del logo), como contorno: trazo de 11 con puntas rectas
const FLECHA = [[16.23, 62.31], [48, 27.87], [79.77, 62.31], [71.69, 69.77], [48, 44.09], [24.31, 69.77]];
const uv = ([x, y]) => new THREE.Vector2((x - 48) / 44, (48 - y) / 44);

export function iniciar(lienzo, modo) {
  const fiesta = modo === 'fiesta';
  const W = lienzo.clientWidth || 80, H = lienzo.clientHeight || 80;
  const r = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(W, H, false); r.outputColorSpace = THREE.SRGBColorSpace;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, W / H, .1, 50); cam.position.set(0, 0, 5.2);

  // Disco con la flecha calada
  const forma = new THREE.Shape(); forma.absarc(0, 0, 1, 0, Math.PI * 2, false);
  const hueco = new THREE.Path(FLECHA.map(uv).reverse()); forma.holes.push(hueco);
  const disco = new THREE.Mesh(
    new THREE.ExtrudeGeometry(forma, { depth: .24, bevelEnabled: true, bevelThickness: .05, bevelSize: .04, bevelSegments: 4, curveSegments: 64 }),
    new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: .38, metalness: .08 }));
  disco.geometry.center();
  // El cuadrito azul
  const lado = 10 / 44, cubo = new THREE.Mesh(new THREE.BoxGeometry(lado, lado, .3),
    new THREE.MeshStandardMaterial({ color: 0x3562f5, roughness: .3, metalness: .15, emissive: 0x1a2f80, emissiveIntensity: .35 }));
  cubo.position.set(0, -(73 - 48) / 44, .04);
  const sello = new THREE.Group(); sello.add(disco); sello.add(cubo); escena.add(sello);

  escena.add(new THREE.AmbientLight(0xffffff, .9));
  const luz = new THREE.DirectionalLight(0xffffff, 2.6); luz.position.set(-2.5, 3, 4); escena.add(luz);
  const contra = new THREE.DirectionalLight(0x5b86ff, 1.6); contra.position.set(3, -2, -2); escena.add(contra);

  // Inclinación: teléfono (sin permiso en Android) o mouse en el computador
  let ox = 0, oy = 0, tx = 0, ty = 0;
  addEventListener('deviceorientation', (e) => { if (e.gamma != null) { ox = Math.max(-1, Math.min(1, e.gamma / 30)); oy = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 30)); } }, { passive: true });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { ox = (e.clientX / innerWidth - .5) * 1.4; oy = (e.clientY / innerHeight - .5) * 1.4; } }, { passive: true });

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true, corriendo = false; const t0 = performance.now();
  const pintar = (t) => {
    const s = quieto ? 3 : (t - t0) / 1000, e = 1 - Math.pow(1 - Math.min(1, s / 1.1), 3);
    tx += (ox - tx) * .06; ty += (oy - ty) * .06;
    sello.position.z = -2.2 * (1 - e); sello.position.y = Math.sin(s * 1.3) * .03;
    sello.scale.setScalar(fiesta ? .4 + .6 * e + Math.max(0, Math.sin(Math.min(1, s / .9) * Math.PI)) * .12 : .75 + .25 * e);
    if (fiesta) { const j = s - .7; cubo.position.y = -(73 - 48) / 44 + (j > 0 && j < 1.2 ? Math.abs(Math.sin(j * Math.PI * 1.65)) * .55 * (1.2 - j) : 0); }
    sello.rotation.y = tx * .24 + Math.sin(s * .5) * .05 + (1 - e) * .5;
    sello.rotation.x = ty * .2 - (1 - e) * .4;
    r.render(escena, cam);
  };
  const bucle = (t) => { if (!visible || document.hidden || quieto || (fiesta && t - t0 > 2600)) { corriendo = false; return; } pintar(t); requestAnimationFrame(bucle); };
  const seguir = () => { if (!corriendo && visible && !document.hidden && !quieto) { corriendo = true; requestAnimationFrame(bucle); } };
  try { new IntersectionObserver((l) => { visible = l[0].isIntersecting; seguir(); }).observe(lienzo); } catch (e) {}
  document.addEventListener('visibilitychange', seguir);
  pintar(performance.now()); seguir();
  return { pintar };
}
