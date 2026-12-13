// Batería de frases para Pregúntale (13 de diciembre de 2026): Mide la RESPUESTA, no solo la intención. Cada caso es una
// conversación corta, como la escribe la gente en Colombia (sin tildes, con jerga, con errores de dedo, a medias), y lo
// que la respuesta debe decir ("si") y lo que nunca debe decir ("no"). Además se generan variantes de cada frase base
// (minúsculas sin tildes, MAYÚSCULAS, errores de dedo, "pa", "q") y combinaciones de productos, montos y formas de decir
// "quiero comprar". Las frases son propias, escritas a partir de cómo habla la gente de plata en foros y guías de
// jerga; no se copian comentarios de nadie.
// La usa preguntale-frases.test.js; para ver los errores: BASE=http://localhost:PUERTO node pruebas/navegador/preguntale-frases-medir.js

// ---------- Lo que se espera ----------
const PLATA = /\$\s?\d/;
const PIDE_PRECIO = /¿(Cuánto|Y cuánto) (cuesta|vale|sale|te cuesta|te vale|cuestan|valen)/;
const ALCANZA = /(alcanza|puedes|te quedar|quedarías|no te da|ajustad|te faltar)/i;
const ANOTA = /Lo anoto/;
const VENCIDO = /vencid|venció|atrasad/i;
const monto = (v) => new RegExp('\\$?\\s?' + v.toLocaleString('es-CO').replace(/\./g, '\\.') + '\\b');

// Productos: Cómo se dicen y la palabra que la respuesta debe repetir
const PRODUCTOS = [
  ['una salchipapa', 'salchipapa'], ['una hamburguesa', 'hamburguesa'], ['una pizza', 'pizza'], ['unos tenis', 'tenis'],
  ['un celular', 'celular'], ['una moto', 'moto'], ['un perro caliente', 'perro'], ['un helado', 'helado'], ['una cerveza', 'cerveza'],
  ['unas empanadas', 'empanadas'], ['una chaqueta', 'chaqueta'], ['un televisor', 'televisor'], ['unos audífonos', 'aud[ií]fonos'],
  ['una bicicleta', 'bicicleta'], ['un pantalón', 'pantal[oó]n'], ['unas gafas', 'gafas'], ['un regalo para mi mamá', 'regalo'],
  ['un portátil', 'port[aá]til'], ['unas onces', 'onces'], ['un combo de cine', 'cine'], ['un almuerzo', 'almuerzo'],
  ['un buzo', 'buzo'], ['una lavadora', 'lavadora'], ['unos zapatos', 'zapatos'], ['un reloj', 'reloj'],
];
const QUIERO = ['quiero comprarme {p}', 'me quiero comprar {p}', 'voy a comprar {p}', 'estoy pensando en comprar {p}', 'me provoca {p}',
  'me antojé de {p}', 'quisiera comprar {p}', 'necesito comprar {p}', 'será que me compro {p}', 'quiero {p}', 'me gustaria comprar {p}',
  'tengo ganas de {p}', 'ando antojado de {p}', 'me voy a dar {p}', 'pienso comprarme {p}'];
// Montos pequeños (15.000) y grandes (1.200.000), dichos de muchas formas
const CHICO = [[15000, ['15 mil', '15.000', '$15.000', '15000', '15 lucas', '15k', 'quince mil', '$ 15.000', '15 barras', '15mil']]];
const GRANDE = [[1200000, ['1.200.000', '1,2 millones', 'un millón doscientos', '1.2 palos', '1200000', '1200 lucas', '$1.200.000', 'un palo doscientos', '1 millón 200 mil']]];
const CON_MONTO = ['{q} de {m}', '{q} que vale {m}', '{q} en {m}', '{q} por {m}', '{q}, cuesta {m}', '{q} de como {m}'];
const YA = ['compré {p} de {m}', 'me compré {p} por {m}', 'pagué {m} por {p}', 'me gasté {m} en {p}', 'acabo de comprar {p} de {m}',
  'ya compré {p}, me costó {m}', 'me salió en {m} {p}', 'gasté {m} en {p}'];

