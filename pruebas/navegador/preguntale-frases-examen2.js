// Segundo examen de Pregúntale (14 de diciembre de 2026), escrito antes de tocar nada y medido una vez antes de corregir:
// Conversaciones de varios pasos (seguir el hilo), fechas como las dice la gente ("antier", "la otra semana", "en la
// quincena"), negaciones ("no gasté nada hoy"), comparaciones ("¿gasto más que antes?"), números en palabras y "¿y si…?".
// Cada caso: [conversación, { si: [lo que la última respuesta debe decir], no: [lo que nunca debe decir] }].
const { NO_ENTENDI, PLATA } = require('./preguntale-frases-nuevas.js');
const NO = [NO_ENTENDI];
const EXAMEN2 = [
  // Seguir el hilo
  [['¿Cuánto gasté en comida?', '¿y en transporte?'], { si: [/transporte/i, PLATA], no: NO }],
  [['¿Cuánto gasté en comida?', '¿y el mes pasado?'], { si: [/noviembre|mes pasado/i, PLATA], no: NO }],
  [['¿Cuánto debo?', '¿y cuál pago primero?'], { si: [/primero|Tarjeta/i], no: NO }],
  [['¿Me alcanza para unos tenis?', '200 mil'], { si: [/tenis/i, /200\.000/], no: NO }],
  [['¿Me alcanza para unos tenis?', 'como 200 lucas'], { si: [/tenis/i, /200\.000/], no: NO }],
  [['quiero comprarme un celular', 'no sé, como un palo'], { si: [/celular/i, /1\.000\.000/], no: NO }],
  [['quiero comprarme un celular', 'mejor no'], { si: [/(bien|listo|buena|decisión|después|cuando quieras)/i], no: [NO_ENTENDI, /¿Cuánto cuesta/] }],
  [['¿Cuánto puedo gastar hoy?', '¿y el fin de semana?'], { si: [PLATA], no: NO }],
  [['¿Cuánto puedo gastar hoy?', '¿por qué tan poquito?'], { si: [/(porque|ya|gast|planead|se pas|queda)/i], no: NO }],
  [['¿Cómo cierro el mes?', '¿y qué hago?'], { si: [/(baja|ajust|recort|gustos|paso|plan|menos)/i], no: NO }],
  [['¿En qué gasto más?', '¿y cómo lo bajo?'], { si: [/(baja|ajust|recort|menos|plan)/i], no: NO }],
  [['¿Cuánto tengo ahorrado?', '¿y eso es bueno?'], { si: [/(%|bien|meta|colchón|ahorr)/i], no: NO }],
  [['¿Qué tengo que pagar?', 'ya pagué el internet'], { si: [/Internet/i, /(abro|Pagar|anot)/i], no: NO }],
  // Fechas dichas como la gente
  [['¿Cuánto gasté antier?'], { si: [/(antier|anteayer|\d+ de diciembre|No encontré)/i], no: NO }],
  [['¿Cuánto gasté la semana pasada?'], { si: [/semana pasada/i], no: NO }],
  [['¿Cuánto llevo esta semana?'], { si: [/semana/i], no: NO }],
  [['¿Cuánto gasté en noviembre?'], { si: [/noviembre/i, PLATA], no: NO }],
  [['¿Cuánto gasté el mes antepasado?'], { si: [/octubre|no tengo datos/i], no: NO }],
  [['¿Qué me toca pagar en la quincena?'], { si: [/pag/i], no: NO }],
  [['¿Qué tengo que pagar antes del 20?'], { si: [/pag/i], no: NO }],
  [['¿Cuánto gasté este fin de semana?'], { si: [/(fin de semana|sábado|domingo|No encontré|gast)/i], no: NO }],
  [['¿Cuánto me queda para lo que resta del mes?'], { si: [/(te queda|te quedan)/i, PLATA], no: NO }],
  [['¿Cuántos días faltan para la quincena?'], { si: [/(días|quincena|el 15)/i], no: NO }],
  // Negaciones
  [['hoy no gasté nada'], { si: [/(bien|bueno|genial|excelente|perfecto|anoto|cero|nada)/i], no: [NO_ENTENDI, /Lo anoto: hoy no/] }],
  [['no me han pagado'], { si: [/(pag|entr|ingres|falta)/i], no: NO }],
  [['no tengo deudas'], { si: [/(deud|bien|genial|tarjeta|crédito|Debes)/i], no: NO }],
  [['todavía no pago el arriendo'], { si: [/Arriendo/i], no: NO }],
  [['no quiero gastar más este mes'], { si: [/(hoy|día|gust|ajust|bien|plan|queda)/i], no: NO }],
  // Comparaciones
  [['¿Gasto más que antes?'], { si: [/(mes pasado|noviembre|antes|igual|más|menos)/i], no: NO }],
  [['¿Estoy gastando más que el mes pasado?'], { si: [/(mes pasado|noviembre)/i], no: NO }],
  [['¿Este mes voy mejor o peor?'], { si: [/(mejor|peor|igual|mes pasado|noviembre)/i], no: NO }],
  [['¿En qué gasté más que el mes pasado?'], { si: [/(subió|más|noviembre|mes pasado)/i], no: NO }],
  [['¿Qué categoría se pasó?'], { si: [/(pas|encima|plan)/i], no: NO }],
  // Números en palabras y montos raros
  [['¿Me alcanza para algo de doscientos mil?'], { si: [/200\.000/], no: NO }],
  [['¿Puedo gastar cincuenta lucas hoy?'], { si: [/50\.000/], no: NO }],
  [['quiero ahorrar un millón para marzo'], { si: [/1\.000\.000/, /marzo/i], no: NO }],
  [['¿Cuánto es el 10 % de mi sueldo?'], { si: [/(10 %|360\.000|\$)/], no: NO }],
  [['me gasté veinte mil en un almuerzo'], { si: [/Lo anoto/], no: NO }],
  [['compré un mercado de ciento ochenta mil'], { si: [/Lo anoto/], no: NO }],
  // ¿Y si…?
  [['¿y si dejo de pedir domicilios?'], { si: [/(ahorr|al mes|al año|\$)/i], no: NO }],
  [['¿y si me gano 500 mil más?'], { si: [/(500\.000|\$)/], no: NO }],
  [['¿qué pasa si no pago la tarjeta?'], { si: [/(interes|mora|report|Datacrédito|recargo)/i], no: NO }],
  [['¿y si pago solo el mínimo?'], { si: [/(mínimo|interes|meses|más)/i], no: NO }],
  // Mezclas raras pero reales
  [['necesito plata urgente'], { si: [/(calma|entiendo|queda|fondo|colchón|préstamo|opciones|\$)/i], no: NO }],
  [['me robaron la billetera'], { si: [/(siento|lamento|bloque|banco|calma|anot)/i], no: NO }],
  [['me quedé sin trabajo'], { si: [/(siento|lamento|calma|colchón|fondo|gastos|necesario|meses)/i], no: NO }],
  [['me subieron el sueldo'], { si: [/(felicit|bien|genial|ahorr|ingres)/i], no: NO }],
  [['voy a tener un bebé'], { si: [/(felicit|ahorr|fondo|gastos|plan)/i], no: NO }],
  [['me voy de viaje en enero'], { si: [/(viaje|meta|ahorr|enero)/i], no: NO }],
  // Coherencia: Las cifras de una respuesta no chocan con las de otra
  [['¿Cuánta plata tengo en mis cuentas?'], { si: [/No todo es para gastar/, /te quedan \$/], no: NO }],
  [['¿Cuánto llevo gastado este mes?'], { si: [/de lo que planeaste gastar|Te pasaste|Llegaste justo/], no: NO }],
  [['¿Puedo gastar 50 mil hoy?'], { si: [/50\.000/], no: [NO_ENTENDI, /para hoy de/] }],
];
function casosExamen2() { return EXAMEN2.map(([d, e]) => ({ g: 'examen2', d, e })); }
module.exports = { casosExamen2 };
