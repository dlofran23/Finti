// Séptimo examen de Pregúntale (24 de diciembre de 2026): Lo que la gente pregunta de su plata en el día a día. El dueño
// pidió seguir mejorando Pregúntale; con 65 frases nuevas salieron mal unas 30: Un día puntual, la tarjeta (corte y deuda),
// enero y lo de cada año, el arriendo frente a lo que entra, metas por nombre, el ahorro del año, seguimientos de una
// categoría ("¿eso es mucho?", "¿y al día?", "dame más detalle") y plata que va a llegar. Las frases con otras palabras
// (la segunda mitad de cada grupo) son nuevas para el motor: Miden que entienda la idea y no solo la frase.
// Cada caso: [conversación, { si: [lo que la última respuesta debe decir], no: [lo que nunca debe decir] }].
const { NO_ENTENDI } = require('./preguntale-frases-nuevas.js');
const FUERA = /Crea tu cuenta|Puedes preguntarme cosas como estas/i;
const ANOTA = /Lo anoto|Cuéntame un gasto/;
const NO = [NO_ENTENDI, FUERA, ANOTA];
const EXAMEN7 = [
  // 1. Un día puntual
  [['cuánto gasté el 6 de diciembre'], { si: [/El 6 de diciembre gastaste \$ 38\.000 en Rappi hamburguesa/], no: NO }],
  [['qué gasté el 10 de diciembre'], { si: [/El 10 de diciembre gastaste \$ 27\.000/], no: NO }],
  [['el 8 de diciembre en que gaste'], { si: [/No tengo gastos anotados el 8 de diciembre/], no: NO }],
  // 2. La tarjeta de crédito
  [['cuándo es el corte de mi tarjeta'], { si: [/día de corte/, /Cuentas/], no: [/Lo que tienes por pagar/, ...NO] }],
  [['cuál es la fecha de corte de la tarjeta'], { si: [/día de corte/], no: NO }],
  [['cuanto debo en la tarjeta'], { si: [/\$ 3\.500\.000/, /\$ 1\.200\.000 usados de \$ 5\.000\.000/, /no coinciden/], no: [/Crédito de libre inversión/, ...NO] }],
  [['cuanto le debo a la tarjeta'], { si: [/Tarjeta de crédito va en \$ 3\.500\.000/, /intereses/], no: NO }],
  [['cuanto pague de intereses este mes'], { si: [/\$ 206\.000 de intereses/, /Crédito de libre inversión/], no: NO }],
  [['cuanto me cobra el banco'], { si: [/4x1000/, /Intereses de tus deudas/, /cuota de manejo/i], no: NO }],
  [['cuanto me cobran los bancos'], { si: [/4x1000/], no: NO }],
  // 3. Enero y lo de cada año
  [['cómo me preparo para enero'], { si: [/Enero pesa/, /Arriendo: \$ 1\.100\.000 \(el 5\)/, /cesantías/], no: NO }],
  [['qué gastos vienen en enero'], { si: [/Son unos \$ 1\.625\.000/], no: NO }],
  [['qué pagos tengo en enero'], { si: [/Enero pesa/], no: NO }],
  [['como llego a enero sin plata'], { si: [/Aparta desde diciembre/], no: NO }],
  [['cuánto necesito para el soat'], { si: [/SOAT/, /Cada año/], no: [/transporte/, ...NO] }],
  [['cuando vence el soat'], { si: [/SOAT/], no: NO }],
  // 4. Gustos sin culpa
  [['no quiero ahorrar, quiero disfrutar'], { si: [/Disfrutar también es parte del plan/, /\$ 625\.000 para gustos/], no: NO }],
  [['es malo gastar en salir'], { si: [/No es malo/, /te pasaste \$ 49\.000/], no: NO }],
  [['es malo darme gustos?'], { si: [/Disfrutar también/], no: NO }],
  // 5. Ahorro del año, fijos y arriendo
  [['cuánto he ahorrado este año'], { si: [/En 2026 llevas \$ 1\.426\.000 ahorrados en 2 meses anotados/], no: [/mess/, ...NO] }],
  [['cuánto llevo ahorrado en el año'], { si: [/ahorrados en 2 meses/], no: NO }],
  [['cual es mi gasto fijo mas grande'], { si: [/Tu gasto fijo más grande es Arriendo/, /Suman \$ 2\.216\.000/], no: NO }],
  [['cuales son mis gastos fijos'], { si: [/de mayor a menor/], no: NO }],
  [['el arriendo es mucho para lo que gano?'], { si: [/32 %/, /30 %/, /\$ 1\.035\.000/], no: NO }],
  [['mi arriendo es muy caro?'], { si: [/Es alto/], no: NO }],
  [['cuanto deberia pagar de arriendo'], { si: [/hasta unos \$ 1\.035\.000 al mes/, /Hoy pagas \$ 1\.100\.000/], no: NO }],
  [['qué porcentaje de mi plata se va en vivienda'], { si: [/Vivienda se lleva el 32 %/], no: NO }],
  [['que porcentaje se me va en comida'], { si: [/Alimentación se lleva el 18 %/], no: NO }],
  [['cuanto me queda despues del arriendo'], { si: [/\$ 313\.000/], no: NO }],
  [['me fue bien en noviembre?'], { si: [/El mes pasado en pocas palabras/], no: NO }],
  // 6. Lo que menos pesa y una categoría por dentro
  [['en qué gasté menos'], { si: [/Donde menos has gastado/, /Otros: \$ 30\.000/], no: [/Vivienda/, ...NO] }],
  [['en qué gasto menos'], { si: [/Donde menos/], no: NO }],
  [['¿En qué gasté en salidas este mes?'], { si: [/Salidas y restaurantes: \$ 265\.000/, /Rappi hamburguesa \(6 de diciembre\)/], no: [/Vivienda/, ...NO] }],
  [['muéstrame el detalle de transporte'], { si: [/En transporte llevas \$ 205\.000/], no: NO }],
  // 7. Seguimientos de una categoría
  [['¿Cuánto gasto en comida?', '¿eso es mucho?'], { si: [/ya casi llegas a lo planeado en alimentación/, /Te quedan \$ 38\.000/], no: NO }],
  [['¿Cuánto gasto en transporte?', '¿y eso es normal?'], { si: [/Un poco sí: Transporte/, /Te pasaste \$ 25\.000/], no: NO }],
  [['¿Cuánto gasto en comida?', '¿cuánto es eso al año?'], { si: [/alimentación te cuesta unos \$ 650\.000 al mes y \$ 7\.800\.000 al año/], no: NO }],
  [['¿Cuánto gasto en transporte?', 'al año'], { si: [/\$ 2\.460\.000 al año/], no: NO }],
  [['¿Cuánto gasto en salidas?', '¿y al día?'], { si: [/\$ 25\.300 al día en salidas/, /Ya usaste lo planeado/], no: NO }],
  [['¿Cuánto gasto en salidas?', 'dame más detalle'], { si: [/Domicilios: \$ 64\.000 de \$ 80\.000/], no: NO }],
  [['¿En qué gasto más?', '¿y después?'], { si: [/Después de esas siguen/, /Transporte: \$ 205\.000/], no: NO }],
  [['¿En qué gasto más?', '¿y las demás?'], { si: [/Después de esas siguen/], no: NO }],
  [['estoy gastando mucho en regalos'], { si: [/Compras personales/, /Frente a tu plan/], no: [/el mes pasado gastaste \$ 40\.000 en total/, ...NO] }],
  [['me estoy gastando mucho en domicilios'], { si: [/Un poco sí/], no: NO }],
  // 8. Mañana, planes con fecha, carro y presupuesto
  [['cuanto puedo gastar mañana'], { si: [/mañana tendrías unos \$ 6\.000/], no: NO }],
  [['cuánto podré gastar mañana'], { si: [/mañana/], no: NO }],
  [['me alcanza para un viaje de 2 millones en junio'], { si: [/\$ 334\.000 al mes durante 6 meses/], no: [/este mes no te alcanza/i, ...NO] }],
  [['me alcanza para un celular de 1 millón en marzo'], { si: [/durante 3 meses/], no: NO }],
  [['quiero comprar un carro'], { si: [/Comprarlo/, /¿Cuánto cuesta más o menos el carro/], no: NO }],
  [['quiero comprarme una moto'], { si: [/Comprarla/, /Tenerla/], no: [/Comprarlo/, ...NO] }],
  [['cómo hago un presupuesto'], { si: [/darle un destino a cada peso/, /Tu ahorro/], no: NO }],
  [['como armo un presupuesto'], { si: [/cuatro pasos/], no: NO }],
  [['cumplo la regla 50 30 20?'], { si: [/Este mes vas así: Necesario 66 %/], no: NO }],
  [['estoy cumpliendo la regla 50 30 20?'], { si: [/Este mes vas así/], no: NO }],
  // 9. Metas por nombre
  [['me puedo ir de vacaciones?'], { si: [/Viaje de vacaciones/, /Es mucho para tan poco tiempo/], no: NO }],
  [['puedo viajar en vacaciones?'], { si: [/Tu meta te dice cuándo/], no: NO }],
  [['cuándo llego a mi meta del viaje'], { si: [/Viaje de vacaciones: Llevas \$ 300\.000 de \$ 2\.500\.000/], no: [/Fondo de emergencia/, ...NO] }],
  [['como va mi meta del fondo de emergencia'], { si: [/Fondo de emergencia: Llevas \$ 1\.200\.000/], no: [/Viaje/, ...NO] }],
  [['cuál meta va más atrasada'], { si: [/La que más te pide es Viaje de vacaciones/], no: NO }],
  [['cual de mis metas va peor'], { si: [/Viaje de vacaciones/], no: NO }],
  [['ahorra por mi'], { si: [/No puedo mover tu plata/, /\$ 345\.000 al mes/], no: NO }],
  [['guardame la plata'], { si: [/transferencia automática/], no: NO }],
  // 10. Plata que llega
  [['cuánto me va a llegar de prima'], { si: [/tu prima de diciembre es de unos \$ 1\.800\.000/], no: NO }],
  [['de cuanto me sale la prima'], { si: [/prima de diciembre/], no: NO }],
  [['voy a recibir 2 millones el 30'], { si: [/Te van a llegar \$ 2\.000\.000 el 30/, /repartirla/], no: NO }],
  [['me van a consignar 800 mil'], { si: [/Te van a llegar \$ 800\.000/], no: NO }],
  [['cuanto gane el mes pasado'], { si: [/El mes pasado te entraron \$ 3\.450\.000/, /Fueron \$ 150\.000 menos/], no: [/te han entrado/, /Te faltan/] }],
  [['gane menos que el mes pasado?'], { si: [/el mes pasado te entraron \$ 3\.450\.000/, /Vas igual/], no: [/gastaste/, ...NO] }],
  [['recibí más que el mes pasado?'], { si: [/te han entrado/], no: NO }],
  [['gasté más en regalos que el mes pasado?'], { si: [/el mes pasado gastaste \$ 40\.000\./], no: [/en total/, ...NO] }],
  [['comparado con el mes pasado como voy en comida'], { si: [/\$ 612\.000 en alimentación/], no: [/\$ 3\.137\.000/, ...NO] }],
  // Lo que ya funcionaba sigue igual
  [['¿Cuánto gasto en comida?', '¿y en noviembre?'], { si: [/En noviembre de 2026 gastaste \$ 612\.000 en alimentación/], no: NO }],
  [['cuánto llevo en regalos'], { si: [/\$ 40\.000 en compras personales/], no: NO }],
  [['¿cuánto puedo gastar hoy?'], { si: [/Hoy puedes gastar/], no: NO }],
];
function casosExamen7() { return EXAMEN7.map(([d, e]) => ({ g: 'examen7', d, e })); }
module.exports = { casosExamen7 };
