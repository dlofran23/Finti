// Sexto examen de Pregúntale (21 de diciembre de 2026): Lo que la gente escribe de verdad. El dueño pidió seguir puliendo
// Pregúntale; con 65 frases nuevas salieron mal estas formas: Preguntas con un monto que se anotaban como gasto, ¿y si…?
// de verdad, los números que dice la persona, momentos difíciles, seguimientos, consejos uno a la vez y otras que faltaban.
// Cada caso: [conversación, { si: [lo que la última respuesta debe decir], no: [lo que nunca debe decir] }].
const { NO_ENTENDI, PLATA } = require('./preguntale-frases-nuevas.js');
const FUERA = /Crea tu cuenta|Puedes preguntarme cosas como estas/i;
const ANOTA = /Lo anoto|Cuéntame un gasto/;
const NO = [NO_ENTENDI, FUERA];
const NO_ANOTA = [NO_ENTENDI, FUERA, ANOTA];
const EXAMEN6 = [
  // 1. Una pregunta con un monto no es un gasto
  [['debo 2 palos en la tarjeta, qué hago'], { si: [/Debes \$ 2\.000\.000 en la tarjeta/, /más que el mínimo/i, PLATA], no: NO_ANOTA }],
  [['Debo 3 millones en la tarjeta, ¿cómo salgo?'], { si: [/Debes \$ 3\.000\.000/, /compras nuevas/i], no: NO_ANOTA }],
  [['estoy debiendo 800 mil, ayuda'], { si: [/Debes \$ 800\.000/], no: NO_ANOTA }],
  [['me pagaron la prima, ¿qué hago con ella?'], { si: [/la prima/, /¿De cuánto fue\?/], no: NO_ANOTA }],
  [['me pagaron la prima, ¿qué hago con ella?', '1.200.000'], { si: [/la prima de \$ 1\.200\.000/, /repartirla/, PLATA], no: NO_ANOTA }],
  [['me llegó un bono de 500 mil, ¿en qué lo uso?'], { si: [/un bono de \$ 500\.000/, /repartirla/], no: NO_ANOTA }],
  [['recibí las cesantías, que me recomiendas'], { si: [/las cesantías/, /¿De cuánto fue\?/], no: NO_ANOTA }],
  [['gasté 45 mil en gasolina'], { si: [ANOTA], no: [NO_ENTENDI] }],
  // 2. ¿Y si…? de verdad
  [['¿Y si gasto 20 % menos en salidas?'], { si: [/recortas salidas un 20/, /al mes libres/, PLATA], no: NO }],
  [['y si gastara 10 por ciento menos en transporte'], { si: [/transporte un 10/, /al mes libres/], no: NO }],
  [['si dejo de pedir domicilios cuánto me ahorro al mes'], { si: [/Si dejas de gastar en domicilios,/, PLATA], no: [/cuanto me/, NO_ENTENDI] }],
  [['¿Qué pasa si me suben el sueldo 300 mil?'], { si: [/\$ 3\.750\.000/, /\$ 276\.000 más/, /salud y pensión/], no: NO }],
  [['y si me aumentan el salario un 10 %'], { si: [/te suben el sueldo un 10 %/, /\$ 3\.795\.000/], no: NO }],
  // 3. Los números que dice la persona
  [['tengo 50 lucas hasta el 30, sobrevivo?'], { si: [/\$ 50\.000 hasta el 30/, /17 días/, /\$ 2\.900 al día/, /gota a gota/], no: [/quincena \(el 15\)/, NO_ENTENDI] }],
  [['me quedan 300 mil para 10 días'], { si: [/10 días/, /\$ 30\.000 al día/, /Sí, con calma/], no: NO }],
  [['tengo 120 mil hasta la quincena, me alcanza?'], { si: [/hasta la quincena/, /2 días/, /\$ 60\.000 al día/], no: NO }],
  [['¿Cuánto me cuesta un café diario al año?'], { si: [/¿Cuánto te cuesta un café/], no: NO }],
  [['¿Cuánto me cuesta un café diario al año?', '5 mil'], { si: [/\$ 150\.000 al mes/, /\$ 1\.825\.000 al año/], no: NO }],
  [['cuanto gasto en un almuerzo de 15 mil todos los dias'], { si: [/\$ 450\.000 al mes/], no: NO }],
  // 4. Momentos difíciles
  [['perdí el trabajo'], { si: [/Lo siento mucho/, /cesantías/, /caja de compensación/, /unas 2 semanas/], no: NO }],
  [['me echaron del trabajo y no sé qué hacer'], { si: [/Lo siento mucho/, /liquidación/], no: NO }],
  [['me quedé sin empleo'], { si: [/Lo siento mucho/], no: NO }],
  [['¿y si me quedo sin trabajo cuánto aguanto?'], { si: [/aguantarías unas 2 semanas/, /de 3 a 6 meses/], no: [/quincena \(el 15\)/, /Lo siento/, NO_ENTENDI] }],
  [['si pierdo el empleo cuanto tiempo duro'], { si: [/aguantarías/], no: NO }],
  // 5. Seguimientos
  [['¿cuánto puedo gastar hoy?', '¿por qué tan poquito?'], { si: [/Porque ya usaste/, /\$ 1\.330\.000/, /Lo que más se llevó: Salidas y ocio/], no: [/hormiga/i, NO_ENTENDI] }],
  [['¿cuánto puedo gastar hoy?', 'no, me refiero a la semana'], { si: [/próximos 7 días/, /\$ 42\.000/], no: NO }],
  [['¿cuánto puedo gastar hoy?', 'y para el mes'], { si: [/Te quedan/, PLATA], no: NO }],
  [['¿Cuánto puedo gastar esta semana?'], { si: [/próximos 7 días/, /por día/], no: NO }],
  [['¿Puedo ir a cine hoy?', '¿y si invito a mi novia?'], { si: [/el doble/, /¿Cuánto cuesta el plan\?/], no: NO }],
  [['¿Puedo ir a cine hoy?', '¿y si invito a mi novia?', '80 mil'], { si: [/\$ 80\.000/], no: NO }],
  [['¿cuánto gasto en transporte?', '¿y cómo lo bajo?'], { si: [/en transporte/, /Compara antes de pedir/], no: [/Salidas y ocio pidió/, NO_ENTENDI] }],
  [['¿Cómo bajo el gasto en transporte?'], { si: [/\$ 205\.000/, /Combina/], no: NO }],
  [['como le bajo a las suscripciones'], { si: [/Turna las plataformas/], no: NO }],
  [['¿cuánto gasto en transporte?', 'olvídalo'], { si: [/lo dejamos ahí/], no: [PLATA, NO_ENTENDI] }],
  [['olvídalo, ¿cuánto tengo en Nequi?'], { si: [/Nequi/, PLATA], no: NO }],
  // 6. Un consejo a la vez
  [['dame un tip'], { si: [/Salidas y ocio pidió más/], no: [/Transporte pidió más/, NO_ENTENDI] }],
  [['dame un tip', 'otro consejo'], { si: [/Transporte pidió más/], no: [/Salidas y ocio pidió/, NO_ENTENDI] }],
  [['¿Qué me recomiendas?', 'otro', 'otro', 'otro'], { si: [/Esos eran/], no: NO }],
  [['¿cuál categoría me puedo recortar?'], { si: [/Salidas y ocio/, /20 %/, /Planeaste/], no: NO }],
  [['que puedo recortar'], { si: [/sin tocar lo necesario/], no: NO }],
  // 7. Otras que faltaban
  [['¿Me puedo endeudar para un celular de 3 millones?'], { si: [/endeudarte para el celular de \$ 3\.000\.000/, /\$ 286\.000 al mes/, /27 %/, /modelo anterior/], no: [/Respira/, NO_ENTENDI] }],
  [['¿Vale la pena sacar un crédito para una moto de 6 millones?'], { si: [/la moto/, /al mes/], no: NO }],
  [['¿Cuánto me descuentan de salud y pensión?'], { si: [/4 % para salud/, /\$ 276\.000 en total/], no: NO }],
  [['explícame mi mes en una frase'], { si: [/Te han entrado \$ 3\.450\.000/, /al cierre|a favor/], no: NO }],
  [['quiero pagar mis deudas más rápido'], { si: [/avalancha/, /\$ 100\.000 más al mes/], no: [/En Metas, en "Plan para salir de deudas"/, NO_ENTENDI] }],
  [['mi esposa y yo queremos organizarnos'], { si: [/en pareja/, /proporción/], no: NO }],
  [['como manejamos la plata en pareja'], { si: [/en pareja/], no: NO }],
  [['¿cuál es mi gasto más raro de este mes?'], { si: [/raro/], no: [/Lo que más se lleva/, NO_ENTENDI] }],
  [['¿Cuánto gasté ayer?'], { si: [/No tengo gastos anotados ayer/], no: [/en total ayer/] }],
  [['cuánto me gasté en rappi'], { si: [/en Rappi, en 2 movimientos/], no: [/Rappi hamburguesa/] }],
  // Lo que ya funcionaba sigue igual
  [['si pago el arriendo y los servicios cuanto me queda libre para el resto del mes'], { si: [/queda|libre/i], no: NO }],
  [['¿cuánto puedo gastar hoy?'], { si: [/Hoy puedes gastar/], no: NO }],
];
function casosExamen6() { return EXAMEN6.map(([d, e]) => ({ g: 'examen6', d, e })); }
module.exports = { casosExamen6 };