// ---------- Frases base (con variantes) ----------
// [conversación, { si: [regex...], no: [regex...] }, variantes?]
const BASE = [
  // Hoy y lo que queda (hay una cuenta vencida en los datos de la prueba)
  ['¿Cuánto puedo gastar hoy?', { si: [/Hoy puedes gastar|Por hoy/, VENCIDO], no: [/con unos \$ [\d.]+ por día/] }, true],
  ['¿Qué me puedo gastar hoy?', { si: [/Hoy puedes gastar|Por hoy/] }, true],
  ['¿Cuánto tengo pa hoy?', { si: [/Hoy puedes gastar|Por hoy/] }, true],
  ['¿Puedo darme un gusto hoy?', { si: [/hoy/i, PLATA] }, true],
  ['¿Cuánto me queda este mes?', { si: [/queda|quedan/i, PLATA] }, true],
  ['¿Me queda algo?', { si: [/queda|quedan/i, PLATA] }, true],
  ['¿Estoy pelado?', { si: [PLATA] }, true],
  ['¿Cuánto me queda pa la quincena?', { si: [/quincena|te quedan|alcanza/i, PLATA] }, true],
  ['¿Llego a fin de mes?', { si: [/cierr|mes/i, PLATA] }, true],
  ['¿Me alcanza hasta el 30?', { si: [PLATA] }, true],
  ['¿Cuánta plata me queda libre?', { si: [/queda|quedan/i, PLATA] }, true],
  // Saldos
  ['¿Cuánta plata tengo?', { si: [/tienes|cuentas/i, PLATA] }, true],
  ['¿Cuánto tengo en Nequi?', { si: [/Nequi|no tienes|cuenta/i] }, true],
  ['¿Cuánto hay en el banco?', { si: [PLATA] }, true],
  ['¿Cuánto billete tengo?', { si: [PLATA] }, true],
  ['¿Cuánto biyuyo tengo?', { si: [PLATA] }, true],
  // Gastos
  ['¿Cuánto gasté en comida?', { si: [/alimentaci|comida|mercado/i, PLATA] }, true],
  ['¿Cuánto se me ha ido en transporte?', { si: [/transporte/i, PLATA] }, true],
  ['¿Cuánto llevo en domicilios?', { si: [/domicilio|Rappi/i] }, true],
  ['¿En qué se me va la plata?', { si: [PLATA] }, true],
  ['¿En qué estoy botando la plata?', { si: [PLATA] }, true],
  ['¿Cuánto me he gastado este mes?', { si: [/gastaste|llevas|gastado/i, PLATA] }, true],
  ['¿Cuánto gasté ayer?', { si: [/ayer/i] }, true],
  ['¿Cuánta plata he botado en Rappi?', { si: [/Rappi/i] }, true],
  ['¿Cuánto gasto al día?', { si: [/día/i, PLATA] }, true],
  ['¿Cuánto se me va en gastos hormiga?', { si: [/hormiga|pequeñ/i] }, true],
  // Pagos y deudas
  ['¿Qué tengo que pagar?', { si: [/Internet/i, VENCIDO] }, true],
  ['¿Qué tengo vencido?', { si: [/Internet/i, VENCIDO] }, true],
  ['¿Tengo algo atrasado?', { si: [/Internet/i, VENCIDO] }, true],
  ['¿Qué me toca pagar esta semana?', { si: [/pag/i] }, true],
  ['¿Cuánto debo?', { si: [/deb|deuda/i, PLATA] }, true],
  ['¿A quién le debo?', { si: [/deb|deuda/i] }, true],
  ['¿Cuándo termino de pagar mis deudas?', { si: [/mes|año/i] }, true],
  // Ahorro, metas y consejos
  ['¿Cuánto llevo ahorrado?', { si: [/ahorr/i, PLATA] }, true],
  ['¿Cómo voy con mis metas?', { si: [/meta|llevas \$/i] }, true],
  ['Quiero ahorrar 5 millones para diciembre', { si: [/al mes|cada mes|por mes/i, PLATA] }, true],
  ['¿Cómo hago pa ahorrar?', { si: [/ahorr/i] }, true],
  ['¿Qué me recomiendas?', { si: [/./] }, true],
  ['¿Cómo cierro el mes?', { si: [/cierr/i, PLATA] }, true],
  ['¿Voy a quedar en rojo?', { si: [/rojo|cierr|favor/i, PLATA] }, true],
  ['¿Cómo están mis finanzas?', { si: [/salud|100|va/i] }, true],
  // Cómo se siente la persona: Orienta con sus números, no regaña
  ['Estoy mal de plata', { si: [PLATA], no: [/No te entendí/] }, true],
  ['No me alcanza la plata', { si: [PLATA], no: [/No te entendí/] }, true],
  ['Estoy ahogado con las deudas', { si: [/deud/i], no: [/No te entendí/] }, true],
  ['Me siento quebrado', { si: [PLATA], no: [/No te entendí/] }, true],
  ['No sé qué hacer con mi plata', { si: [/./], no: [/No te entendí/] }, true],
  ['Estoy endeudado hasta el cuello', { si: [/deud/i], no: [/No te entendí/] }, true],
  ['Ayuda', { si: [/./], no: [/No te entendí/] }, true],
  // Saludos y conversación
  ['Hola', { si: [/Hola|Qué más|Buen/i] }, true], ['Quiubo', { si: [/Hola|Qué más|Buen/i] }, true],
  ['Gracias', { si: [/nada|gusto|servir|orden|disfrut/i] }, true], ['¿Qué puedes hacer?', { si: [/pregunt|puedo/i] }, true],
  // Lo que no es de plata: No inventa cifras
  ['¿Quién ganó el partido?', { no: [PLATA] }, true], ['Cuéntame un chiste', { no: [PLATA] }, true],
  ['¿Cómo está el clima?', { no: [PLATA] }, true], ['¿Cuál es la capital de Francia?', { no: [PLATA] }, true],
  // ¿Me alcanza? con jerga de montos
  ['¿Me alcanza pa unos tenis de 300 lucas?', { si: [monto(300000), ALCANZA] }, true],
  ['¿Puedo gastarme 2 palos en un viaje?', { si: [monto(2000000), ALCANZA] }, true],
  ['¿Me alcanza para algo de medio palo?', { si: [monto(500000), ALCANZA] }, true],
  ['¿Puedo gastarme 50 barras?', { si: [monto(50000), ALCANZA] }, true],
  ['¿Me alcanza para unos tenis de 300k?', { si: [monto(300000), ALCANZA] }, true],
  ['¿Me alcanza para un cel de 1.2 palos?', { si: [monto(1200000), ALCANZA] }, true],
  ['¿Puedo comprar algo de un millón y medio?', { si: [monto(1500000), ALCANZA] }, true],
  ['¿Me alcansa para unos tenis de 300 mil?', { si: [monto(300000), ALCANZA] }, true],
  // Contar un gasto o un ingreso
  ['Me pagaron la quincena', { si: [ANOTA] }, true], ['Me pagaron la prima', { si: [ANOTA] }, true],
  ['Gasté 20 mil en almuerzo', { si: [ANOTA] }, true], ['Le presté 50 lucas a mi primo', { si: [ANOTA] }, true],
  ['Pagué el arriendo', { si: [/Lo anoto|Te abro el pago/] }, true],
];

