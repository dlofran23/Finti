  // ===================== Pregúntale entiende por el sentido, en el teléfono (18 de diciembre de 2026) =====================
  // El dueño eligió un modelo pequeño que corre en el teléfono, sin IA externa. Es un modelo de "sentido": Cada palabra
  // tiene un vector (una lista de números) y las frases que significan lo mismo quedan cerca, aunque usen otras palabras
  // ("¿a dónde se me va la plata?" queda cerca de "¿En qué gasto más?"). Sale de potion-multilingual-128M (licencia MIT),
  // reducido a palabras en español con herramientas/modelo-sentido.py.
  // - Se descarga una sola vez, la primera vez que abres Pregúntale (y no si el teléfono pide ahorrar datos). El
  //   trabajador de servicio lo guarda (public/sw.js, carpeta /modelos/) y desde ahí abre sin conexión.
  // - Solo se usa cuando las reglas no entienden la frase: Busca la pregunta conocida más parecida y, si se parece lo
  //   suficiente, la responde diciendo qué entendió. Si no está el modelo, Pregúntale responde como siempre.
  // - Nada de lo que escribes sale del teléfono: El modelo baja, tus frases no suben.
  // Formato: <nombre>.json = { v, dims, palabras: [...] } y <nombre>.bin = Float32 escala por palabra, luego Int8 vectores.

  var PR_SENTIDO_URL = "/modelos/sentido-es-v1";
  var PR_SENTIDO_UMBRAL = 0.72, PR_SENTIDO_MARGEN = 0.03;
  var PR_SENTIDO = { estado: "sin", dims: 0, pos: null, esc: null, vec: null, ej: null };
  // Preguntas que Pregúntale ya responde bien, con otras formas de decirlas. El modelo compara tu frase con todas.
  var PR_SENTIDO_EJ = [
    ["¿En qué gasto más?", ["en que se me va la plata", "a donde se me va el sueldo", "que es lo que mas me cuesta", "donde se me esta yendo el dinero", "en que estoy botando la plata", "cual es mi mayor gasto del mes"]],
    ["¿Cuánto puedo gastar hoy?", ["cuanto me puedo gastar hoy", "que tanto puedo gastar en el dia", "cuanta plata puedo usar hoy sin descuadrarme", "de cuanto dispongo para hoy", "tengo para gastar hoy"]],
    ["¿Cómo cierro el mes?", ["como voy a terminar el mes", "con cuanto acabo el mes", "me va a alcanzar hasta fin de mes", "llego a fin de mes", "como quedo a final de mes"]],
    ["¿Cuánto me queda este mes?", ["cuanta plata me queda", "que me sobra este mes", "cuanto tengo disponible", "cuanto dinero me resta", "que saldo me queda del mes"]],
    ["¿Qué tengo que pagar?", ["que cuentas tengo pendientes", "que facturas me faltan", "que debo pagar pronto", "que recibos vencen", "que pagos tengo por hacer"]],
    ["¿Cómo voy este mes?", ["voy bien o voy mal", "como va mi plata", "como estoy de plata este mes", "que tal voy con las finanzas", "como van mis cuentas"]],
    ["¿Cuánta plata tengo?", ["cuanto dinero tengo en total", "cuanto tengo en mis cuentas", "cuanta plata hay en el banco", "que saldo tengo", "cuanto tengo ahorrado en las cuentas"]],
    ["¿Tengo fondo de emergencia?", ["tengo plata para imprevistos", "estoy preparado para una emergencia", "cuanto tengo de colchon", "si me quedo sin trabajo cuanto aguanto"]],
    ["¿Cuánto debería ahorrar al mes?", ["cuanto es bueno ahorrar", "que porcentaje deberia guardar", "cuanto separo para ahorrar", "cuanto me toca ahorrar"]],
    ["¿Qué me recomiendas?", ["que me aconsejas", "dame un consejo", "que deberia hacer con mi plata", "como mejoro mis finanzas", "algun tip para mi plata"]],
    ["¿Por qué gasté tanto?", ["por que se me fue tanta plata", "que paso que gaste tanto", "por que gaste mas de la cuenta", "en que me excedi"]],
    ["¿Cuánto debo?", ["cuanta plata debo", "cuanto es mi deuda total", "cuanto le debo al banco", "a cuanto suman mis deudas"]],
    ["¿Debería invertir?", ["vale la pena invertir", "en que puedo invertir", "donde pongo a rendir la plata", "como hago crecer mi dinero"]],
    ["¿Cuánto se me va en gastos hormiga?", ["cuanto gasto en cositas", "cuanto se me va en antojos pequenos", "gastos pequenos que suman", "cuanto gasto en tintos y mecato"]],
    ["¿Cuánto estoy ahorrando?", ["cuanto llevo ahorrado este mes", "estoy ahorrando algo", "cuanto he guardado", "que tanto ahorro"]],
    ["¿Cómo creo una meta?", ["como hago una meta de ahorro", "quiero crear una meta", "donde pongo un objetivo de ahorro", "como agrego una meta"]],
    ["¿Qué deuda pago primero?", ["cual deuda pago antes", "a que deuda le abono primero", "por cual credito empiezo", "que credito cancelo primero"]],
    ["¿Cómo salgo más rápido de las deudas?", ["como me libro de las deudas", "como dejo de deber", "quiero salir de deudas rapido", "como pago mis creditos mas rapido"]],
    ["¿Cuánto gasté este mes?", ["cuanto llevo gastado", "cuanta plata he gastado", "que tanto he gastado este mes", "cuanto se me ha ido este mes"]],
    ["¿En cuánto tiempo pago mis deudas?", ["cuando termino de pagar", "cuando quedo libre de deudas", "en cuantos meses acabo de pagar", "cuanto me falta para pagar todo"]],
    ["¿Cómo voy frente al mes pasado?", ["gaste mas que el mes pasado", "como voy comparado con noviembre", "estoy mejor que el mes anterior", "este mes voy peor que el otro"]],
    ["¿Cómo voy con mis metas?", ["como van mis metas", "cuanto llevo de mis objetivos", "voy bien con lo que estoy ahorrando para", "cuanto me falta para mis metas"]],
    ["¿Cuánto gasto al día en promedio?", ["cuanto gasto diario", "cuanto se me va por dia", "promedio de gasto por dia"]],
    ["¿Cuál fue mi gasto más grande?", ["cual fue la compra mas cara", "en que gaste mas plata de una vez", "mi gasto mas alto del mes"]],
    ["¿Cuánto pago de intereses?", ["cuanto me cobran de intereses", "cuanta plata pierdo en intereses", "cuanto le regalo al banco", "que tanto pago de interes"]],
    ["¿Cuánto me deben?", ["quien me debe plata", "cuanta plata me tienen que pagar", "cuanto me falta por cobrar"]],
    ["¿Cuánto me dan de prima?", ["de cuanto es mi prima", "cuanto me llega de prima", "cuanto es la prima de diciembre"]],
    ["¿Qué suscripciones tengo?", ["que pagos mensuales tengo", "cuanto pago en plataformas", "que servicios de streaming pago"]],
    ["¿Hay algo raro en mis gastos?", ["hay algun gasto extrano", "veo algo raro en mis cuentas", "algun cobro sospechoso"]],
    ["¿Debo declarar renta?", ["me toca declarar renta", "tengo que hacer la declaracion", "estoy obligado a declarar"]],
    ["¿Qué puedo preguntarte?", ["que sabes hacer", "en que me puedes ayudar", "que cosas puedo preguntar", "para que sirves"]],
    ["¿Cómo te cuento un gasto?", ["como anoto un gasto", "como registro una compra", "donde apunto lo que gaste"]],
    ["¿Cómo importo el extracto?", ["como subo el extracto del banco", "puedo cargar mis movimientos del banco", "como paso los movimientos del banco"]]
  ];
  function prSentidoCargar() {
    if (PR_SENTIDO.estado !== "sin" || typeof fetch !== "function") return;
    if (navigator.connection && navigator.connection.saveData) return;
    PR_SENTIDO.estado = "cargando";
    Promise.all([
      fetch(PR_SENTIDO_URL + ".json").then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }),
      fetch(PR_SENTIDO_URL + ".bin").then(function (r) { return r.ok ? r.arrayBuffer() : Promise.reject(r.status); })
    ]).then(function (x) { prSentidoArmar(x[0], x[1]); }).catch(function () { PR_SENTIDO.estado = "falta"; });
  }
  function prSentidoArmar(meta, buf) {
    var n = meta.palabras.length, d = meta.dims;
    if (!(n > 0 && d > 0) || buf.byteLength !== n * 4 + n * d) { PR_SENTIDO.estado = "falta"; return; }
    var pos = new Map(); meta.palabras.forEach(function (w, i) { pos.set(w, i); });
    PR_SENTIDO.pos = pos; PR_SENTIDO.dims = d; PR_SENTIDO.esc = new Float32Array(buf, 0, n); PR_SENTIDO.vec = new Int8Array(buf, n * 4, n * d);
    PR_SENTIDO.ej = [];
    PR_SENTIDO_EJ.forEach(function (e) { [e[0]].concat(e[1]).forEach(function (f) { var v = prSentidoVector(f); if (v) PR_SENTIDO.ej.push({ q: e[0], v: v }); }); });
    PR_SENTIDO.estado = "listo";
  }
  // El vector de una frase: El promedio de los de sus palabras (las que el modelo conoce), de largo 1
  function prSentidoVector(texto) {
    var S = PR_SENTIDO, d = S.dims, out = new Float32Array(d), n = 0;
    prNorm(texto).split(" ").forEach(function (w) {
      var i = S.pos.get(w); if (i === undefined && w.length > 4) i = S.pos.get(w.replace(/(es|s)$/, ""));
      if (i === undefined) return;
      var e = S.esc[i], o = i * d; for (var k = 0; k < d; k++) out[k] += S.vec[o + k] * e;
      n++;
    });
    if (!n) return null;
    var z = 0; for (var k = 0; k < d; k++) z += out[k] * out[k]; z = Math.sqrt(z) || 1;
    for (k = 0; k < d; k++) out[k] /= z;
    return out;
  }
  // La pregunta conocida más parecida, si se parece lo suficiente y no hay otra casi igual de cerca
  function prSentidoParecida(texto) {
    if (PR_SENTIDO.estado !== "listo") return null;
    var v = prSentidoVector(texto); if (!v) return null;
    var mejor = { q: "", s: -1 }, segunda = -1, d = PR_SENTIDO.dims;
    PR_SENTIDO.ej.forEach(function (e) {
      var s = 0; for (var k = 0; k < d; k++) s += v[k] * e.v[k];
      if (s > mejor.s) { if (e.q !== mejor.q) segunda = mejor.s; mejor = { q: e.q, s: s }; }
      else if (e.q !== mejor.q && s > segunda) segunda = s;
    });
    return mejor.s >= PR_SENTIDO_UMBRAL && mejor.s - segunda >= PR_SENTIDO_MARGEN ? mejor : null;
  }

  var _prResponderSinSentido = prResponder;
  prResponder = function (texto) {
    var guarda = { ctx: PR.ctx, espera: PR.espera, compra: PR.compra }, r = _prResponderSinSentido(texto);
    if (!r || !(r.noEntendi || PR_L_FUERA.test(r.html || "") && prNorm(texto).split(" ").length >= 4)) return r;
    var p = prSentidoParecida(texto); if (!p) return r;
    PR.ctx = guarda.ctx; PR.espera = guarda.espera; PR.compra = guarda.compra;
    var r2 = _prResponderSinSentido(p.q); if (!r2 || !r2.html || r2.noEntendi) return r;
    PR.ultIntent = "sentido:" + PR.ultIntent; PR.ultima = { html: r2.html, intent: PR.ultIntent };
    return { html: '<p class="pr-entendi">Entendí que preguntas: ' + esc(p.q) + "</p>" + r2.html, chips: r2.chips, guia: r2.guia };
  };
  // Se descarga al abrir Pregúntale, sin hacer esperar a nadie
  var _prEntrarSinSentido = prEntrar;
  prEntrar = function () { var r = _prEntrarSinSentido.apply(this, arguments); setTimeout(prSentidoCargar, 1500); return r; };
  window.FinPreguntas.sentido = function () { return { estado: PR_SENTIDO.estado, palabras: PR_SENTIDO.pos ? PR_SENTIDO.pos.size : 0 }; };
  window.FinPreguntas.sentidoParecida = function (t) { var p = prSentidoParecida(t); return p ? { q: p.q, s: Math.round(p.s * 1000) / 1000 } : null; };
