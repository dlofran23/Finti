// Frases nuevas para Pregúntale (13 de diciembre de 2026), escritas aparte de la primera batería y medidas ANTES de
// corregir nada, para saber cuánto entiende la app de frases que nunca vio. Son propias, a partir de cómo se habla de
// plata en Colombia (jerga de Bogotá, Antioquia, la Costa, el Valle y los Santanderes; chat; errores de dedo).
// Cada una: [frase o conversación, lo que la respuesta debe decir, lo que nunca debe decir].

const PLATA = /\$\s?\d/;
const NO_ENTENDI = /no la entendí|Todavía estoy aprendiendo|Quisiste preguntar/i;
const T = {
  saldo: [/te queda|te quedan|quedas|disponible|tienes|saldo|Hoy puedes|sobr/i, PLATA],
  gasto: [/llevas|gastaste|gastado|gasto|se te (va|fue)|se va|se te están yendo|se te va|No encontré gastos/i],
  hoy: [/Hoy puedes gastar|Por hoy/, PLATA],
  pagos: [/pag|vence|vencid/i],
  deudas: [/deud|debes|tarjeta|crédito|cuota|préstamo|interés|intereses|plazo/i],
  cierre: [/cierr|fin de mes|terminar|termina|al final|quincena|alcanz|ritmo/i, PLATA],
  ahorro: [/ahorr|aparta|meta|colchón|fondo/i],
  metas: [/meta|llevas|Fondo|Viaje/i],
  glosario: [/\b(es|son|significa|cubre)\b/i],
  alcanza: [/alcanza|puedes|te quedar|quedarías|no te da|ajustad|te faltar|Justo/i, PLATA],
  precio: [/¿(Cuánto|Y cuánto) (cuesta|vale|sale|cuestan|valen)/],
  anota: [/Lo anoto|Te abro/],
  saludo: [/Hola|Buen|Qué más|Bien/i],
  gracias: [/nada|gusto|servir|orden|disfrut|Para eso/i],
  animo: [/entiendo|calma|tranquil|paso|Respira|juntos|acompaño/i],
  app: [/toca|abre|Ve a|botón|pantalla|menú|Metas|Premium|presupuesto|en \b/i],
};
const NUEVAS = [
  // Lo que queda
  ['¿Cuánto billete me queda?', 'saldo'], ['¿Con cuánto quedo este mes?', 'saldo'], ['¿Qué tanto me queda del sueldo?', 'saldo'],
  ['¿Cómo estoy de plata?', 'saldo'], ['¿Tengo plata?', 'saldo'], ['¿Cuánto tengo disponible?', 'saldo'], ['¿Me queda algo?', 'saldo'],
  ['cuanta lana me queda', 'saldo'], ['cuanto me qeda', 'saldo'], ['¿Qué me sobra este mes?', 'saldo'], ['¿Cuánta platica me queda?', 'saldo'],
  ['¿Cuánto me queda pa la quincena?', 'saldo'], ['¿Cómo ando de billete?', 'saldo'], ['¿Cuánto me resta?', 'saldo'], ['plata disponible', 'saldo'],
  ['cuanto tngo', 'saldo'], ['¿Me queda billete pa salir?', 'saldo'], ['¿Cuánto me sobró del mes pasado?', 'saldo'],
  // Hoy
  ['¿Cuánto me puedo gastar hoy?', 'hoy'], ['¿Qué tanto puedo gastar hoy?', 'hoy'], ['¿Hoy cuánto puedo gastar?', 'hoy'], ['¿Cuánto tengo pa gastar hoy?', 'hoy'],
  ['¿Cuánto me toca por día?', 'hoy'], ['¿Cuánto puedo gastar al día?', 'hoy'], ['presupuesto de hoy', 'hoy'], ['¿Cuánto puedo gastar diario?', 'hoy'],
  // Gastos
  ['¿En qué se me está yendo la plata?', 'gasto'], ['¿En qué me gasto todo?', 'gasto'], ['¿Cuánto me he gastado este mes?', 'gasto'],
  ['¿Cuánto llevo gastado?', 'gasto'], ['¿Qué tanto he gastado en comida?', 'gasto'], ['¿Cuánto me he gastado en mercado?', 'gasto'],
  ['¿Cuánto se me va en transporte?', 'gasto'], ['¿Cuánto gasté en pasajes?', 'gasto'], ['¿Cuánto he metido en gasolina?', 'gasto'],
  ['¿Cuánto gasté ayer?', 'gasto'], ['¿Cuánto gasté esta semana?', 'gasto'], ['¿Cuál fue mi gasto más grande?', 'gasto'],
  ['¿Qué fue lo más caro que compré?', 'gasto'], ['¿Cuánto se me va en polas?', 'gasto'], ['¿Cuánto me gasto en salir?', 'gasto'],
  ['¿Cuánto llevo en rumba?', 'gasto'], ['¿Cuánto pago de servicios?', 'gasto'], ['¿Cuánto gasto en arriendo?', 'gasto'],
  ['¿Cuánto me sale el mercado al mes?', 'gasto'], ['¿Cuánto llevo en ropa?', 'gasto'], ['¿Por qué no me rinde la plata?', 'gasto'],
  ['¿Dónde estoy botando la plata?', 'gasto'], ['¿En qué gasto más?', 'gasto'], ['¿Gasté más que el mes pasado?', 'gasto'],
  ['gastos de este mes', 'gasto'], ['cuanto e gastado', 'gasto'], ['¿Cuánto me he gastado en domicilios?', 'gasto'],
  // Pagos
  ['¿Qué cuentas tengo pendientes?', 'pagos'], ['¿Qué me toca pagar esta semana?', 'pagos'], ['¿Qué se vence pronto?', 'pagos'],
  ['¿Tengo algo atrasado?', 'pagos'], ['¿Cuándo pago el arriendo?', 'pagos'], ['¿Ya pagué la luz?', 'pagos'], ['¿Qué recibos me faltan?', 'pagos'],
  ['¿Qué me falta por pagar?', 'pagos'], ['¿Tengo pagos vencidos?', 'pagos'], ['pagos pendientes', 'pagos'], ['¿Qué debo pagar hoy?', 'pagos'],
  ['¿Cuánto es lo del internet?', 'pagos'],
  // Deudas
  ['¿Cuánto debo en total?', 'deudas'], ['¿Cuánto le debo a la tarjeta?', 'deudas'], ['¿Qué deuda pago primero?', 'deudas'],
  ['¿Cuándo salgo de deudas?', 'deudas'], ['Estoy ahogado con la tarjeta', 'deudas'], ['¿Me conviene abonarle más a la tarjeta?', 'deudas'],
  ['¿Vale la pena sacar un crédito?', 'deudas'], ['¿Es buena idea un préstamo?', 'deudas'], ['¿Cuánto pago de intereses?', 'deudas'],
  ['¿A cuántas cuotas difiero?', 'deudas'], ['tengo muchas deudas', 'deudas'], ['¿Cómo salgo de las deudas?', 'deudas'],
  ['¿Me endeudo para comprar la moto?', 'deudas'], ['mis deudas', 'deudas'],
  // Cierre del mes
  ['¿Cómo voy a terminar el mes?', 'cierre'], ['¿Voy a llegar a fin de mes?', 'cierre'], ['¿Llego a la quincena?', 'cierre'],
  ['¿Me va a alcanzar hasta el 30?', 'cierre'], ['¿Cómo pinta el mes?', 'cierre'], ['¿Cómo voy este mes?', 'cierre'], ['¿Voy bien?', 'cierre'],
  ['¿Cómo cierro diciembre?', 'cierre'], ['¿Voy a quedar en rojo?', 'cierre'], ['¿Me alcanza la plata hasta fin de mes?', 'cierre'],
  // Ahorro y metas
  ['¿Cuánto llevo ahorrado?', 'metas'], ['¿Cuánto debería ahorrar?', 'ahorro'], ['¿Cuándo completo el viaje?', 'metas'],
  ['Quiero juntar 2 palos para la moto', 'ahorro'], ['¿Cómo armo un fondo de emergencia?', 'ahorro'], ['¿Qué hago con la prima?', 'ahorro'],
  ['¿Debería invertir?', 'ahorro'], ['quiero ahorrar', 'ahorro'], ['¿Cómo ahorro si gano poquito?', 'ahorro'], ['tips para ahorrar', 'ahorro'],
  ['¿Cuánto me falta para la meta?', 'metas'], ['¿Voy bien con el ahorro?', 'ahorro'], ['¿Cómo hago para ahorrar más?', 'ahorro'],
  // Glosario
  ['¿Qué es el 4x1000?', 'glosario'], ['¿Qué son las cesantías?', 'glosario'], ['¿Qué es la tasa efectiva anual?', 'glosario'],
  ['¿Qué es un CDT?', 'glosario'], ['¿Qué es Datacrédito?', 'glosario'], ['¿Qué es el interés compuesto?', 'glosario'],
  ['¿Qué es un gasto hormiga?', 'glosario'], ['¿Qué es la prima?', 'glosario'], ['¿Qué es un fondo de emergencia?', 'glosario'],
  // Comprar
  ['¿Me alcanza pa unos tenis de 200 lucas?', 'alcanza'], ['¿Puedo comprar un celular de 1.5 palos?', 'alcanza'],
  ['¿Le hago a un viaje de 3 millones?', 'alcanza'], ['¿Me compro el iPhone?', 'precio'], ['¿Puedo pedir un domicilio de 30 mil?', 'alcanza'],
  ['¿Me alcanza para salir el fin de semana?', 'precio'], ['¿Puedo irme de rumba con 100 mil?', 'alcanza'], ['me quiero dar un gustico', 'precio'],
  ['¿Será que me compro una nevera?', 'precio'], ['quiero cambiar de celular', 'precio'], ['¿Puedo gastar 80 mil en un regalo?', 'alcanza'],
  ['¿Me alcanza para el SOAT?', 'precio'], ['¿Me da para unas polas?', 'precio'],
  // Contar un gasto o un ingreso
  ['Me gasté 20 mil en almuerzo', 'anota'], ['Compré mercado por 180 mil', 'anota'], ['Eché gasolina 50 mil', 'anota'], ['Pagué 12 mil de taxi', 'anota'],
  ['Ayer me tomé unas polas, 40 lucas', 'anota'], ['Me cayó la quincena', 'anota'], ['Me consignaron 2 palos', 'anota'],
  ['Me entraron 300 mil de un trabajo', 'anota'], ['Gané 100 lucas vendiendo ropa', 'anota'], ['almuerzo 15 mil', 'anota'], ['taxi 12000', 'anota'],
  ['Le di 50 mil a mi mamá', 'anota'], ['Me pagaron las cesantías', 'anota'], ['Tanqueé el carro, 120 mil', 'anota'],
  // Saludos y cómo se siente
  ['hola', 'saludo'], ['buenas noches', 'saludo'], ['qué más pues', 'saludo'], ['quiubo pues', 'saludo'], ['buenos días finti', 'saludo'],
  ['gracias mi rey', 'gracias'], ['mil gracias', 'gracias'], ['muy amable', 'gracias'], ['listo gracias', 'gracias'],
  ['me siento mal con mi plata', 'animo'], ['estoy estresado por la plata', 'animo'], ['no sé qué hacer con mi plata', 'animo'],
  ['estoy en la olla', 'animo'], ['estoy en la inmunda', 'animo'], ['voy en rojo', 'cierre'], ['la plata no me alcanza para nada', 'animo'],
  ['estoy sin un peso', 'animo'], ['no tengo ni pa los pasajes', 'animo'], ['me tienen azotado las deudas', 'animo'],
  // Usar la app
  ['¿Cómo creo una meta?', 'app'], ['¿Cómo agrego un gasto?', 'app'], ['¿Cómo borro un gasto?', 'app'], ['¿Qué es Premium?', 'app'],
  ['¿Cuánto cuesta Premium?', 'app'],
];
// Lo que no es de plata: Responde con calma, sin inventar cifras
const FUERA = ['¿Quién ganó el partido?', '¿Va a llover hoy?', 'cuéntame un chiste', '¿Cuál es la capital de Francia?', 'asdfgh', 'jajaja'];

function casosNuevos() {
  const out = NUEVAS.map(([f, tipo]) => ({ g: 'nuevas: ' + tipo, d: Array.isArray(f) ? f : [f], e: { si: T[tipo], no: [NO_ENTENDI] } }));
  FUERA.forEach((f) => out.push({ g: 'nuevas: fuera de tema', d: [f], e: { si: [], no: [PLATA] } }));
  return out;
}
module.exports = { casosNuevos, T, NO_ENTENDI, PLATA };
