// Pregúntale entiende como habla la gente: Mide las RESPUESTAS con las siete baterías de frases (preguntale-frases.js,
// preguntale-frases-nuevas.js, el examen por regiones de preguntale-frases-examen.js y el segundo examen de
// preguntale-frases-examen2.js, con conversaciones y coherencia entre respuestas, y el tercero de
// preguntale-frases-examen3.js: dos preguntas en un mensaje, análisis y dictado por voz, y el cuarto de
// preguntale-frases-examen4.js: frases largas, con contexto y sentimientos, y el quinto de
// preguntale-frases-examen5.js: conversar, saludos, cómo estás, chistes, despedidas). Ninguna puede bajar del 97 %,
// y a lo que no es de plata nunca se le responde con cifras.
// Para ver el detalle: BASE=http://localhost:PUERTO node pruebas/navegador/preguntale-frases-medir.js [--nuevas|--examen|--examen2|--examen3|--examen4|--examen5|--examen6|--examen7|--examen8] --detalle
require('./sin-bienvenida.js');
const { medir } = require('./preguntale-frases-medir.js');
const { casos } = require('./preguntale-frases.js');
const { casosNuevos } = require('./preguntale-frases-nuevas.js');
const { casosExamen } = require('./preguntale-frases-examen.js');
const { casosExamen2 } = require('./preguntale-frases-examen2.js');
const { casosExamen3 } = require('./preguntale-frases-examen3.js');
const { casosExamen4 } = require('./preguntale-frases-examen4.js');
const { casosExamen5 } = require('./preguntale-frases-examen5.js');
const { casosExamen6 } = require('./preguntale-frases-examen6.js');
const { casosExamen7 } = require('./preguntale-frases-examen7.js');
const { casosExamen8 } = require('./preguntale-frases-examen8.js');
let fallas = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'FALLA ') + m); if (!c) fallas++; };
(async () => {
  const { grupos, errs } = await medir(process.env.BASE, casos().concat(casosNuevos(), casosExamen(), casosExamen2(), casosExamen3(), casosExamen4(), casosExamen5(), casosExamen6(), casosExamen7(), casosExamen8()));
  ok(!errs.length, 'sin errores de página' + (errs.length ? ': ' + errs.join(' | ') : ''));
  const sum = (f) => Object.keys(grupos).filter(f).reduce((a, k) => ({ bien: a.bien + grupos[k].bien, total: a.total + grupos[k].total, errores: a.errores.concat(grupos[k].errores) }), { bien: 0, total: 0, errores: [] });
  for (const [nombre, f] of [['primera batería', (k) => !/^(nuevas|examen)/.test(k)], ['frases nuevas', (k) => /^nuevas/.test(k)], ['examen por regiones', (k) => /^examen:/.test(k)], ['segundo examen (conversaciones y coherencia)', (k) => /^examen2/.test(k)], ['tercer examen (dos preguntas, análisis, voz)', (k) => /^examen3/.test(k)], ['cuarto examen (frases largas)', (k) => /^examen4/.test(k)], ['quinto examen (conversar)', (k) => /^examen5/.test(k)], ['sexto examen (lo que la gente escribe de verdad)', (k) => /^examen6/.test(k)], ['séptimo examen (la plata del día a día)', (k) => /^examen7/.test(k)], ['octavo examen (seguir el hilo, el año y la vida)', (k) => /^examen8/.test(k)]]) {
    const x = sum(f), pc = Math.round((x.bien / x.total) * 100);
    ok(pc >= 97, nombre + ': ' + pc + ' % bien (' + x.bien + '/' + x.total + ')' + (pc < 97 ? '\n  ' + x.errores.slice(0, 15).join('\n  ') : ''));
  }
  const fuera = sum((k) => /fuera de tema/.test(k));
  ok(fuera.bien === fuera.total, 'a lo que no es de plata no le responde con cifras' + (fuera.errores.length ? ': ' + fuera.errores.join(' | ') : ''));
  console.log(fallas ? fallas + ' fallas' : 'todo bien'); process.exit(fallas ? 1 : 0);
})();