// ---------- Conversaciones (sin variantes): El contexto se mantiene ----------
const CONVERSA = [
  [['quiero comprarme una salchipapa', '15 mil'], { si: [/salchipapa/i, monto(15000), ALCANZA] }],
  [['quiero comprarme una salchipapa', 'cuesta como 15 lucas'], { si: [/salchipapa/i, monto(15000), ALCANZA] }],
  [['quiero comprarme una salchipapa', '15 mil', 'listo, la compré'], { si: [ANOTA, /salchipapa/i, /15\.000/] }],
  [['me quiero comprar unos tenis', '$250.000', 'mejor no'], { si: [/Bien pensado/] }],
  [['¿Me alcanza para unos tenis de 300 mil?', '¿y si son de 250?'], { si: [monto(250000), ALCANZA] }],
  [['¿Me alcanza para algo de $ 200.000?', 'LOS COMPRE'], { si: [ANOTA, /200\.000/] }],
  [['¿Cuánto gasté en comida?', '¿y el mes pasado?'], { si: [/noviembre|mes pasado/i, PLATA] }],
  [['¿Cuánto gasté en comida?', '¿y en transporte?'], { si: [/transporte/i, PLATA] }],
  [['¿Cómo cierro el mes?', 'explícame'], { si: [/Te explico/] }],
  [['¿Cómo cierro el mes?', '¿por qué?'], { si: [PLATA] }],
  [['¿Qué tengo que pagar?', 'ya pagué el internet'], { si: [/Te abro|Pagar|Internet/i] }],
  [['¿Cuánto puedo gastar hoy?', '¿y mañana?'], { si: [PLATA] }],
];

