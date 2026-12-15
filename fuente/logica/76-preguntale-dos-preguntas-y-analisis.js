  // ---------- Pregúntale, tercera tanda (15 de diciembre de 2026) ----------
  // Dos preguntas en un mismo mensaje ("¿cuánto debo y cuánto me queda?") se responden las dos. Lo que se dice antes de
  // preguntar ("hola Finti, buenas noches, quería preguntarte una cosa:") y las muletillas del dictado por voz no estorban.
  // Preguntas de análisis nuevas: Cuántas veces, qué parte del sueldo se va en algo, cuánto se paga de intereses, cuáles
  // son los gastos fijos, qué hacer primero (ahorrar o pagar deudas), si conviene un CDT, el promedio por semana y el gasto
  // más grande contando los pagos del mes. Se mide con pruebas/navegador/preguntale-frases-examen3.js. Nada sale del teléfono.

  // ---------- 1. Lo que se dice antes y después de la pregunta ----------
  var PR_PREAMBULO = /^(?:holis|holi|hola|buenos dias|buenas tardes|buenas noches|buen dia|buenas|noches|tardes|oye|oiga|ey|hey|finti|a ver|aver|bueno|entonces|eh+|em+|m{2,}|disculpa(?: la molestia)?|perdon|una pregunta|una preguntica|tengo una pregunta|(?:te )?quer(?:ia|o) preguntar(?:te)?(?: una cosa| algo)?|(?:me )?(?:podrias|puedes|podes) decir(?:me)?|podrias decirme|puedes decirme|quisiera saber|queria saber|quiero saber|necesito saber|me gustaria saber|dime|porfa|por favor|este(?= (?:m{2,}|eh|como|cuanto|cuanta|cuantas|cuantos|que|cual|quisiera|queria)\b))(?: |$)/;
  var PR_COLA = /\s+(?:pero )?(?:no se si me alcance|no se si me alcanza|tu que opinas|que opinas|que dices|que me dices|que piensas|que me recomiendas|gracias|muchas gracias|mil gracias|porfa|por favor|si|pues|o que)$/;
  function prSinRelleno(t) {
    var antes;
    t = t.replace(/\b([a-zñ]+)(?: \1\b)+/g, "$1").replace(/\s+o sea\s+/g, " ");   // "cuánto cuánto", "en comida o sea en mercado"
    // Solo si queda una pregunta de dos palabras o más ("mil gracias", "quiubo pues" y "ok gracias" se quedan como están)
    var quita = function (re) { var x = t.replace(re, "").trim(); if (x !== t && x.split(" ").length >= 2) t = x; };
    do { antes = t; quita(PR_PREAMBULO); quita(PR_COLA); } while (t !== antes);
    return t;
  }
  // Palabras en inglés que se cuelan al hablar de plata
  function prSinIngles(t) {
    return t.replace(/\bsaving(?:s)? rate\b/g, "tasa de ahorro").replace(/\bsavings?\b/g, "ahorro").replace(/\bbudget\b/g, "presupuesto")
      .replace(/\bspending\b/g, "gasto").replace(/\bdebts?\b/g, "deudas").replace(/\bincome\b/g, "ingresos");
  }

  // ---------- 2. Dos preguntas en un mensaje ----------
  var PR_PREG_INI = "(?:cuanto|cuanta|cuantos|cuantas|cuando|como|que|cual|cuales|donde|dime|me alcanza|puedo|tengo|debo|en que)";
  function prDosPartes(texto) {
    var t = prSinRelleno(prSinIngles(prFormaComun(texto))), m, a, b;
    if ((m = new RegExp("^(.{6,}?)\\s+y\\s+(?:tambien\\s+)?(" + PR_PREG_INI + "\\b.{3,})$").exec(t))) { a = m[1]; b = m[2]; }
    else if ((m = /^(.{6,}?)\s+y\s+((?:con|en|de|para) .{3,})$/.exec(t))) {
      // "¿Cómo voy con mis metas y con el ahorro?": La segunda toma el comienzo de la primera
      var pre = new RegExp("^(.*?\\b)" + m[2].split(" ")[0] + " ").exec(m[1]); if (!pre) return null;
      a = m[1]; b = pre[1] + m[2];
    } else return null;
    return [a, b];
  }
  var _prResponder3 = prResponder;
  prResponder = function (texto) {
    var partes = PR.espera ? null : prDosPartes(texto);
    if (partes) {
      var guarda = { ctx: PR.ctx, espera: PR.espera, compra: PR.compra }, i1 = prEntender(partes[0]), i2 = prEntender(partes[1]);
      PR.ctx = guarda.ctx; PR.espera = guarda.espera; PR.compra = guarda.compra;
      var n1 = i1 && (i1.intent || (i1.fn && "accion")), n2 = i2 && (i2.intent || (i2.fn && "accion"));
      // Solo si son dos preguntas distintas que se entienden solas ("comida y transporte" ya se responde junto)
      if (n1 && n2 && n1 !== n2 && n1 !== "accion" && n2 !== "accion" && !/^(anotar|gracias|saludo|charla)$/.test(n1 + "|" + n2)) {
        var r1 = _prResponder3(partes[0]), u1 = PR.ultIntent, r2 = _prResponder3(partes[1]);
        if (r1 && r2 && !r1.noEntendi && !r2.noEntendi && r1.html && r2.html) {
          PR.ultIntent = u1 + "+" + PR.ultIntent;
          return { html: r1.html + r2.html, chips: (r2.chips || []).slice(0, 3) };
        }
      }
    }
    return _prResponder3(texto);
  };

  // ---------- 3. Preguntas nuevas ----------
  function prPagoPorNombre(t) {
    var w = t.replace(/^(?:y |el |la |los |las |y el |y la )+/, "").trim();
    if (!w || w.split(" ").length > 3) return null;
    return (state.porPagar || []).filter(function (b) { var n = nrm(b.nombre || ""); return n.length > 2 && (n === w || n.split(/[^a-z0-9ñ]+/)[0] === w.split(" ")[0] && w.length > 3); })[0] || null;
  }
  var _prEntender3 = prEntender;
  prEntender = function (texto) {
    if (PR.espera) return _prEntender3(texto);
    var original = String(texto || ""), t0 = prSinIngles(prFormaComun(original)), t = prSinRelleno(t0), m, b;
    if (!t) return _prEntender3(texto);
    // "¿Cuántas veces pedí domicilio este mes?"
    if (/\bcuantas veces\b/.test(t)) {
      var gs = Object.keys(PR_DIC_GRUPOS).filter(function (k) { return new RegExp("\\b(?:" + PR_DIC_GRUPOS[k] + ")").test(t); }), c0 = prCats(t);
      if (gs.length || c0.length) return { intent: "veces", q: { texto: t, grupo: gs[0] || "", cat: c0[0] || "" } };
    }
    // "¿Qué porcentaje de mi sueldo se va en arriendo?"
    if (/\b(porcentaje|por ciento|que parte|que tanto|cuanto)\b/.test(t) && /\b(sueldo|salario|ingresos?|lo que gano|lo que me entra|lo que me pagan|lo que recibo)\b/.test(t) && (m = prCats(t.replace(/\bsueldo|salario|ingresos?\b/g, ""))).length)
      return { intent: "pctIngreso", q: { texto: t, cat: m[0] } };
    // "¿Cuánto pago de intereses al mes?"
    if (/\binteres(?:es)?\b/.test(t) && /\b(cuanto|que tanto|cuanta plata|cuanto dinero)\b/.test(t) && /\b(pago|pagando|me cobran|cobran|se me va|se va|se me van|se van|pierdo|me cuesta|me cuestan|me comen|botando)\b/.test(t) && !/\b(si|cuotas?|difer\w*|cdt|ganar|gano|me da|rinde|rendimiento)\b/.test(t))
      return { intent: "intereses", q: { texto: t } };
    // "¿Qué gastos fijos tengo?"
    if (/\b(gastos fijos|pagos fijos|cuentas fijas|mis fijos|lo fijo|gastos fijo)\b/.test(t) && !/\b(despues de|si )\b/.test(t)) return { intent: "fijos", q: { texto: t } };
    // "¿Qué hago primero, ahorrar o pagar deudas?"
    if (/\b(ahorrar|ahorro)\b.*\b(o|antes de|primero que)\b.*\b(pagar|deudas?|abonar|salir de)\b|\b(pagar|deudas?|abonar)\b.*\b(o|antes de|primero que)\b.*\b(ahorrar|ahorro)\b/.test(t) && !/\d{4,}/.test(t))
      return { intent: "ahorroODeuda", q: { texto: t } };
    // "¿Vale la pena meter la plata en un CDT?"
    if (/\bcdt\b|certificado de deposito/.test(t) && /\b(vale la pena|conviene|me sirve|es buena idea|deberia|recomiendas|meter|invertir|abrir|sacar)\b/.test(t) && typeof PR_GLOSARIO !== "undefined")
      return { intent: "cdt", q: { texto: t } };
    // "¿Cuánto gasto en promedio a la semana?"
    if (/\bpromedio\b|\ben general\b/.test(t) && /\b(a la semana|por semana|cada semana|semanal)\b/.test(t)) return { intent: "promedioSemana", q: { texto: t } };
    // "hoy?" y "arriendo?" solos
    if (!PR.ctx && /^(?:y )?(?:hoy|para hoy|lo de hoy)$/.test(t)) return { intent: "hoy", q: { texto: t } };
    if (/^(?:y )?(?:el |la )?[a-zñ]+(?: [a-zñ]+)?$/.test(t) && (b = prPagoPorNombre(t))) return { intent: "unPago", q: { texto: t, pago: b } };
    // Lo demás, sin el relleno (si se quitó algo) y sin palabras en inglés
    return _prEntender3(t !== t0 || t0 !== prFormaComun(original) ? t : texto);
  };

  // ---------- 4. Respuestas ----------
  PR_R.veces = function (q) {
    var k = state.mes, re = q.grupo ? new RegExp("\\b(?:" + PR_DIC_GRUPOS[q.grupo] + ")") : null;
    var l = state.movs.filter(function (x) { return x.t === "g" && (x.f || "").slice(0, 7) === k && (re ? re.test(nrm((x.c || "") + " " + (x.com || ""))) : x.cat === q.cat); });
    var nom = q.grupo ? (q.grupo === "rappi" ? "Rappi" : q.grupo) : prCatNombre(q.cat);
    PR.ctx = { intent: "gasto", cat: q.cat };
    if (!l.length) return { html: "<p>Este mes no tengo movimientos de " + esc(nom.toLowerCase()) + " anotados uno por uno.</p><p>Si los cuentas cuando pasan, te digo cuántas veces y cuánto suman.</p>", chips: ["¿Cómo te cuento un gasto?", "¿En qué gasto más?"] };
    var s = prSuma(l);
    return { html: "<p>Este mes van <b>" + plural(l.length, "vez").replace("vezs", "veces") + "</b> en " + esc(nom.toLowerCase()) + ", por " + money(s) + " en total (" + money(redondeoMil(s / l.length)) + " cada vez, en promedio).</p><ul class=\"pr-lista\">" +
      l.slice(-4).reverse().map(function (x) { var f = parseD(x.f); return "<li>" + esc(x.c || "Sin nombre") + ": " + money(x.m) + (f ? " (" + fechaLarga(f) + ")" : "") + "</li>"; }).join("") + "</ul>",
      chips: q.grupo === "domicilios" || q.grupo === "rappi" ? ["¿Cuánto me ahorro si dejo de pedir domicilios?", "¿En qué gasto más?"] : ["¿En qué gasto más?", "¿Cuánto se me va en gastos hormiga?"] };
  };
  PR_R.pctIngreso = function (q) {
    var t = totalsOf(cur()), ing = t.ingReal > 0 ? Math.max(t.ingReal, t.ingPlan) : t.ingPlan, c = t.byCat[q.cat] || { real: 0, plan: 0 }, v = c.real || c.plan, nom = prCatNombre(q.cat);
    PR.ctx = { intent: "gasto", cat: q.cat };
    if (!(ing > 0)) return { html: "<p>Todavía no tengo tus ingresos de este mes para sacar el porcentaje. Anótalos en Presupuesto y te lo digo.</p>", chips: ["¿Cuánto gasté en " + nom + "?"] };
    var p = v / ing, h = "<p>En " + esc(nom.toLowerCase()) + (q.cat === "vivienda" ? " (arriendo)" : "") + " se te va el <b>" + prPct(p) + "</b> de lo que te entra: " + money(v) + " de " + money(ing) + ".</p>";
    if (q.cat === "vivienda") h += p > 0.35 ? "<p>Es más de lo que se recomienda (hasta un 30 % para la vivienda): Con lo demás tan justo, cualquier imprevisto pesa. Si en algún momento puedes negociar el arriendo o compartir gastos, ahí hay un alivio grande.</p>" : p > 0.3 ? "<p>Está un poco por encima de lo que se suele recomendar (hasta un 30 %), pero dentro de lo manejable.</p>" : "<p>Está dentro de lo que se recomienda (hasta un 30 % para la vivienda).</p>";
    else if (t.byGroup && (catById(q.cat) || {}).group === "gus") h += "<p>Para que tengas una referencia: Lo de gustos, todo junto, se recomienda que no pase del 30 %.</p>";
    return { html: h + prCalc(["Lo que te entra este mes: " + money(ing) + ".", cap(nom) + ": " + money(v) + (c.real ? " (lo que llevas)" : " (lo planeado)") + "."]) + prAviso(), chips: ["¿En qué gasto más?", "¿Cuánto estoy ahorrando?"] };
  };
  PR_R.intereses = function () {
    var ds = (state.deudas || []).filter(function (d) { return d.saldo > 0; });
    PR.ctx = { intent: "deudas" };
    if (!ds.length) return { html: "<p>No tienes deudas anotadas, así que no pagas intereses. ¡Muy bien!</p>", chips: ["¿Cuánto estoy ahorrando?"] };
    var l = ds.map(function (d) { var i = (d.tasa > 0 ? FinCalc.mensualDeEA(d.tasa) : 0) * d.saldo; return { n: d.nombre, i: i, tasa: d.tasa || 0 }; }).sort(function (a, b) { return b.i - a.i; });
    var tot = l.reduce(function (a, x) { return a + x.i; }, 0);
    if (!(tot > 0)) return { html: "<p>Tus deudas no tienen tasa anotada, así que no puedo calcular los intereses. Ponle la tasa a cada una en Deudas y te digo cuánto se va en intereses.</p>", chips: ["¿Cuánto debo?"] };
    var h = "<p>Este mes tus deudas te cobran unos <b>" + prMil(tot) + " de intereses</b>.</p><ul class=\"pr-lista\">" + l.map(function (x) { return "<li><b>" + esc(x.n) + ":</b> " + prMil(x.i) + (x.tasa ? " (" + String(x.tasa).replace(".", ",") + " % E. A.)" : "") + "</li>"; }).join("") + "</ul>";
    var cara = l.slice().sort(function (a, b) { return b.tasa - a.tasa; })[0];
    h += "<p>Es plata que no baja la deuda. Cada peso extra que abones a " + esc(cara.n) + ", la de tasa más alta, es el que más intereses te ahorra.</p>";
    return { html: h + prCalc(["Interés del mes = saldo × tasa mensual (la tasa efectiva anual pasada a mes).", "Sale de los saldos de hoy; baja a medida que pagas."]) + prAviso(), chips: ["¿Cómo salgo más rápido de las deudas?", "¿Cuándo termino de pagar?"] };
  };
  PR_R.fijos = function () {
    var t = totalsOf(cur()), l = cur().gastos.filter(function (r) { return r.dia > 0 && (catById(r.cat) || {}).group !== "aho" && (r.plan > 0 || r.real > 0); });
    PR.ctx = { intent: "pagos" };
    if (!l.length) return PR_R.pagos({ texto: "" });
    var tot = l.reduce(function (a, r) { return a + Math.max(r.plan, r.real); }, 0), ing = t.ingReal > 0 ? Math.max(t.ingReal, t.ingPlan) : t.ingPlan, hoyD = d0().getDate();
    var h = "<p>Tus gastos fijos del mes suman <b>" + money(tot) + "</b>" + (ing > 0 ? ", el " + prPct(tot / ing) + " de lo que te entra" : "") + ".</p><ul class=\"pr-lista\">" +
      l.sort(function (a, b) { return Math.max(b.plan, b.real) - Math.max(a.plan, a.real); }).map(function (r) {
        var nom = r.concepto || prCatNombre(r.cat), pag = r.real >= r.plan && r.real > 0;
        return "<li><b>" + esc(cap(nom)) + ":</b> " + money(Math.max(r.plan, r.real)) + ", el " + r.dia + (pag ? " (ya pagado)" : r.dia < hoyD ? " (pendiente)" : "") + "</li>";
      }).join("") + "</ul>";
    return { html: h + prAviso(), chips: ["¿Qué tengo que pagar?", "¿Cuánto me queda después de pagar todo?"] };
  };
  PR_R.ahorroODeuda = function () {
    var t = totalsOf(cur()), ds = (state.deudas || []).filter(function (d) { return d.saldo > 0; }).sort(function (a, b) { return (b.tasa || 0) - (a.tasa || 0); });
    var fondo = (state.metas || []).filter(function (g) { return /emergencia|colchon|imprevist/.test(nrm(g.nombre || "")); })[0], tiene = fondo ? fondo.ahorrado : 0;
    var nec = redondeoMil(Math.max(t.byGroup.nec || 0, cur().gastos.filter(function (r) { return (catById(r.cat) || {}).group === "nec"; }).reduce(function (a, r) { return a + r.plan; }, 0)));
    PR.ctx = { intent: "deudas" };
    if (!ds.length) return { html: "<p>No tienes deudas anotadas, así que lo tuyo es ahorrar: Primero un fondo de emergencia de 3 a 6 meses de lo necesario" + (nec ? " (unos " + money(nec * 3) + " a " + money(nec * 6) + ")" : "") + " y después tus metas.</p>", chips: ["¿Cómo voy con mis metas?"] };
    var cara = ds[0], h = "<p>Las dos cosas, en este orden:</p><ol class=\"pr-lista\">";
    h += "<li><b>Un colchón pequeño primero</b>" + (nec ? ": Un mes de lo necesario, unos " + money(nec) + "." : ".") + (tiene ? " En " + esc(fondo.nombre) + " ya tienes " + money(tiene) + (nec && tiene >= nec ? ", así que ese paso está listo." : nec ? ": Te faltan " + money(redondeoMil(nec - tiene)) + "." : ".") : "") + " Así un imprevisto no se va otra vez a la tarjeta.</li>";
    h += "<li><b>Después, todo lo extra a " + esc(cara.nombre) + "</b>" + (cara.tasa ? " (" + String(cara.tasa).replace(".", ",") + " % E. A.)" : "") + ": Ninguna cuenta de ahorro ni un CDT te paga tanto como lo que te cobra esa deuda, así que abonarle es la mejor \"inversión\" que tienes.</li>";
    h += "<li><b>Cuando salgas de esa</b>, sigue con la siguiente y vuelve a llenar el fondo de emergencia hasta 3 a 6 meses.</li></ol>";
    return { html: h + "<p>Sin dejar de pagar las cuotas mínimas de todas: Atrasarte sale mucho más caro.</p>" + prAviso(), chips: ["¿Cuánto pago de intereses al mes?", "¿Cómo salgo más rápido de las deudas?"] };
  };
  PR_R.cdt = function (q) {
    var g = PR_GLOSARIO.filter(function (x) { return x[0].test("cdt"); })[0], r = g ? PR_R.glosario({ glosa: g, texto: q.texto }) : { html: "", chips: [] };
    var ds = (state.deudas || []).filter(function (d) { return d.saldo > 0 && d.tasa > 0; }).sort(function (a, b) { return b.tasa - a.tasa; });
    if (ds.length && ds[0].tasa >= 15) r.html += "<p>En tu caso, primero mira tus deudas: " + esc(ds[0].nombre) + " te cobra " + String(ds[0].tasa).replace(".", ",") + " % E. A., mucho más de lo que paga un CDT. Abonarle te rinde más que el CDT.</p>";
    else r.html += "<p>Conviene para plata que no vas a necesitar durante el plazo, como parte del fondo de emergencia que ya tengas completo o una meta con fecha. Compara la tasa de varios bancos antes de abrirlo.</p>";
    PR.ctx = { intent: "glosario" };
    return { html: r.html, chips: ["¿Qué hago primero, ahorrar o pagar deudas?", "¿Cuánto estoy ahorrando?"] };
  };
  PR_R.promedioSemana = function () {
    var t = totalsOf(cur()), actual = state.mes === nowKey(), dias = actual ? d0().getDate() : dim(+state.mes.slice(0, 4), +state.mes.slice(5, 7));
    PR.ctx = { intent: "promedio" };
    if (!(t.gasReal > 0)) return { html: "<p>Todavía no tengo gastos de este mes para sacar el promedio.</p>", chips: ["¿Cuánto me queda este mes?"] };
    var flex = cur().gastos.reduce(function (a, r) { var g = (catById(r.cat) || { group: "gus" }).group; return a + (r.dia > 0 || g === "aho" ? 0 : r.real); }, 0);
    var h = "<p>En el día a día (mercado, transporte, salidas y lo demás) gastas unos <b>" + prMil(flex / dias * 7) + " a la semana</b>" + (actual ? " en lo que va del mes" : "") + ".</p>";
    h += "<p>Contando el arriendo, los servicios y los demás pagos fijos, son unos " + prMil(t.gasReal / dias * 7) + " a la semana.</p>";
    return { html: h + prCalc(["Día a día del mes: " + money(flex) + " en " + plural(dias, "día") + ".", "Todos los gastos del mes: " + money(t.gasReal) + "."]) + prAviso(), chips: ["¿Cuánto puedo gastar hoy?", "¿En qué gasto más?"] };
  };
  PR_R.unPago = function (q) {
    var b = q.pago, e = estadoPago(b);
    PR.ctx = { intent: "pagos" }; PR.pagosVistos = [b.id];
    var h = "<p><b>" + esc(b.nombre) + ":</b> " + money(b.monto) + (b.f === "mensual" ? " cada mes" : "") + ".</p>";
    var fila = cur().gastos.filter(function (r) { return r.dia > 0 && nrm(r.concepto || "") === nrm(b.nombre || ""); })[0];
    if (!e.pagado && e.dias > 0 && fila && fila.plan > 0 && fila.real >= fila.plan) h += "<p>El de este mes ya está pagado. El próximo vence el " + fechaLarga(e.due) + ".</p>";
    else if (e.pagado) h += "<p>El de este mes ya está pagado." + (e.prox ? " El próximo es el " + fechaLarga(e.prox) + "." : "") + "</p>";
    else if (e.dias < 0) h += "<p>Se venció el " + fechaLarga(e.due) + ". Págalo cuanto antes para no pagar recargos.</p>";
    else h += "<p>Vence el " + fechaLarga(e.due) + (e.dias === 0 ? ", hoy" : e.dias === 1 ? ", mañana" : ", en " + plural(e.dias, "día")) + ".</p>";
    return { html: h, chips: e.pagado ? ["¿Qué tengo que pagar?"] : ["Ya lo pagué", "¿Qué tengo que pagar?"] };
  };
  // El gasto más grande: Si los pagos del mes pesan más que lo anotado uno por uno, se dice primero
  var _prMayor3 = PR_R.mayor;
  PR_R.mayor = function (q) {
    var r = _prMayor3(q), t = totalsOf(cur()), mv = prMovsMes(), max = mv.reduce(function (a, x) { return Math.max(a, x.m); }, 0);
    var ids = Object.keys(t.byCat).filter(function (id) { return id !== "ahorro" && t.byCat[id].real > 0; }).sort(function (a, b) { return t.byCat[b].real - t.byCat[a].real; });
    if (mv.length && ids.length && t.byCat[ids[0]].real > max * 2) {
      var fila = cur().gastos.filter(function (g) { return g.cat === ids[0] && g.dia > 0; }).sort(function (a, b) { return b.real - a.real; })[0];
      r.html = "<p>Lo que más se lleva este mes es <b>" + esc(fila && fila.concepto ? cap(fila.concepto) : prCatNombre(ids[0])) + "</b>" + (fila && fila.concepto ? " (" + esc(prCatNombre(ids[0]).toLowerCase()) + ")" : "") + ", con " + money(t.byCat[ids[0]].real) + ".</p><p>De lo que anotaste uno por uno:</p>" + r.html.replace("Tu gasto más grande del mes fue", "Tu gasto más grande anotado uno por uno fue");
    }
    return r;
  };
  // ¿Suscripciones? Si no hay cobros repetidos, lo del presupuesto
  var _prSubs3 = PR_R.suscripciones;
  PR_R.suscripciones = function (q) {
    var r = _prSubs3(q), c = totalsOf(cur()).byCat.suscripciones;
    if (r && /No encuentro cobros/.test(r.html) && c && (c.plan > 0 || c.real > 0))
      r.html = "<p>En tu presupuesto, las suscripciones llevan <b>" + money(c.real) + "</b> este mes" + (c.plan ? " de " + money(c.plan) + " planeados" : "") + " (" + money((c.real || c.plan) * 12) + " al año).</p><p>Si las anotas en Tus suscripciones, te aviso antes de cada cobro y te digo cuáles casi no usas.</p>";
    return r;
  };
