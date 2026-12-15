// Tercer examen de Pregúntale (15 de diciembre de 2026), escrito antes de tocar nada y medido una vez antes de corregir:
// Dos preguntas en un mismo mensaje, preguntas de análisis (el gasto más grande, cuántas veces, promedio por día, lo que va
// del año, porcentajes), mensajes dictados por voz (muletillas, repeticiones, "o sea"), mensajes de una palabra, emojis,
// palabras en inglés y mensajes largos y amables. Datos: Los de ejemplo, como en las otras baterías.
// Cada caso: [conversación, { si: [lo que la última respuesta debe decir], no: [lo que nunca debe decir] }].
const { NO_ENTENDI, PLATA } = require('./preguntale-frases-nuevas.js');
const NO = [NO_ENTENDI];
const DEUDA = /11\.500\.000|debes/i, QUEDA = /313\.000|te quedan/i;
const EXAMEN3 = [
  // Dos preguntas en un mensaje: Se responden las dos
  [['¿Cuánto debo y cuánto me queda?'], { si: [DEUDA, QUEDA], no: NO }],
  [['cuanto me queda y cuanto debo'], { si: [DEUDA, QUEDA], no: NO }],
  [['¿Cuánto gasté en comida y en transporte?'], { si: [/612\.000/, /205\.000/], no: NO }],
  [['cuanto llevo en mercado y cuanto en salidas'], { si: [/612\.000/, /salidas|ocio/i], no: NO }],
  [['¿Qué tengo que pagar y cuánto puedo gastar hoy?'], { si: [/Energía|Internet|Arriendo|pagar/i, /Hoy puedes|hoy/i], no: NO }],
  [['¿Cómo voy con mis metas y con el ahorro?'], { si: [/Fondo de emergencia|Viaje|meta/i, /ahorr/i], no: NO }],
  [['dime cuánto debo y cuándo termino de pagar'], { si: [DEUDA, /20\d\d|meses/], no: NO }],
  [['¿Cuánto tengo en Nequi y en efectivo?'], { si: [/320\.000/, /150\.000/], no: NO }],
  // Análisis
  [['¿Cuál es mi gasto más grande?'], { si: [/Arriendo|vivienda|1\.100\.000/i], no: NO }],
  [['¿En qué se me va más plata?'], { si: [/Arriendo|vivienda|alimentación|comida/i, PLATA], no: NO }],
  [['¿En qué categoría me pasé más?'], { si: [/salidas|ocio/i, PLATA], no: NO }],
  [['¿Cuánto gasto al día en promedio?'], { si: [PLATA, /día|diario/i], no: NO }],
  [['¿Cuánto gasto en promedio a la semana?'], { si: [PLATA, /semana/i], no: NO }],
  [['¿Cuánto llevo gastado en lo que va del año?'], { si: [PLATA, /año|2026|noviembre/i], no: NO }],
  [['¿Qué porcentaje de mi sueldo se va en arriendo?'], { si: [/%/, /arriendo|vivienda/i], no: NO }],
  [['¿Cuántas veces pedí domicilio este mes?'], { si: [/\b2\b|dos/i, /domicilio|Rappi/i], no: NO }],
  [['¿Gasto más en comida o en transporte?'], { si: [/comida|alimentación|mercado/i, /transporte/i], no: NO }],
  [['¿Cuánto me queda para salidas?'], { si: [/salidas|ocio/i, PLATA], no: NO }],
  [['¿Cuál es mi deuda más cara?'], { si: [/Tarjeta/i, /28/], no: NO }],
  [['¿Cuánto pago de intereses al mes?'], { si: [/inter[eé]s/i, PLATA], no: NO }],
  [['¿Cuánto me falta para el viaje?'], { si: [/2\.200\.000/], no: NO }],
  [['¿Cuándo termino de pagar el crédito de libre inversión?'], { si: [/20\d\d|meses/], no: NO }],
  [['¿Qué gastos fijos tengo?'], { si: [/Arriendo/i, PLATA], no: NO }],
  [['¿Cuánto se me va en suscripciones?'], { si: [/60\.000/], no: NO }],
  // Dictado por voz: Muletillas, repeticiones, sin signos
  [['eh cuánto cuánto me queda pues este mes'], { si: [QUEDA], no: NO }],
  [['oye finti dime cuánta plata tengo'], { si: [PLATA], no: NO }],
  [['a ver cuánto llevo gastado en comida o sea en mercado'], { si: [/612\.000/], no: NO }],
  [['bueno entonces cuánto puedo gastar hoy sí'], { si: [/Hoy puedes|hoy/i, PLATA], no: NO }],
  [['este mmm cuánto es lo que debo en total'], { si: [DEUDA], no: NO }],
  [['finti finti cuánto me gasté en transporte'], { si: [/205\.000/], no: NO }],
  [['quisiera saber este cómo voy con la meta del fondo de emergencia'], { si: [/1\.200\.000|20 %|Fondo/i], no: NO }],
  // De una palabra (o casi)
  [['deudas?'], { si: [DEUDA], no: NO }],
  [['hoy?'], { si: [/hoy/i, PLATA], no: NO }],
  [['metas'], { si: [/Fondo de emergencia|Viaje|meta/i], no: NO }],
  [['ahorro?'], { si: [/ahorr/i, PLATA], no: NO }],
  [['arriendo?'], { si: [/Arriendo/i, PLATA], no: NO }],
  [['plata?'], { si: [PLATA], no: NO }],
  [['resumen'], { si: [PLATA], no: NO }],
  // Emojis
  [['😩 estoy pelado'], { si: [/calma|entiendo/i, PLATA], no: NO }],
  [['cuánto gasté en comida 🍔'], { si: [/612\.000/], no: NO }],
  [['me alcanza pa unos tenis de 200k? 👟'], { si: [/tenis/i, /200\.000/], no: NO }],
  [['💸💸 cuánto debo'], { si: [DEUDA], no: NO }],
  // Palabras en inglés
  [['¿Cuánto es mi budget de comida?'], { si: [/650\.000/], no: NO }],
  [['cuánto llevo de spending este mes'], { si: [PLATA], no: NO }],
  [['¿tengo cash para salir hoy?'], { si: [/hoy/i, PLATA], no: NO }],
  [['cuánto es mi saving rate'], { si: [/%/, /ahorr/i], no: NO }],
  // Largos y amables
  [['Hola Finti, buenas noches. Quería preguntarte una cosa: Estoy pensando en comprarme un celular de 1.500.000 pero no sé si me alcance, ¿tú qué opinas?'], { si: [/celular/i, /1\.500\.000/], no: NO }],
  [['Buenas, disculpa la molestia, ¿me podrías decir cuánto me queda disponible este mes? Gracias'], { si: [QUEDA], no: NO }],
  [['Finti necesito tu ayuda porque siento que la plata no me rinde y no sé en qué se me está yendo'], { si: [PLATA], no: NO }],
  // Indirectas y negaciones
  [['no sé cuánto me queda'], { si: [QUEDA], no: NO }],
  [['no me acuerdo cuánto debo'], { si: [DEUDA], no: NO }],
  [['¿ya pagué el arriendo?'], { si: [/Arriendo/i, /pagad|pagaste|ya/i], no: NO }],
  [['¿se me olvidó pagar algo?'], { si: [/Internet|venc/i], no: NO }],
  // Consejo
  [['¿Cómo salgo más rápido de las deudas?'], { si: [/avalancha|bola de nieve|abon/i], no: NO }],
  [['¿Qué hago primero, ahorrar o pagar deudas?'], { si: [/deuda|tarjeta/i, /ahorr|emergencia/i], no: NO }],
  [['¿En qué puedo recortar?'], { si: [/salidas|ocio|recort|gustos/i, PLATA], no: NO }],
  [['¿Vale la pena meter la plata en un CDT?'], { si: [/CDT/i], no: NO }],
  [['¿Qué hago con la prima?'], { si: [/prima/i], no: NO }],
];
function casosExamen3() { return EXAMEN3.map(([d, e]) => ({ g: 'examen3', d, e })); }
module.exports = { casosExamen3 };
