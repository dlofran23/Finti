// Cuarto examen de Pregúntale (18 de diciembre de 2026): Frases largas, como la gente le escribe a un amigo. El dueño pidió
// que la persona pueda expresarse con frases largas y que Finti la entienda, piense y responda. Escrito antes de tocar
// nada y medido una vez antes de corregir. Cada frase trae algo de contexto (cómo se siente, qué le pasó, para qué) y
// una pregunta. La respuesta debe ir a lo que pide, con sus números, y nunca irse por otro lado (crear cuenta, ayuda).
// Datos: Los de ejemplo, como en las otras baterías.
// Cada caso: [conversación, { si: [lo que la última respuesta debe decir], no: [lo que nunca debe decir] }].
const { NO_ENTENDI, PLATA } = require('./preguntale-frases-nuevas.js');
const FUERA = /Crea tu cuenta|Puedes preguntarme cosas como estas|Respondo con tus números, aquí en tu dispositivo/i;
const NO = [NO_ENTENDI, FUERA];
const EXAMEN4 = [
  // Se siente apretado o preocupado
  [['hola finti la verdad es que este mes me siento muy apretado porque me pagaron tarde y ya casi no me queda plata, que hago'], { si: [/entiendo|calma/i, PLATA], no: NO }],
  [['siento que cada vez que me pagan la plata se me desaparece en tres dias y despues paso el resto de la quincena sufriendo'], { si: [/te pagan|día de pago|apenas te paguen|aparta/i, PLATA], no: NO }],
  [['me gustaria saber en que se me esta yendo la plata porque siento que gano bien pero nunca me alcanza para nada'], { si: [/vivienda|arriendo|alimentación/i, PLATA], no: NO }],
  [['estoy muy estresado con la plata, no se por donde empezar a organizarme, me ayudas'], { si: [/entiendo|calma|paso a paso|empecemos/i], no: NO }],
  [['voy bien o voy mal este mes comparado con el mes pasado, porque siento que gaste mas pero no estoy seguro'], { si: [/mes pasado|noviembre|anterior/i], no: NO }],
  [['no entiendo bien lo de la salud financiera y el cierre estimado, me lo explicas mas facil'], { si: [/puntaje|salud financiera/i, /cierr/i], no: NO }],
  // Deudas
  [['estoy preocupado porque debo mucho en la tarjeta de credito y cada mes pago la cuota pero la deuda no baja, como hago para salir de eso'], { si: [/Tarjeta/i, /interes|28/i, /ab[oó]n/i], no: [NO_ENTENDI, FUERA, /En Metas, en "Plan para salir de deudas"/] }],
  [['me ofrecieron un credito de libre inversion para pagar la tarjeta, me conviene o es peor'], { si: [/tasa/i, /28/], no: [NO_ENTENDI, FUERA, /Invertir sí vale la pena/] }],
  [['tengo un millon de pesos ahorrado y no se si meterlo en un cdt o pagar la deuda de la tarjeta que me cobra mucho interes'], { si: [/Tarjeta/i, /CDT/i], no: NO }],
  [['quiero dejar de usar la tarjeta de credito pero me da miedo quedarme sin nada para una emergencia'], { si: [/colchón|emergencia|imprevistos/i, PLATA], no: NO }],
  [['cada mes pago intereses y siento que es plata perdida, cuanto es lo que estoy botando en intereses'], { si: [/interes/i, PLATA], no: NO }],
  [['si le meto cien mil pesos mas cada mes a las deudas en cuanto tiempo quedo libre'], { si: [/meses|20\d\d/, /antes|libre|sales/i], no: NO }],
  // Algo inesperado o un cambio
  [['mi mama se enfermo y tuve que pagar unos examenes que no tenia presupuestados, como reorganizo el mes para que me alcance'], { si: [/imprevist|inesperad|lo siento|mejore/i, PLATA], no: NO }],
  [['me subieron el arriendo cien mil pesos y no se de donde sacarlos, que me recomiendas recortar'], { si: [/100\.000/, /salidas|ocio|recort/i], no: [NO_ENTENDI, FUERA, /Lo anoto/] }],
  [['se me daño el celular y me toca comprar otro de como un millon, de donde saco esa plata sin endeudarme'], { si: [/1\.000\.000/, /colchón|ahorr|apart|meses/i], no: NO }],
  [['me quede sin trabajo hace dos semanas y quiero saber cuanto tiempo puedo aguantar con lo que tengo ahorrado'], { si: [/necesario|colchón|meses|días/i, PLATA], no: NO }],
  [['me van a subir el sueldo a cuatro millones el otro mes, que hago con esa plata extra para no gastarmela'], { si: [/4\.000\.000|aumento|extra|de más/i, /ahorr|deuda|abon/i], no: NO }],
  [['le preste plata a mi hermano y no me ha pagado, como lo anoto para no perder la cuenta'], { si: [/le prest|te deben|anot/i], no: NO }],
  // Metas
  [['quiero empezar a ahorrar para irme de viaje a cartagena en junio con mi novia pero no se cuanto tendria que guardar cada quincena'], { si: [/viaje|cuánto cuesta|cuesta/i], no: [NO_ENTENDI, FUERA, /Hasta la próxima quincena/] }],
  [['quiero ahorrar dos millones para un viaje en junio, cuanto tendria que guardar cada quincena'], { si: [/2\.000\.000/, /quincena/i, PLATA], no: NO }],
  [['quiero comprarme un carro el proximo año pero no se si me alcanza con lo que gano, me puedes ayudar a pensarlo'], { si: [/carro/i, /cuánto|cuesta|apart|meses/i], no: NO }],
  [['mi pareja y yo queremos irnos a vivir juntos y necesito saber cuanto nos costaria al mes y si con mi sueldo me alcanza'], { si: [/vivienda|arriendo|necesario|al mes/i, PLATA], no: NO }],
  [['la prima de diciembre me llega la otra semana y quiero usarla bien, no gastarmela toda en regalos como siempre'], { si: [/prima/i, /abon|ahorr|apart/i], no: NO }],
  [['me gustaria tener un fondo de emergencia pero nunca me sobra nada a fin de mes, como empiezo'], { si: [/colchón|emergencia/i, PLATA], no: NO }],
  [['quisiera saber cuanto me falta para completar la meta del viaje y si voy a llegar a tiempo'], { si: [/Viaje/i, PLATA], no: NO }],
  // Gastos
  [['este mes gaste demasiado en domicilios y salidas con amigos y ya me di cuenta, como puedo bajarle sin dejar de vivir'], { si: [/salidas|ocio|domicilio/i, PLATA], no: NO }],
  [['cuanto me queda para gastar en comida lo que resta del mes sin pasarme del presupuesto que arme'], { si: [/alimentación|comida/i, /38\.000/], no: NO }],
  [['cuales son los gastos hormiga que tengo y cuanto me cuestan al año si los sumo todos'], { si: [/hormiga/i], no: NO }],
  [['quiero ir a un concierto que cuesta trescientos mil pesos pero no se si me alcanza este mes'], { si: [/300\.000/, /alcanza|faltar|puedes/i], no: NO }],
  [['necesito saber cuanto puedo gastar hoy porque me invitaron a salir y no quiero descuadrarme'], { si: [/Hoy puedes|hoy/i, PLATA], no: NO }],
  [['pago netflix spotify y disney y no se si vale la pena tener todo, cuanto me sale eso al año'], { si: [/suscrip|Netflix|Spotify/i, PLATA], no: NO }],
  [['mi esposa dice que gastamos mucho en mercado, cuanto llevamos este mes en eso comparado con lo que planeamos'], { si: [/alimentación|mercado|comida/i, /612\.000/], no: NO }],
  [['cuanto me gaste en transporte este mes, porque ahora estoy pidiendo mucho uber para ir al trabajo'], { si: [/transporte/i, /205\.000/], no: NO }],
  // Pagos y cuentas
  [['tengo que pagar varias cosas esta semana y no me acuerdo cuales, me recuerdas que tengo pendiente'], { si: [/Internet|Energía|pagar|vence/i], no: NO }],
  [['quiero saber cuanta plata tengo en total sumando nequi la cuenta de ahorros y el efectivo'], { si: [/Nequi/i, PLATA], no: NO }],
  [['si pago el arriendo y los servicios cuanto me queda libre para el resto del mes'], { si: [/queda|libre/i, PLATA], no: NO }],
  // Sin pregunta clara: Finti debe acompañar y preguntar
  [['ufff que mes tan pesado, entre regalos y comidas de diciembre ya no se ni cuanto he gastado'], { si: [/diciembre|gast/i, PLATA], no: NO }],
  [['quiero ser mas juicioso con la plata el otro año, me ayudas a armar un plan'], { si: [/plan|ahorr|presupuesto|meta/i], no: NO }],
  [['soy independiente y mis ingresos cambian mucho cada mes, como hago un presupuesto que funcione'], { si: [/independiente|ingresos|variable|mes bajo|promedio/i], no: NO }],
  [['me da pena decirlo pero no se nada de finanzas, por donde empiezo'], { si: [/empe|paso|primero/i], no: NO }],
  // Escritas después de armar las ideas, para ver si Finti entiende frases que no vio (y luego corregidas con ellas)
  [['oye finti mi papa tuvo un accidente en la moto y me toco pagar la clinica, como hago para que no se me descuadre todo el mes'], { si: [/lo siento/i, /colchón/i, PLATA], no: NO }],
  [['el dueño del apartamento me dijo que desde enero el arriendo sube ciento cincuenta mil, de que gastos puedo sacar eso'], { si: [/150\.000/, /salidas|ocio/i], no: NO }],
  [['tengo la tarjeta llena y aunque pago todos los meses el saldo sigue casi igual, que estoy haciendo mal'], { si: [/intereses/i, /Tarjeta/i], no: NO }],
  [['el banco me esta ofreciendo una compra de cartera al 19 por ciento para la tarjeta, vale la pena'], { si: [/19 %/, /menos de intereses/i], no: NO }],
  [['no se si es mejor ahorrar en una cuenta o abonarle a la deuda de la tarjeta, que me aconsejas'], { si: [/colchón/i, /Tarjeta/i], no: NO }],
  [['quisiera juntar para la matricula de la universidad del otro semestre que vale como tres millones, cuanto tengo que ahorrar al mes'], { si: [/3\.000\.000/, /500\.000 al mes/, /6 meses/], no: NO }],
  [['me quiero ir a vivir sola y el apartamento que vi cuesta un millon cuatrocientos, me alcanza'], { si: [/1\.400\.000/, /alcanza/i], no: NO }],
  [['siento que la plata no me rinde, me pagan el 30 y para el 5 ya no tengo nada'], { si: [/apenas te paguen|aparta/i, PLATA], no: NO }],
  [['me gustaria entender mejor a donde se me va el sueldo porque no hago nada raro y siempre quedo en ceros'], { si: [/Vivienda/i, PLATA], no: NO }],
  [['este mes me pase con los domicilios y las salidas, como hago para gastar menos sin volverme un amargado'], { si: [/salidas y ocio/i, PLATA], no: NO }],
  [['cuanto me queda disponible en transporte para lo que falta del mes porque ya casi no tengo'], { si: [/transporte/i, PLATA], no: NO }],
  [['con todo lo de navidad perdi la cuenta de lo que he gastado, me haces un resumen'], { si: [/llevas/i, PLATA], no: NO }],
  [['para el año que viene quiero organizarme mejor con la plata y ahorrar mas, me ayudas a hacer un plan'], { si: [/plan/i, /presupuesto/i], no: NO }],
  [['trabajo por mi cuenta haciendo diseños y hay meses buenos y meses malos, como organizo el presupuesto'], { si: [/mes bajo|mes flojo/i], no: NO }],
  [['la verdad estoy agobiado con las deudas y no se ni por donde empezar a ordenarme'], { si: [/entiendo/i, /¿Qué te importa más ahora\?/], no: NO }],
  [['se me rompio la nevera y necesito una nueva de como un millon doscientos, de donde saco la plata sin usar la tarjeta'], { si: [/1\.200\.000/, /la nevera/, /colchón|aparta/i], no: NO }],
  [['que diferencia hay entre el puntaje de salud financiera y el cierre del mes, no lo entiendo'], { si: [/puntaje/i, /cierre/i], no: NO }],
  // Cuando falta un dato, Finti lo pregunta y sigue con la respuesta
  [['queremos irnos de paseo a santa marta en semana santa y quiero saber cuanto guardar cada mes', '$ 1.500.000'], { si: [/1\.500\.000/, /aparta/i, /al mes/], no: NO }],
  [['quiero empezar a ahorrar para irme de viaje a cartagena en junio con mi novia pero no se cuanto tendria que guardar cada quincena', '2 millones'], { si: [/2\.000\.000/, /cada quincena/i, /junio/], no: NO }],
  [['me ofrecieron un credito de libre inversion para pagar la tarjeta, me conviene o es peor', 'Me ofrecen el 18 %'], { si: [/18 %/, /menos de intereses/i], no: NO }],
  [['me ofrecieron un credito de libre inversion para pagar la tarjeta, me conviene o es peor', 'al 30 %'], { si: [/no te conviene/i], no: NO }],
  [['mi mama se enfermo y tuve que pagar unos examenes que no tenia presupuestados, como reorganizo el mes para que me alcance', '$ 500.000'], { si: [/500\.000/, /colchón/i], no: NO }],
  [['mi pareja y yo queremos irnos a vivir juntos y necesito saber cuanto nos costaria al mes y si con mi sueldo me alcanza', '$ 1.600.000'], { si: [/tu parte/i, /800\.000/], no: NO }],
];
function casosExamen4() { return EXAMEN4.map(([d, e]) => ({ g: 'examen4', d, e })); }
module.exports = { casosExamen4 };
