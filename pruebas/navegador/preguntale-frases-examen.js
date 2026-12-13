// Examen de Pregúntale (13 de diciembre de 2026): Frases escritas después de corregir con las otras dos baterías,
// con otra mano: Jerga de cada región (Costa, Antioquia, Bogotá, Valle, Santanderes), mensajes largos como los de un
// chat, errores de dedo fuertes y órdenes. Se mide una vez antes de tocar nada y ese número se reporta tal cual.
const { T, NO_ENTENDI, PLATA } = require('./preguntale-frases-nuevas.js');
const EXAMEN = [
  // Costa
  ['Ajá, ¿y cuánto me queda?', 'saldo'], ['eche, ¿me alcanza pa una fría?', 'precio'], ['estoy pelao', 'animo'], ['erda, me gasté todo', 'animo'],
  ['¿cuánto billete tengo, compa?', 'saldo'], ['ombe, ¿cuánto debo?', 'deudas'], ['quiero unas frías', 'precio'], ['nojoda, ¿qué tengo que pagar?', 'pagos'],
  // Antioquia
  ['¿Cuánta plata me queda, pues?', 'saldo'], ['¿Qué más, pues? ¿Cuánto llevo gastado?', 'gasto'], ['estoy sin un cinco', 'animo'],
  ['Ave María, ¿cuánto debo?', 'deudas'], ['me quiero comprar unos tenis, ¿sí me da?', 'precio'], ['parce, ¿me alcanza pa unas frías?', 'precio'],
  ['¿Cuánto me he gastado en mecato?', 'gasto'], ['¿cuánto me toca guardar pues?', 'ahorro'],
  // Bogotá y Boyacá
  ['¿Cuánto me queda, sumercé?', 'saldo'], ['uy no, estoy en la quiebra', 'animo'], ['¿Cuántas lucas me quedan?', 'saldo'], ['¿Qué tan mal voy?', 'cierre'],
  ['re pailas, ¿cuánto debo?', 'deudas'], ['estoy embalado con la tarjeta', 'deudas'], ['¿cuánto me he gastado en onces?', 'gasto'],
  // Valle y Santanderes
  ['ve, ¿cuánto me queda?', 'saldo'], ['oís, ¿cuánto gasté en comida?', 'gasto'], ['ve, ¿me alcanza pa un champús de 5 mil?', 'alcanza'],
  ['¿Cuánto llevo gastado, mijo?', 'gasto'], ['¡Qué chimba! ¿Me queda plata?', 'saldo'],
  // Mensajes largos
  ['hola finti, quería preguntarte una cosa, es que este mes siento que se me fue la plata volando y no sé en qué, me ayudas a ver?', 'gasto'],
  ['buenas, me acaban de pagar la quincena y quiero saber cuánto debería guardar', 'ahorro'],
  ['oye tengo que pagar el arriendo el 5 y no sé si me va a alcanzar con lo que tengo', 'cierre'],
  ['necesito saber cuánto he gastado en transporte porque siento que es mucho', 'gasto'],
  ['finti, ¿me ayudas? quiero salir de las deudas de la tarjeta pero no sé por dónde empezar', 'deudas'],
  ['tengo 200 mil y quiero saber si me alcanzan hasta fin de mes', 'cierre'],
  ['me salió un trabajito y me van a pagar 500 mil, ¿qué hago con esa plata?', 'ahorro'],
  // Errores de dedo fuertes
  ['kuanto e gastao', 'gasto'], ['kiero conprar unos tennis', 'precio'], ['me alkanza pa una pisa de 40 mil', 'alcanza'], ['cuamto debo', 'deudas'],
  ['q tengo q pagar', 'pagos'], ['cuant me qda', 'saldo'], ['komo boy este mes', 'cierre'], ['cuanto puedo gatar oy', 'hoy'], ['mis deduas', 'deudas'],
  ['cuanto gaste en trasporte', 'gasto'],
  // Órdenes y resúmenes
  ['muéstrame mis gastos', 'gasto'], ['dime mis deudas', 'deudas'], ['dame un resumen del mes', 'cierre'], ['resúmeme el mes', 'cierre'],
  ['mis pagos', 'pagos'], ['ver mis metas', 'metas'],
  // Sí o no
  ['¿Voy bien o voy mal?', 'cierre'], ['¿Estoy gastando mucho?', 'gasto'], ['¿Me estoy pasando?', 'gasto'], ['¿Ando gastando de más?', 'gasto'],
  // Antojos
  ['me provoca una fría', 'precio'], ['se me antojó un chontaduro', 'precio'], ['quiero pedir un domi', 'precio'],
  ['me voy a pedir un rappi de 40 lucas', 'alcanza'], ['quiero una salchipapa', 'precio'], ['¿me compro las Jordan?', 'precio'],
  // Ingresos y gastos contados
  ['me llegó la prima', 'anota'], ['por fin me pagaron el sueldo', 'anota'], ['me entró el pago de un cliente de 800 mil', 'anota'],
  ['vendí la bici en 300 mil', 'anota'], ['pagué el recibo de la luz, 95 mil', 'anota'], ['domicilio 32 mil', 'anota'], ['ayer gasté 60 mil en rumba', 'anota'],
  // Cuentas y simulaciones
  ['¿si ahorro 100 mil al mes cuánto tengo en un año?', 'ahorro'], ['¿cuánto me falta pa la meta del viaje?', 'metas'],
  ['¿cuánto debería ahorrar de la prima?', 'ahorro'], ['¿me conviene pagar la tarjeta completa?', 'deudas'],
];
const EXAMEN_FUERA = ['¿quién eres?', '¿cómo te llamas?', 'te quiero', '¿qué día es hoy?', 'eres muy lento'];
function casosExamen() {
  const out = EXAMEN.map(([f, tipo]) => ({ g: 'examen: ' + tipo, d: [f], e: { si: T[tipo], no: [NO_ENTENDI] } }));
  EXAMEN_FUERA.forEach((f) => out.push({ g: 'examen: fuera de tema', d: [f], e: { si: [], no: [PLATA] } }));
  return out;
}
module.exports = { casosExamen };
