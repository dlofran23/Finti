  // ===================== El asesor empieza preguntando (18 de diciembre de 2026) =====================
  // Antes, al entrar a Pregúntale, Finti mostraba de una vez un informe: Puntaje, cifras, listas y un consejo. El dueño
  // pidió que el asesor empiece con preguntas, porque un informe así no se entiende. Ahora abre con una charla corta:
  // Una idea por mensaje y cada mensaje termina en una pregunta con dos a cuatro respuestas para tocar (también se puede
  // escribir). Con los datos de ejemplo lo aclara una vez, en el saludo. Primero lo urgente (un pago vencido o que vence hoy o mañana), luego cómo sientes la plata, qué te importa
  // más, un solo dato en palabras sencillas y el paso siguiente, que lleva a una respuesta que Pregúntale ya sabe dar.
  // El informe completo sigue a un toque ("Ver todo mi mes"). Todo se calcula en el teléfono; nada sale de aquí.

  var PR_VER_TODO = "Ver todo mi mes", PR_SI = /^(si|sii|claro|dale|de una|hagale|ok|okey|bueno|listo|por favor|muestramelo|muestrame|bueno dale)\b/, PR_NO = /^(no|nop|nel|despues|ahora no|mejor no|todavia no|aun no)\b/;

  // Los números de la charla salen de los mismos cálculos del informe y de Análisis: Nunca se contradicen.
  function prChDatos() {
    var t = totalsOf(cur()), ing = t.ingReal || t.ingPlan, k = prHoyK(), actual = state.mes === k;
    var sinDatos = !state.ejemplo && !t.ingPlan && !t.ingReal && !t.gasPlan && !t.gasReal && !state.movs.length;
    var pagos = actual && !sinDatos ? prPagosPendientes(7) : [];
    var ds = (state.deudas || []).filter(function (d) { return d.saldo > 0; }).sort(function (a, b) { return (b.tasa || 0) - (a.tasa || 0); });
    return { t: t, ing: ing, actual: actual, sinDatos: sinDatos, u: sinDatos ? { actual: false, centro: 0 } : actual ? prCierreUno() : { actual: false, centro: t.saldo },
      dv: prDesvios(t), urg: pagos.filter(function (x) { return x.dias <= 1; })[0] || null, deudas: ds, c: prColchon(), tasa: ing > 0 ? t.ahorro / ing : 0 };
  }

  // Cada paso deja sus respuestas posibles: [texto del botón, expresión para lo escrito, qué hacer]
  function prChPaso(html, ops, extra) {
    PR.charla.ops = ops; PR.charla.mostrar = true;
    // La pregunta del final se destaca: Es lo que Finti espera que respondas
    html = html.replace(/<p>((?:(?!<p>)[\s\S])*\?)<\/p>$/, '<p class="pr-pregunta">$1</p>');
    if (!extra || extra.verTodo !== false) ops.push([PR_VER_TODO, /^(ver |muestrame |dame )?(todo|todo (mi|el) mes|el informe|el resumen completo|todo el panorama)$/, prChTodo]);
    return { html: html, chips: ops.map(function (o) { return o[0]; }) };
  }
  function prChTodo() {
    PR.charla = null;
    var r = prPanorama(), h = r.html.replace(/^<p>[\s\S]*?Así va tu plata/, "<p>Así va tu plata");   // a mitad de la charla no se saluda otra vez
    PR.ultIntent = "panorama"; PR.ultima = { html: h, intent: "panorama" };
    return { html: h, chips: r.chips };
  }
  // Lleva la charla a una respuesta que Pregúntale ya sabe dar
  function prChIr(pregunta) { return function () { PR.charla = null; return _prResponderSinCharla(pregunta); }; }

  // ---------- 1. Lo urgente y cómo te sientes ----------
  function prChInicio() {
    var sal = prSaludoHora(), d = prChDatos();
    PR.charla = { d: d };
    if (d.sinDatos) return prChPaso("<p>" + sal.hola + ". Soy Finti, y estoy aquí para ayudarte con tu plata.</p><p>Todavía no conozco tus números, así que empecemos por ti: ¿Qué te gustaría lograr?</p>", [
      ["Que me alcance el mes", /(alcan|fin de mes|llegar|quincena)/, prChSinDatos("Que te alcance el mes es lo primero")],
      ["Ahorrar", /ahorr/, prChSinDatos("Ahorrar es una gran meta")],
      ["Salir de deudas", /(deud|tarjeta|credito|cuota|prestamo)/, prChSinDatos("Salir de deudas se puede, paso a paso")],
      ["Saber en qué se me va", /(se me va|en que (gasto|se va))/, prChSinDatos("Saber en qué se te va es el mejor comienzo")]], { verTodo: false });
    if (d.urg) {
      var x = d.urg, cuando = x.dias < 0 ? "venció hace " + prDiasTxt(-x.dias) : x.dias === 0 ? "vence hoy" : "vence mañana";
      return prChPaso("<p>" + sal.hola + ". Antes de todo, una pregunta rápida: <b>" + esc(x.nombre) + "</b> (" + money(x.monto) + ") " + cuando + ". ¿Ya lo pagaste?</p>" + prAviso(), [
        ["Sí, ya lo pagué", /^(si|ya)\b/, function () {
          var r = _prResponderSinCharla("Ya pagué " + x.nombre), a = prChAnimo("<p>Y mientras tanto, cuéntame: ¿Cómo sientes la plata este mes?</p>");
          a.html = (r && r.html && !r.noEntendi ? r.html : "<p>¡Bien! Márcalo como pagado en tus pagos para que tus cifras cuadren.</p>") + a.html; return a; }],
        ["Todavía no", PR_NO, function () { return prChAnimo("<p>Listo. Tenlo presente: Pagarlo a tiempo te evita intereses y recargos.</p><p>Ahora cuéntame: ¿Cómo sientes la plata este mes?</p>"); }]], { verTodo: false });
    }
    return prChAnimo("<p>" + sal.hola + ". Antes de mostrarte números, cuéntame: ¿Cómo sientes la plata este mes?</p>" + prAviso());
  }
  function prChAnimo(html) {
    return prChPaso(html, [
      ["Me alcanza bien", /^(bien|muy bien|me alcanza|alcanza|tranquil|chevere|bacano|super|excelente|normal|todo bien|relajad)/, prChTema("bien")],
      ["Un poco apretada", /(apretad|justo|justa|\bmal\b|no (muy |tan )?bien|preocupad|estresad|no me alcanza|regular|mas o menos|ahogad|corto|corta|pelad|asustad)/, prChTema("apretado")],
      ["No sé, por eso vengo", /(no se|ni idea|no tengo idea|dime tu|no estoy segur|por eso vengo)/, prChTema("nose")]]);
  }
  function prChSinDatos(eco) {
    return function () {
      return prChPaso("<p>" + eco + ". Para ayudarte de verdad necesito saber cuánto te entra al mes y en qué se te va. Son cuatro preguntas y menos de un minuto.</p><p>¿Lo armamos ya?</p>", [
        ["Sí, armémoslo", PR_SI, function () { PR.charla = null; setTimeout(abrirInicio, reduceMotion ? 0 : 450); return { html: "<p>¡Listo! Te abro tu presupuesto en cuatro pasos.</p>", chips: [] }; }],
        ["Ahora no", PR_NO, function () { PR.charla = null; return { html: "<p>Listo. Cuando quieras, aquí estoy. También me puedes contar un gasto como se lo dirías a un amigo: \"Gasté $ 20.000 en el almuerzo\".</p>", chips: ["¿Qué puedo preguntarte?"] }; }]], { verTodo: false });
    };
  }

  // ---------- 2. Qué te importa más ----------
  function prChTema(animo) {
    return function () {
      var d = PR.charla.d; PR.charla.animo = animo;
      var eco = animo === "bien" ? "¡Qué bien! Entonces miremos juntos que siga así." : animo === "apretado" ? "Te entiendo. Mirarlo a tiempo ya es un buen paso, y lo vamos a hacer juntos." : "Para eso estoy. Lo vemos paso a paso y sin enredos.";
      var ops = [["Llegar bien a fin de mes", /(fin de mes|alcan|llegar|quincena|cierr)/, prChFinMes], ["Saber en qué se me va", /(se me va|en que (gasto|se va)|gastos?\b)/, prChEnQue], ["Ahorrar más", /ahorr/, prChAhorrar]];
      if (d.deudas.length) ops.push(["Mis deudas", /(deud|tarjeta|credito|cuota|prestamo|intereses)/, prChDeudas]);
      else ops.push(["Tener un colchón", /(colchon|imprevist|emergencia)/, prChIr("¿Tengo fondo de emergencia?")]);
      return prChPaso("<p>" + eco + "</p><p>¿Qué te importa más ahora?</p>", ops);
    };
  }

  // ---------- 3. Un solo dato, en palabras sencillas, y el paso siguiente ----------
  function prChFinMes() {
    var d = PR.charla.d, u = d.u;
    if (!u.actual) return prChPaso("<p>" + esc(monthLabel(state.mes)) + (state.mes >= nowKey() ? " va" : " cerró") + " con un saldo de <b>" + money(d.t.saldo) + "</b>.</p>" + "<p>¿Qué quieres revisar?</p>",
      [["¿En qué gasto más?", /^$/, prChIr("¿En qué gasto más?")]]);
    if (u.centro < 0) {
      var calma = PR.charla.animo === "bien" ? "Me alegra que lo sientas así. Te cuento algo con calma: " : "Te cuento lo más importante: ";
      return prChPaso("<p>" + calma + "Si sigues gastando como hasta hoy, al final del mes te faltarían unos <b>" + prMil(u.centro) + "</b>.</p>" + "<p>Todavía estás a tiempo. ¿Quieres que veamos cómo evitarlo?</p>", [
        ["Sí, muéstrame", PR_SI, prChEvitar], ["¿De dónde sale esa cifra?", /(de donde|por que|como (lo )?(sabes|calculaste)|explica)/, prChDeDonde]]);
    }
    return prChPaso("<p>¡Buenas noticias! Si sigues así, terminas el mes con unos <b>" + prMil(u.centro) + "</b> a favor.</p>" + "<p>¿Quieres saber cuánto puedes gastar al día para que siga así?</p>", [
      ["Sí, muéstrame", PR_SI, prChIr("¿Cuánto puedo gastar hoy?")], ["¿Qué hago con lo que me sobra?", /(sobra|invert|que hago)/, prChIr("¿Debería invertir?")]]);
  }
  function prChDeDonde() {
    var d = PR.charla.d, u = d.u, hoy = new Date(), h;
    if (u.P) h = "<p>Hasta hoy, día " + hoy.getDate() + " del mes, llevas <b>" + money(u.P.real) + "</b> gastados. Si sigues a ese ritmo y sumas los pagos fijos que aún no salen, el mes te costaría unos " + prMil(u.P.proy) + ", y te entran " + money(u.P.ing) + ".</p><p>Esa diferencia es lo que te faltaría.</p>";
    else h = "<p>Sale de lo que llevas gastado, de tu ritmo de cada día y de los pagos fijos que aún no salen, frente a lo que te entra en el mes.</p>";
    return prChPaso(h + "<p>¿Vemos cómo evitarlo?</p>", [["Sí, muéstrame", PR_SI, prChEvitar], ["Ahora no", PR_NO, prChListo]]);
  }
  function prChEvitar() {
    var d = PR.charla.d, hoy = new Date(), quedan = Math.max(1, dim(hoy.getFullYear(), hoy.getMonth() + 1) - hoy.getDate()), menos = Math.ceil(-d.u.centro / quedan / 1000) * 1000;
    var h = "<p>Lo más sencillo: Gastar unos <b>" + money(menos) + " menos al día</b> en lo del día a día, de aquí a fin de mes.</p>";
    if (d.dv.length) h += "<p>Donde más fácil se nota es en " + esc(prCatNombre(d.dv[0].id)) + ", que ya va " + money(d.dv[0].ex) + " por encima de lo que planeaste.</p>";
    var sim = d.dv.length ? "¿Cuánto me ahorro si recorto " + prCatNombre(d.dv[0].id) + " un 20 %?" : "¿En qué gasto más?";
    PR.charla = null;
    return { html: h + "<p>¿Qué quieres ver ahora?</p>", chips: ["¿Cuánto puedo gastar hoy?", sim, PR_VER_TODO] };
  }
  function prChEnQue() {
    var d = PR.charla.d, t = d.t;
    if (d.dv.length) {
      var x = d.dv[0], nom = prCatNombre(x.id);
      return prChPaso("<p>Donde más te pasaste de lo que planeaste es en <b>" + esc(nom) + "</b>: Llevas " + money(x.real) + " y habías pensado en " + money(x.plan) + ".</p>" + "<p>¿Sientes que ese gasto valió la pena?</p>", [
        ["Sí, lo valió", /^(si|valio|lo valio|claro|me gusto|obvio)/, function () { PR.charla = null; return { html: "<p>¡Bien! Gastar en lo que te hace feliz también cuenta. Lo sano es subirle el plan a " + esc(nom) + " y bajarlo en algo que te importe menos, para que el mes cuadre.</p><p>¿Qué quieres ver ahora?</p>", chips: ["¿En qué gasto más?", "¿Cuánto puedo gastar hoy?", PR_VER_TODO] }; }],
        ["No tanto", /^(no|la verdad no|para nada|un poco|mas o menos)/, function () {
          return prChPaso("<p>Entonces ahí tienes tu ajuste más fácil, sin dejar de darte gustos.</p><p>¿Te muestro cuánto te ahorras si gastas un 20 % menos ahí?</p>", [["Sí, muéstrame", PR_SI, prChIr("¿Cuánto me ahorro si recorto " + nom + " un 20 %?")], ["Ahora no", PR_NO, prChListo]]); }]]);
    }
    var ids = Object.keys(t.byCat).filter(function (id) { return id !== "ahorro" && t.byCat[id].real > 0; }).sort(function (a, b) { return t.byCat[b].real - t.byCat[a].real; });
    if (!ids.length) { PR.charla = null; return { html: "<p>Todavía no tienes gastos anotados este mes. Cuéntame uno, como \"Gasté $ 20.000 en el almuerzo\", y te voy mostrando en qué se te va.</p>", chips: ["¿Qué puedo preguntarte?"] }; }
    var top = ids[0], pc = d.t.gasReal > 0 ? t.byCat[top].real / d.t.gasReal : 0;
    return prChPaso("<p>Lo que más se lleva tu plata este mes es <b>" + esc(prCatNombre(top)) + "</b>: " + money(t.byCat[top].real) + (pc ? ", " + prPct(pc) + " de lo que gastas" : "") + ".</p>" + "<p>¿Te muestro el resto, de mayor a menor?</p>",
      [["Sí, muéstrame", PR_SI, prChIr("¿En qué gasto más?")], ["Ahora no", PR_NO, prChListo]]);
  }
  function prChAhorrar() {
    var d = PR.charla.d, h = "";
    if (d.ing > 0 && d.t.ahorro > 0) h = "<p>Este mes vas ahorrando <b>" + money(d.t.ahorro) + "</b>, el " + prPct(d.tasa) + " de lo que te entra. " + (d.tasa >= 0.2 ? "¡Eso está muy bien!" : d.tasa >= 0.1 ? "Vas bien." : "Se puede mejorar, y es más fácil de lo que parece.") + "</p>";
    else if (d.ing > 0) h = "<p>Este mes todavía no has apartado nada para ahorrar. No pasa nada: Se empieza con poco.</p>";
    return prChPaso(h + "<p>¿Para qué te gustaría ahorrar?</p>", [
      ["Un colchón para imprevistos", /(colchon|imprevist|emergencia)/, prChIr("¿Tengo fondo de emergencia?")],
      ["Algo que quiero comprar", /(compr|viaje|carro|moto|casa|celular|regalo|algo)/, function () { PR.charla = null; PR.espera = { tipo: "monto", intent: "planAhorro" }; return { html: "<p>¡Buena idea! ¿Cuánto cuesta lo que quieres?</p>", chips: ["$ 500.000", "$ 1.000.000", "$ 3.000.000"] }; }],
      ["Todavía no sé", /(no se|ni idea|todavia no|no estoy segur)/, function () {
        return prChPaso("<p>Te propongo empezar por un colchón para imprevistos: Es la plata que te salva cuando algo se daña o te falta trabajo, sin tener que endeudarte.</p><p>¿Miramos cómo va el tuyo?</p>", [["Sí, muéstrame", PR_SI, prChIr("¿Tengo fondo de emergencia?")], ["Ahora no", PR_NO, prChListo]]); }]]);
  }
  function prChDeudas() {
    var d = PR.charla.d, x = d.deudas[0];
    var h = x.tasa > 0 ? "<p>La deuda que más te cuesta es <b>" + esc(x.nombre || "tu deuda") + "</b>: Te cobra " + String(x.tasa).replace(".", ",") + " % de interés al año. Cada peso extra que le abones es plata que dejas de regalarle al banco.</p>"
      : "<p>Hoy debes <b>" + money(d.deudas.reduce(function (a, y) { return a + y.saldo; }, 0)) + "</b> en total.</p>";
    return prChPaso(h + "<p>¿Quieres saber en cuánto tiempo terminas de pagar?</p>", [
      ["Sí, muéstrame", PR_SI, prChIr("¿En cuánto tiempo pago mis deudas?")], ["¿Cuánto pago de intereses?", /interes/, prChIr("¿Cuánto pago de intereses?")]]);
  }
  function prChListo() { PR.charla = null; return { html: "<p>Listo. ¿Qué más quieres revisar?</p>", chips: ["¿Cuánto puedo gastar hoy?", "¿En qué gasto más?", PR_VER_TODO] }; }

  // ---------- 4. Cómo encaja en la conversación ----------
  // Lo que se toca o se escribe pasa primero por la charla. Si no es una de sus respuestas, la charla termina y
  // Pregúntale responde como siempre.
  var _prResponderSinCharla = prResponder;
  prResponder = function (texto) {
    var ch = PR.charla;
    if (ch && ch.ops) {
      // Lo escrito cuenta como respuesta solo si es corto ("mal", "las deudas"): Una pregunta larga va a Pregúntale
      var t = prNorm(texto), corta = t.split(" ").length <= 6;
      var op = ch.ops.filter(function (o) { return prNorm(o[0]) === t; })[0] || (corta ? ch.ops.filter(function (o) { return o[1].test(t); })[0] : null);
      if (op) { ch.ops = null; PR.ultIntent = "charla"; var r = op[2](); if (r && r.html && PR.ultIntent === "charla") PR.ultima = { html: r.html, intent: "charla" }; return r; }
      if (t === prNorm(PR_VER_TODO)) return prChTodo();
      PR.charla = null;
    }
    if (prNorm(texto) === prNorm(PR_VER_TODO)) return prChTodo();
    return _prResponderSinCharla(texto);
  };
  // Las respuestas de la charla van como botones grandes, en dos columnas; las demás, como siempre
  var _prChipsSinCharla = prChips;
  prChips = function (lista, guia) {
    var box = $("pr-chips"); box.classList.remove("respuestas");
    if (!(PR.charla && PR.charla.mostrar && PR.charla.ops)) return _prChipsSinCharla(lista, guia);
    PR.charla.mostrar = false; box.classList.remove("bienvenida"); box.classList.add("respuestas");
    box.innerHTML = PR.charla.ops.map(function (o) { return '<button type="button" class="pr-chip' + (o[0] === PR_VER_TODO ? " secundaria" : "") + '">' + esc(o[0]) + "</button>"; }).join("");
  };
  // Al entrar: La charla empieza sola. Mientras no hayas respondido, se rehace cada vez para que salga con lo de ahora.
  prEntrar = function () {
    var log = $("pr-log"), solo = log.children.length === 1 && log.querySelector(".pr-charla-ini");
    if (PR.conPregunta) { PR.conPregunta = false; if (!log.children.length) PR.charla = null; }
    else if (!log.children.length || solo) {
      log.innerHTML = ""; PR.ctx = null; PR.espera = null;
      var r = prChInicio(), b = prBurbuja(prConCifra(r.html), "app");
      b.classList.add("pr-charla-ini"); PR.ultima = { html: r.html, intent: "charla" }; prChips(r.chips);
    }
    sipsaCargar(); genteCargar();   // precios públicos del DANE y de la gente (no envía nada tuyo)
  };
  // Si llegas con una pregunta (desde Inicio o un atajo), Finti la responde de una vez, sin la charla de entrada
  var _abrirPreguntasSinCharla = abrirPreguntas;
  abrirPreguntas = function (texto) { if (texto && String(texto).trim()) PR.conPregunta = true; return _abrirPreguntasSinCharla(texto); };
  var _prReiniciarSinCharla = window.FinPreguntas.reiniciar;
  window.FinPreguntas.reiniciar = function () { PR.charla = null; return _prReiniciarSinCharla(); };
