// Quinto examen de Pregúntale (18 de diciembre de 2026): Conversar. El dueño vio que a "¿cómo estás?" Finti respondía
// "esa no la entendí" y pidió que entienda ese tipo de conversación en general: saludos, cómo estás, quién eres, risas,
// chistes, cumplidos, quejas, cómo se siente, despedidas, y un saludo que trae una pregunta. Finti debe responder como
// un amigo, sin cifras cuando no se le preguntó por plata, y nunca con "no la entendí" ni con la ayuda o "Crea tu cuenta".
// Cada caso: [conversación, { si: [lo que la última respuesta debe decir], no: [lo que nunca debe decir] }].
const { NO_ENTENDI, PLATA } = require('./preguntale-frases-nuevas.js');
const FUERA = /Crea tu cuenta|Puedes preguntarme cosas como estas/i;
const NO = [NO_ENTENDI, FUERA];
const SIN_PLATA = [NO_ENTENDI, FUERA, PLATA];
const BIEN = /bien|todo bien/i;
const EXAMEN5 = [
  // Cómo estás, de mil formas
  ...['como estas', '¿Cómo estás?', 'como estás finti', 'k mas', 'q tal', 'que tal', '¿Qué tal todo?', 'como vas', 'como te va', 'como te ha ido', 'como andas parce',
    'que mas pues', 'todo bien?', 'bien o que', 'como amaneciste', 'como te fue hoy', 'que cuentas', 'que me cuentas', 'cmo estas', 'komo estas', 'como estaaas', 'como está usted',
    'como me le va', 'quiubo como vas']
    .map((f) => [[f], { si: [BIEN], no: SIN_PLATA }]),
  // Saludos solos
  ...['hola', 'holi', 'Hola Finti', 'buenas', 'buenos días', 'buenas tardes', 'buenas noches', 'quiubo', 'que hubo parce', 'hey', 'saludos']
    .map((f) => [[f], { si: [/¡(hola|buenos días|buenas tardes|buenas noches)!/i], no: SIN_PLATA }]),
  [['Buenas noches'], { si: [/^¡Buenas noches!/], no: SIN_PLATA }],
  [['hola como estas'], { si: [/^¡Hola!/, BIEN], no: SIN_PLATA }],
  [['buenos dias, como estas?'], { si: [/^¡Buenos días!/, BIEN], no: SIN_PLATA }],
  // Quién es Finti
  ...['quien eres', '¿Quién eres?', 'que eres', 'como te llamas', 'cual es tu nombre', 'eres un robot', 'eres una ia', 'eres humano', 'eres real', 'hablo con una persona', 'quien te creo']
    .map((f) => [[f], { si: [/Finti/, /persona/], no: SIN_PLATA }]),
  ...['de donde eres', 'cuantos años tienes', 'tienes novia', 'que haces', 'que estas haciendo'].map((f) => [[f], { si: [/./], no: SIN_PLATA }]),
  // Risas y chistes
  ...['jaja', 'jajaja', 'jajajajaja', 'jeje', 'jsjsjs', 'xd', 'jaja que chistoso'].map((f) => [[f], { si: [/¡ja|¡je|sonrisa|divertida|Seguimos/i], no: SIN_PLATA }]),
  ...['cuentame un chiste', 'dime un chiste', 'echame un chiste', 'sabes algun chiste', 'hazme reir'].map((f) => [[f], { si: [/\?|"|:/], no: [NO_ENTENDI, FUERA] }]),
  [['cuentame un chiste', 'otro'], { si: [/./], no: [NO_ENTENDI, FUERA] }],
  [['cuentame un chiste', 'jajaja'], { si: [/./], no: [NO_ENTENDI, FUERA] }],
  // Cumplidos y quejas
  ...['eres inteligente', 'eres lo maximo', 'me caes bien', 'te quiero', 'te quiero mucho finti', 'buen trabajo', 'gracias me ayudaste mucho', 'eres muy bacano', 'que buena app', 'me encanta finti']
    .map((f) => [[f], { si: [/gracias|bonito|útil|gusto/i], no: SIN_PLATA }]),
  ...['no sirves para nada', 'eres tonto', 'no entiendes nada', 'que app tan mala', 'no me entiendes'].map((f) => [[f], { si: [/aprender|otra forma|otras palabras/i], no: SIN_PLATA }]),
  // Cómo se siente la persona
  ...['estoy aburrido', 'estoy triste', 'me siento cansada', 'estoy muy cansado', 'ando bajoneado', 'que dia tan pesado'].map((f) => [[f], { si: [/siento|entiendo|ojalá/i], no: SIN_PLATA }]),
  ...['estoy feliz', 'estoy contenta', 'hoy estoy muy bien'].map((f) => [[f], { si: [/qué bueno|alegra/i], no: SIN_PLATA }]),
  // Despedidas
  ...['chao', 'chau', 'adios', 'hasta luego', 'nos vemos', 'bueno chao', 'gracias chao', 'hasta mañana', 'me voy', 'que descanses'].map((f) => [[f], { si: [/chao|pronto|vemos|aquí estoy|vaya/i], no: SIN_PLATA }]),
  // Otras formas de conversar
  ...['estas ahi?', 'hay alguien', 'tengo una pregunta', 'te puedo preguntar algo', 'me ayudas'].map((f) => [[f], { si: [/aquí estoy|claro|dale|cuéntame/i], no: SIN_PLATA }]),
  // Conversaciones: Finti pregunta "¿Y tú?" y entiende la respuesta
  [['como estas', 'bien gracias'], { si: [/alegra/i], no: SIN_PLATA }],
  [['como estas', 'bien y tu?'], { si: [/alegra/i], no: SIN_PLATA }],
  [['que tal', 'muy bien'], { si: [/alegra/i], no: SIN_PLATA }],
  [['como estas', 'mas o menos'], { si: [/entiendo/i], no: SIN_PLATA }],
  [['como estas', 'mal'], { si: [/lo siento/i, /plata/i], no: SIN_PLATA }],
  [['como estas', 'mal', 'si'], { si: [PLATA], no: NO }],
  [['como estas', 'mal', 'no, es otra cosa'], { si: [/espero/i], no: SIN_PLATA }],
  [['hola', 'bien y tu'], { si: [/bien/i], no: SIN_PLATA }],
  // Un saludo que trae una pregunta: Saluda y responde con los números
  [['hola, cuanto me queda este mes'], { si: [/^¡Hola!/, PLATA], no: NO }],
  [['hola como estas, cuanto puedo gastar hoy'], { si: [/^¡Hola!/, /gracias/, /hoy/i, PLATA], no: NO }],
  [['buenas tardes, en que gasto mas?'], { si: [/^¡Buenas tardes!/, PLATA], no: NO }],
  [['quiubo, que tengo que pagar esta semana'], { si: [/^¡Hola!/, /pag/i], no: NO }],
];
function casosExamen5() { return EXAMEN5.map(([d, e]) => ({ g: 'examen5', d, e })); }
module.exports = { casosExamen5 };