// ---------- Variantes de una frase ----------
function sinTildes(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿¡]/g, ''); }
function typo(s, n) {   // cambia de lugar dos letras de la palabra más larga (como un error de dedo)
  const w = s.split(' '), i = w.reduce((a, x, j) => (x.length > w[a].length ? j : a), 0), x = w[i];
  if (x.length < 5) return null;
  const k = 1 + (n % (x.length - 3)); w[i] = x.slice(0, k) + x[k + 1] + x[k] + x.slice(k + 2); return w.join(' ');
}
function jerga(s) { const r = s.replace(/\bpara\b/gi, 'pa').replace(/\bque\b/gi, 'q').replace(/\bqué\b/gi, 'q').replace(/\bporque\b/gi, 'xq'); return r === s ? null : r; }
function variantes(frase, n) {
  const v = [sinTildes(frase).toLowerCase(), frase.toUpperCase().replace(/[¿?¡!]/g, ''), typo(sinTildes(frase).toLowerCase(), n), jerga(sinTildes(frase).toLowerCase())];
  if (/[?]/.test(frase)) v.push(sinTildes(frase).toLowerCase().replace(/[?.!]+$/, '') + ' ?');   // Solo a las preguntas
  return [...new Set(v.filter((x) => x && x !== frase))];
}

// ---------- Todo junto ----------
function casos() {
  const out = [];
  BASE.forEach(([f, e, conVar], n) => {
    out.push({ g: 'base', d: [f], e });
    if (conVar) variantes(f, n).forEach((x) => out.push({ g: 'variante', d: [x], e, de: f }));
  });
  CONVERSA.forEach(([d, e]) => out.push({ g: 'conversación', d, e }));
  // Quiero comprar algo sin decir el precio: Pregunta cuánto cuesta y nombra lo que quieres
  PRODUCTOS.forEach(([p, raiz], i) => {
    for (let j = 0; j < 3; j++) {
      const q = QUIERO[(i * 3 + j) % QUIERO.length].replace('{p}', p);
      out.push({ g: 'quiero comprar', d: [q], e: { si: [PIDE_PRECIO, new RegExp(raiz, 'i')], no: [/^ ?Este mes llevas/] } });
    }
  });
  // Con el precio: Dice si alcanza, con el monto bien leído
  PRODUCTOS.forEach(([p, raiz], i) => {
    const [[v, formas]] = i % 3 === 2 ? GRANDE : CHICO;
    for (let j = 0; j < 3; j++) {
      const q = QUIERO[(i + j * 5) % QUIERO.length].replace('{p}', p), m = formas[(i + j) % formas.length];
      out.push({ g: 'quiero comprar con precio', d: [CON_MONTO[(i + j) % CON_MONTO.length].replace('{q}', q).replace('{m}', m)], e: { si: [monto(v), ALCANZA] } });
    }
  });
  // Ya lo compró: Lo anota
  PRODUCTOS.forEach(([p], i) => {
    const [[v, formas]] = i % 3 === 2 ? GRANDE : CHICO;
    for (let j = 0; j < 2; j++) {
      out.push({ g: 'ya lo compré', d: [YA[(i + j * 3) % YA.length].replace('{p}', p).replace('{m}', formas[(i * 2 + j) % formas.length])], e: { si: [ANOTA] } });
    }
  });
  return out;
}
module.exports = { casos };
