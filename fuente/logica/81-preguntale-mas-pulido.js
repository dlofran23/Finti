  // ===================== Pregúntale, más pulido (21 de diciembre de 2026) =====================
  // El dueño pidió seguir puliendo Pregúntale "lo más que se pueda". Se probó con 65 frases nuevas, de las que la gente
  // escribe de verdad, y aquí se arregla lo que salió mal:
  // 1. Una pregunta con un monto no es un gasto: "Debo 2 palos en la tarjeta, ¿qué hago?" pide un consejo, no anotar.
  // 2. ¿Y si…? de verdad: "¿Y si gasto 20 % menos en salidas?", "¿y si me suben el sueldo 300 mil?".
  // 3. Los números que dice la persona: "Tengo 50 lucas hasta el 30, ¿sobrevivo?".
  // 4. Momentos difíciles: "Perdí el trabajo", "¿cuánto aguanto sin trabajo?".
  // 5. Seguimientos: "¿Por qué tan poquito?", "no, me refiero a la semana", "¿y si invito a mi novia?", "¿y cómo lo bajo?".
  // 6. Respuestas más cortas: Un consejo a la vez con "Otro consejo", y el aviso de los números del ejemplo una sola vez.
  // Todo se calcula en el dispositivo, con los números de la persona.

  // El corrector no debe cambiar estas palabras por otras parecidas ("endeudarme" no es "endeudado")
  "endeudar endeudarme endeudarse endeudo endeudaria despidieron desempleado desempleada liquidacion cesantias sobrevivo sobrevivir aguanto aguantaria olvidalo"
    .split(" ").forEach(function (w) { if (PR_VOCAB.indexOf(w) < 0) PR_VOCAB.push(w); });

  function puT(texto) { return prNorm(typeof prFormaComun === "function" ? prFormaComun(texto) : texto); }
  function puCien(v) { return money(Math.floor(Math.max(0, v) / 100) * 100); }
  function puMesesTxt(x) {   // "unos 2,5 meses", "un mes"; menos de un mes, en semanas
    if (x < 1) { var s = Math.max(1, Math.round(x * 4.3)); return s === 1 ? "una semana" : s >= 4 ? "casi un mes" : "unas " + s + " semanas"; }
    var r = Math.round(x * 10) / 10; return r === 1 ? "un mes" : "unos " + String(r).replace(".", ",") + " meses";
  }
  function puIng() { var t = totalsOf(cur()); return t.ingReal || t.ingPlan || 0; }
  function puGustosMes() {   // lo planeado (o gastado, si es más) en gustos al mes
    var g = 0; cur().gastos.forEach(function (r) { var c = catById(r.cat); if (c && c.group === "gus") g += Math.max(r.plan, r.real); }); return g;
  }
  function puCuota(saldo, ea, meses) { return FinCalc.cuotaFija(saldo, Math.pow(1 + ea / 100, 1 / 12) - 1, meses); }
  function puCuotas() { return (state.deudas || []).reduce(function (a, d) { return a + (d.saldo > 0 ? d.cuota || 0 : 0); }, 0); }
  function puSeguir(pregunta) { return prLSeguir(pregunta); }

  // ---------- 1. Una pregunta con un monto no es un gasto ----------
  function puDeudaDicha(s) {
    var m = s.montos[0], tarjeta = /\btarjeta/.test(s.t);
    var d = (state.deudas || []).filter(function (x) { return x.saldo > 0 && (!tarjeta || /tarjeta|credito/i.test(x.nombre || "")); }).sort(function (a, b) { return (b.tasa || 0) - (a.tasa || 0); })[0];
    var tasa = d && d.tasa, h = prLEntendi("Debes " + money(m) + (tarjeta ? " en la tarjeta" : "") + " y quieres saber qué hacer.");
    h += "<p>De las deudas se sale, paso a paso." + (tasa ? " A un " + prLTasaTxt(tasa) + " % E. A., como " + esc(d.nombre || "tu deuda") + ", esa plata te cobra unos <b>" + prMil(m * prLTasaMes(tasa)) + " al mes</b> solo de intereses." : "") + "</p>";
    var c12 = tasa ? puCuota(m, tasa, 12) : 0, lis = [];
    lis.push("<li><b>No le sumes compras nuevas</b>" + (tarjeta ? ": Mientras la pagas, usa débito o efectivo." : ": Mientras la pagas, no saques otro crédito.") + "</li>");
    lis.push("<li><b>Paga más que el mínimo</b>: " + (c12 ? "Con unos " + money(Math.ceil(c12 / 1000) * 1000) + " al mes sales en un año." : "El mínimo casi todo se va en intereses. Lo que pongas de más baja la deuda de verdad.") + "</li>");
    if ((state.deudas || []).filter(function (x) { return x.saldo > 0; }).length > 1) lis.push("<li><b>Todo lo extra, a la de mayor interés</b>: Así pagas menos en total.</li>");
    if (!d) lis.push("<li><b>Anótala en Metas</b>, en \"Plan para salir de deudas\", con su tasa y su cuota: Te muestro mes a mes cuándo sales.</li>");
    return { html: h + "<ol class=\"pr-lista\">" + lis.join("") + "</ol>", chips: ["¿Cómo salgo más rápido de las deudas?", "¿En qué gasto más?"] };
  }
  var PU_EXTRA = /\b(prima|bono|bonificacion|cesantias|liquidacion|aguinaldo|herencia|premio|plata extra|extra|devolucion|retroactivo|utilidades|regalo de plata)\b/;
  function puExtra(m, que) {
    var r = puSeguir("¿Qué hago con " + m + " extra?");
    return { html: prLEntendi("Te " + (que === "la liquidación" || que === "la prima" || que === "la devolución" ? "llegó " : "llegaron ") + que + " de " + money(m) + " y quieres saber qué hacer con " + (/^las /.test(que) ? "ellas" : /^los |^el /.test(que) ? "eso" : "ella") + ".") + r.html, chips: r.chips };
  }
  function puQueExtra(t) {
    var k = (PU_EXTRA.exec(t) || [, "extra"])[1];
    return { prima: "la prima", bono: "un bono", bonificacion: "una bonificación", cesantias: "las cesantías", liquidacion: "la liquidación", aguinaldo: "el aguinaldo", herencia: "una herencia", premio: "un premio", devolucion: "la devolución", retroactivo: "el retroactivo", utilidades: "las utilidades" }[k] || "una plata extra";
  }

  // ---------- 2. ¿Y si…? ----------
  function puSubeSueldo(s, A, pct) {
    var ing = puIng(), neto = Math.round(A * 0.92 / 1000) * 1000;
    var h = prLEntendi("Quieres saber qué cambia si te suben " + (pct ? "el sueldo un " + prPct(pct) : money(A) + " al mes") + ".")
      + "<p>Te entrarían unos <b>" + money(ing + A) + " al mes</b>" + (ing ? " en vez de " + money(ing) : "") + ". Si es sueldo de empleado, te llegan unos <b>" + money(neto) + " más</b>, porque el 8 % se va en salud y pensión.</p>"
      + "<p>Si mantienes tus gastos como hoy, esa plata queda libre: " + money(neto * 6) + " en seis meses y <b>" + money(neto * 12) + " en un año</b>.</p>" + prEfectoAhorro(neto)
      + "<p>El truco: Apártala apenas llegue, antes de que el día a día se la coma.</p>";
    return { html: h, chips: ["¿Cuánto debería ahorrar al mes?", "¿En qué gasto más?"] };
  }

  // ---------- 3. Los números que dice la persona ----------
  var PU_DIAS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
  function puDiasHasta(t) {   // días que faltan hasta la fecha que dice, sin contar ese día (ese día le pagan)
    var hoy = d0(), d = hoy.getDate(), fin = dim(hoy.getFullYear(), hoy.getMonth() + 1), m;
    if ((m = /\b(\d{1,3}) dias\b/.exec(t))) return { n: +m[1], txt: plural(+m[1], "día") };
    if ((m = /\bhasta el (\d{1,2})\b/.exec(t)) && +m[1] >= 1 && +m[1] <= 31) { var a = +m[1], n = a > d ? a - d : fin - d + a; return { n: n, txt: "hasta el " + a }; }
    if (/\b(fin|final|ultimo) de(l)? mes\b/.test(t)) return { n: fin - d + 1, txt: "hasta fin de mes" };
    if (/\b(quincena|que me paguen|el pago|me pagan)\b/.test(t)) { var q = d < 15 ? 15 : fin; return { n: Math.max(1, q - d), txt: "hasta la quincena" }; }
    for (var i = 0; i < 7; i++) if (new RegExp("\\bhasta el " + PU_DIAS[i] + "\\b").test(t)) { var k = (i - hoy.getDay() + 7) % 7 || 7; return { n: k, txt: "hasta el " + ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"][i] }; }
    return null;
  }
  function puTengoHasta(m, dh) {
    var dia = m / dh.n, hoy = d0(), lim = new Date(hoy); lim.setDate(lim.getDate() + dh.n);
    var pend = prPagosPendientes(dh.n).filter(function (b) { return b.due < lim; }), sumaP = pend.reduce(function (a, b) { return a + b.monto; }, 0);
    var h = prLEntendi("Tienes " + money(m) + " " + dh.txt + " y quieres saber si te alcanza.")
      + "<p>Son " + plural(dh.n, "día") + ": Tienes unos <b>" + puCien(dia) + " al día</b>.</p>";
    var nivel = dia >= 20000 ? "<b>Sí, con calma.</b> Te da para lo de todos los días y algún gusto pequeño." : dia >= 8000 ? "<b>Sí se puede, pero justo.</b> Con orden llegas bien." : "<b>Se puede, pero muy apretado.</b> Vamos a cuidar cada peso.";
    h += "<p>" + nivel + "</p>";
    if (pend.length) h += "<p>Ojo: " + cap(pend.slice(0, 3).map(function (b) { return esc(b.nombre) + " (" + money(b.monto) + ", " + (b.dias < 0 ? "ya venció" : "vence el " + b.due.getDate()) + ")"; }).join(", ")) + (sumaP >= m ? ". Si esos pagos salen de estos " + money(m) + ", no alcanza: Mira si hay otra plata para cubrirlos o pide pagarlos unos días después.</p>" : ". Si salen de esta plata, te quedan unos " + puCien((m - sumaP) / dh.n) + " al día.</p>");
    if (dia < 20000) h += "<ul class=\"pr-lista\"><li><b>Primero lo básico</b>: Comida de la casa y transporte. Un mercado pequeño de una vez rinde más que comprar a diario.</li>"
      + "<li><b>Pausa los gustos</b>: Domicilios, salidas y compras pueden esperar al pago.</li>"
      + "<li><b>Mira tu tope cada mañana</b>: Si un día gastas menos, lo que sobra te queda para los demás.</li>"
      + (dia < 8000 ? "<li><b>Si te falta</b>, pide un adelanto o un préstamo pequeño a alguien de confianza, nunca un gota a gota.</li>" : "") + "</ul>";
    return { html: h, chips: ["¿Qué tengo que pagar?", "¿Cuánto puedo gastar hoy?"] };
  }
  function puHabito(precio, que) {
    var mes = precio * 30, ano = precio * 365, menos = precio * 3 * 52;
    return { html: "<p>" + cap(que) + " de <b>" + money(precio) + "</b> todos los días son <b>" + money(mes) + " al mes</b> y <b>" + money(ano) + " al año</b>.</p>"
      + "<p>No se trata de dejarlo: Si es tu gusto, disfrútalo. Si es por costumbre, con 3 días menos a la semana te ahorras unos <b>" + money(menos) + " al año</b>.</p>",
      chips: ["¿En qué gasto más?", "¿Cuánto debería ahorrar al mes?"] };
  }
  var PU_HABITOS = { cafe: "un café", tinto: "un tinto", almuerzo: "un almuerzo", cigarrillo: "los cigarrillos", cigarrillos: "los cigarrillos", cerveza: "una cerveza", gaseosa: "una gaseosa", empanada: "una empanada", pasaje: "el pasaje", bus: "el bus", snack: "un snack", mecato: "el mecato", jugo: "un jugo", pan: "el pan", arepa: "una arepa", desayuno: "un desayuno", domicilio: "un domicilio" };

  // ---------- 4. Momentos difíciles ----------
  function puAguante() {
    var c = prColchon(), nec = c.nec || 0, meses = nec ? c.tiene / nec : 0;
    return { c: c, nec: nec, meses: meses };
  }
  function puSinTrabajo() {
    var a = puAguante(), gus = puGustosMes(), d = (state.deudas || []).filter(function (x) { return x.saldo > 0; }), lis = [];
    lis.push("<li><b>Tu colchón</b>: " + (a.c.tiene > 0 && a.nec ? "Con " + money(a.c.tiene) + " ahorrados y " + money(a.nec) + " de gastos necesarios al mes, aguantas <b>" + puMesesTxt(a.meses) + "</b>." : "Hoy no tienes ahorros anotados, así que lo primero es cuidar cada peso de lo que te pagan al salir.") + "</li>");
    lis.push("<li><b>Tu liquidación</b>: Revisa que te paguen lo que falta del sueldo, la prima, las vacaciones y las cesantías del tiempo trabajado. Las cesantías las puedes retirar al quedar sin empleo.</li>");
    lis.push("<li><b>Tu caja de compensación</b>: Pregunta por el subsidio al desempleo (Mecanismo de Protección al Cesante). Puede cubrirte la salud y la pensión unos meses.</li>");
    lis.push("<li><b>Baja a lo necesario</b>: Pausa los gustos" + (gus ? " (unos " + prMil(gus) + " al mes)" : "") + " y las suscripciones mientras llega otro ingreso.</li>");
    if (d.length) lis.push("<li><b>Tus deudas</b>: Llama a tu banco antes de atrasarte. Muchas veces dan un periodo de gracia o bajan la cuota.</li>");
    return { html: "<p>Lo siento mucho. Es un golpe duro, y se puede pasar con un plan. Vamos por partes:</p><ol class=\"pr-lista\">" + lis.join("") + "</ol><p>Aquí sigo para ayudarte a ajustar el mes cuando lo necesites.</p>",
      chips: ["¿Qué tengo que pagar?", "¿Tengo fondo de emergencia?"] };
  }
  function puCuantoAguanto() {
    var a = puAguante(), h;
    if (!a.nec) return { html: "<p>Para decírtelo necesito tu presupuesto: Con tus gastos necesarios del mes te digo cuántos meses aguantas con lo que tienes ahorrado.</p>", chips: ["¿Tengo fondo de emergencia?"] };
    h = "<p>Con lo que tienes ahorrado (" + money(a.c.tiene) + ") y tus gastos necesarios de " + money(a.nec) + " al mes, aguantarías <b>" + puMesesTxt(a.meses) + "</b> sin ingresos.</p>";
    if (a.meses < 3) { var falta = Math.max(0, a.nec * 3 - a.c.tiene); h += "<p>Lo recomendado son de 3 a 6 meses. Para llegar a 3 te faltan " + prMil(falta) + ": Con " + money(Math.ceil(falta / 12 / 1000) * 1000) + " al mes lo logras en un año.</p>"; }
    else h += "<p>¡Tienes un buen colchón! Lo recomendado son de 3 a 6 meses.</p>";
    h += "<p>Y si llega a pasar, también cuentas con tus cesantías y con el subsidio al desempleo de tu caja de compensación.</p>";
    return { html: h, chips: ["¿Tengo fondo de emergencia?", "¿Cuánto debería ahorrar al mes?"] };
  }

  // ---------- 5. Seguimientos ----------
  function puPorQuePoco() {
    var hp = hoyPuedes(totalsOf(cur()));
    if (!hp || !hp.plan) return null;
    var usado = hp.plan - hp.resto, dv = prDesvios(totalsOf(cur())).filter(function (x) { var c = catById(x.id); return c && c.group !== "aho"; });
    var h = "<p>Porque ya usaste buena parte del día a día: De los <b>" + money(hp.plan) + "</b> que planeaste este mes para lo que no tiene fecha fija (comida, transporte, salidas, compras), ya llevas <b>" + money(usado) + "</b>."
      + " Quedan " + money(Math.max(0, hp.resto)) + " para " + plural(hp.quedan, "día") + ": Unos " + puCien(hp.base) + " al día.</p>";
    if (dv.length) h += "<p>Lo que más se llevó: " + cap(dv.slice(0, 2).map(function (x) { return esc(prCatNombre(x.id)) + " (" + money(x.ex) + " más de lo planeado)"; }).join(" y ")) + ".</p>";
    h += "<p>Lo fijo (arriendo, servicios, cuotas) y tu ahorro van aparte, por eso no cuentan aquí. Si te parece muy poco, puedes subir lo planeado en Tu presupuesto o pasar plata de un gusto a otro.</p>";
    return { html: h, chips: ["¿En qué gasto más?", "¿Cómo cierro el mes?"] };
  }
  function puSemana() {
    var hp = hoyPuedes(totalsOf(cur()));
    if (!hp || !hp.plan) return null;
    var dow = d0().getDay(), n = Math.min(dow === 0 ? 7 : 8 - dow, hp.quedan), tot = Math.max(0, hp.base * n - hp.hoyGasto);
    var lim = new Date(d0()); lim.setDate(lim.getDate() + n);
    var pend = prPagosPendientes(n).filter(function (b) { return b.due < lim; });
    var h = "<p>" + (dow === 0 ? "Para los próximos " + plural(n, "día") : "Para lo que queda de la semana (" + plural(n, "día") + ", hasta el domingo)") + " tienes unos <b>" + money(redondeoMil(tot)) + "</b> para el día a día: Unos " + puCien(hp.base) + " por día.</p>"
      + "<p>Si un día gastas menos, lo que sobre te queda para los demás.</p>";
    if (pend.length) h += "<p>Aparte, en esos días " + (pend.length === 1 ? "pagas " : "pagas ") + cap(pend.map(function (b) { return esc(b.nombre) + " (" + money(b.monto) + ")"; }).join(", ")) + ". Esa plata no sale del día a día.</p>";
    return { html: h, chips: ["¿Y el fin de semana?", "¿Qué tengo que pagar?"] };
  }
  var PU_TIPS = {
    transporte: ["<b>Compara antes de pedir</b>: Entre apps de transporte el precio cambia bastante a la misma hora.", "<b>Combina</b>: Bus o metro para lo de todos los días, y taxi o app solo cuando de verdad lo necesites.", "<b>Si tienes carro o moto</b>: Llantas bien infladas y sin acelerar de golpe gastan menos gasolina.", "<b>Comparte el viaje</b> con alguien que vaya para el mismo lado."],
    ocio: ["<b>Decide antes de salir</b> cuánto vas a gastar y lleva solo eso.", "<b>Planes que cuestan poco</b>: Parque, cine en casa o invitar a la casa en vez de salir.", "<b>Un tope a la semana</b>: Así ves a tiempo si te estás pasando."],
    compras: ["<b>Espera 48 horas</b> antes de comprar algo que no estaba en tu plan: Si después lo sigues queriendo, cómpralo.", "<b>Quita las tarjetas guardadas</b> de las tiendas en línea: Ese paso de más frena las compras por impulso.", "<b>Lo que sí necesitas</b>, cómpralo en temporada de descuentos."],
    suscripciones: ["<b>Revisa cuáles usaste este mes</b>: La que no, cancélala. La puedes volver a activar cuando quieras.", "<b>Turna las plataformas</b>: Una por mes en vez de todas a la vez.", "<b>Planes familiares o compartidos</b>: Salen más baratos por persona."],
    servicios: ["<b>Revisa tu plan de celular e internet</b>: Muchas veces pagas más de lo que usas, y pedir un plan más barato funciona.", "<b>Luz</b>: Desconecta lo que no usas y cambia a bombillos LED.", "<b>Agua</b>: Duchas más cortas y arreglar las goteras se notan en el recibo."],
    otros: ["<b>Mira en qué se fue</b> en Movimientos y separa lo necesario de lo que fue por costumbre.", "<b>Ponle un tope semanal</b> y revísalo aquí antes de gastar."]
  };
  function puComoBajo(id) {
    if (id === "alimentacion") return puSeguir("¿Cómo puedo ahorrar en el mercado?");
    var b = totalsOf(cur()).byCat[id] || { plan: 0, real: 0 }, nom = prCatNombre(id), base = Math.max(b.plan, b.real), tips = PU_TIPS[id] || PU_TIPS.otros;
    var h = "<p>Este mes llevas <b>" + money(b.real) + "</b> en " + esc(nom) + (b.plan ? " de " + money(b.plan) + " que planeaste" : "") + "."
      + (base ? " Si lo bajas un 20 %, te quedan unos <b>" + money(Math.round(base * 0.2 / 1000) * 1000) + " al mes</b> libres." : "") + "</p>"
      + "<p>Lo que más funciona:</p><ul class=\"pr-lista\">" + tips.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
    PR.ctx = { intent: "gasto", cat: id };
    return { html: h, chips: ["¿Y si recorto " + nom + " un 20 %?", "¿En qué gasto más?"] };
  }
  function puRecortar() {
    var t = totalsOf(cur()), ids = Object.keys(t.byCat).filter(function (id) { var c = catById(id); return c && c.group === "gus" && Math.max(t.byCat[id].plan, t.byCat[id].real) > 0; })
      .sort(function (a, b) { return Math.max(t.byCat[b].plan, t.byCat[b].real) - Math.max(t.byCat[a].plan, t.byCat[a].real); }).slice(0, 3);
    if (!ids.length) return null;
    var h = "<p>Lo que más se puede mover sin tocar lo necesario:</p><ol class=\"pr-lista\">" + ids.map(function (id) {
      var v = Math.max(t.byCat[id].plan, t.byCat[id].real);
      return "<li><b>" + esc(cap(prCatNombre(id))) + "</b>: " + (t.byCat[id].plan ? "Planeaste " + money(t.byCat[id].plan) + " y llevas " : "Llevas ") + money(t.byCat[id].real) + ". Bajarlo un 20 % te deja " + money(Math.round(v * 0.2 / 1000) * 1000) + " libres al mes.</li>";
    }).join("") + "</ol><p>Empieza por la que menos disfrutas: Recortar ahí casi no se siente.</p>";
    return { html: h, chips: ["¿Cómo bajo " + prCatNombre(ids[0]) + "?", "¿Y si recorto " + prCatNombre(ids[0]) + " un 20 %?"] };
  }

  // ---------- 6. Otras que faltaban ----------
  function puNuevaDeuda(s) {
    var m = s.montos[0], d = prLCara(), tasa = d && d.tasa ? d.tasa : 25, ing = puIng(), antes = puCuotas();
    var c = puCuota(m, tasa, 12), cr = Math.ceil(c / 1000) * 1000, total = c * 12;
    var cosa = (/\b(celular|computador|portatil|televisor|tv|moto|carro|nevera|lavadora|viaje|tablet|consola|play|muebles|colchon)\b/.exec(s.t) || [])[1];
    var cosaTxt = cosa ? ({ portatil: "el portátil", tv: "el televisor", play: "la consola", consola: "la consola", nevera: "la nevera", lavadora: "la lavadora", moto: "la moto", tablet: "la tablet", muebles: "los muebles", colchon: "el colchón" }[cosa] || "el " + cosa) : "eso";
    var h = prLEntendi("Quieres saber si te conviene endeudarte para " + cosaTxt + " de " + money(m) + ".");
    h += "<p>A 12 meses" + (d && d.tasa ? ", con una tasa como la de " + esc(d.nombre || "tu deuda") + " (" + prLTasaTxt(tasa) + " % E. A.)," : ", con una tasa de referencia del 25 % E. A.,") + " pagarías unos <b>" + money(cr) + " al mes</b>: " + money(Math.round(total / 1000) * 1000) + " en total, " + prMil(total - m) + " de intereses.</p>";
    if (ing) {
      var pa = antes / ing, pd = (antes + c) / ing;
      h += "<p>" + (antes ? "Hoy tus cuotas son el " + prPct(pa) + " de lo que te entra; con esta subirían al <b>" + prPct(pd) + "</b>. " : "Esa cuota sería el <b>" + prPct(pd) + "</b> de lo que te entra. ")
        + (pd <= 0.2 ? "Es manejable." : pd <= 0.3 ? "Queda en el límite: Se puede, pero te deja poco margen para imprevistos." : "Sería mucho: Pasarías del 30 % recomendado.") + "</p>";
    }
    h += "<p>La otra opción: Ahorrar " + money(Math.ceil(m / 12 / 1000) * 1000) + " al mes y comprarlo en un año, sin intereses" + (/celular|computador|portatil|televisor|tv|tablet|consola|play/.test(cosa || "") ? ", o mirar un modelo anterior, que cuesta bastante menos" : "") + ".</p>"
      + (d && d.tasa ? "" : "<p>Pregúntale al banco la tasa exacta y el costo de los seguros antes de firmar.</p>");
    return { html: h, chips: ["¿Cuánto debería ahorrar al mes?", "¿En cuánto tiempo pago mis deudas?"] };
  }
  function puSaludPension() {
    var ing = puIng(), s4 = Math.round(ing * 0.04 / 100) * 100, h = "<p>Si eres empleado, de tu sueldo te descuentan el <b>4 % para salud</b> y el <b>4 % para pensión</b>. La empresa pone el resto.</p>";
    if (ing) h += "<p>Con un sueldo de " + money(ing) + " serían unos " + money(s4) + " para cada uno: <b>" + money(s4 * 2) + " en total</b>.</p>";
    if (ing >= 4 * SMMLV) h += "<p>Como ganas 4 salarios mínimos o más, también te descuentan desde el 1 % para el fondo de solidaridad pensional.</p>";
    h += "<p>Si eres independiente, es distinto: Pagas tú todo, sobre el 40 % de lo que te entra.</p>";
    return { html: h, chips: ["¿Cuánto pago de seguridad social?", "¿Qué es la prima?"] };
  }
  function puMesEnFrase() {
    var u = prCierreUno(), t = u.t;
    var h = "<p>Te han entrado <b>" + money(t.ingReal) + "</b>, llevas <b>" + money(t.gasReal) + "</b> gastados y, "
      + (u.actual ? (u.centro >= 0 ? "si sigues así, cierras el mes con unos <b>" + prMil(u.centro) + " a favor</b>." : "a este ritmo, te faltarían unos <b>" + prMil(u.centro) + "</b> al cierre.") : "te quedan " + money(Math.max(0, t.saldo)) + ".") + "</p>";
    return { html: h, chips: ["Resúmeme el mes", "¿Cómo cierro el mes?"] };
  }
  function puPareja() {
    var col = prColchon();
    return { html: "<p>¡Qué bueno que lo hablen! Lo que mejor funciona en pareja:</p><ol class=\"pr-lista\">"
      + "<li><b>Una charla sin culpas</b>: Cuánto le entra a cada uno, qué deben y qué quieren lograr juntos.</li>"
      + "<li><b>Repartan lo de la casa</b>: Mitad y mitad si ganan parecido. Si no, en proporción: Si uno gana el 60 % de lo que entra entre los dos, pone el 60 % de lo común.</li>"
      + "<li><b>Una bolsa común y una propia</b>: Lo de la casa sale de la común, y cada uno tiene algo para sus gustos sin dar explicaciones.</li>"
      + "<li><b>Una meta juntos</b>: Un viaje, la casa o un colchón. Créenla en Metas y la van llenando.</li>"
      + "<li><b>Una cita de plata al mes</b>: 20 minutos para ver cómo van.</li></ol>"
      + (col.nec ? "<p>Para empezar: Hoy lo necesario de tu mes suma " + money(col.nec) + ".</p>" : ""),
      chips: ["¿En qué gasto más?", "¿Cómo creo una meta?"] };
  }
  function puInvito() {
    var c = PR.compra;
    if (c && c.monto && (!c.que || /\b(cine|comida|cena|almuerzo|salida|plan|pizza|hamburguesa|helado|pola|cerveza|rumba|concierto|paseo|boletas?|entradas?)\b/.test(nrm(c.que)))) { var r = puSeguir("¿Me alcanza para algo de " + money(c.monto * 2) + "?"); return { html: "<p>Invitando, piensa en el doble: Unos " + money(c.monto * 2) + ".</p>" + r.html, chips: r.chips }; }
    var hp = hoyPuedes(totalsOf(cur())), x = hp ? Math.max(0, hp.puede) : 0;
    PR.pulido = { tipo: "plan" };
    return { html: "<p>Invitando, piensa en el doble de lo que gastarías solo.</p>"
      + (hp ? "<p>Hoy tienes unos <b>" + money(redondeoMil(x)) + "</b> para el día a día" + (x < 40000 ? ", así que mejor un plan sencillo: Cine en casa, un paseo o dividir la cuenta. ¡También cuenta como plan!" : ", así que sí hay espacio para un plan.") + "</p>" : "")
      + "<p>¿Cuánto cuesta el plan? Te digo si te alcanza.</p>", chips: prLMontosChips([40000, 80000, 150000]) };
  }

  // ---------- Un consejo a la vez ----------
  var _puConsejo = PR_R.consejo;
  PR_R.consejo = function (q) {
    var r = _puConsejo(q), m = /^<p>(Con tus números de este mes, esto es lo que más te sirve:|Con unos días de movimientos te doy ideas con tus números\. Por ahora:)<\/p><ul class="pr-lista">([\s\S]*?)<\/ul>/.exec(r && r.html || "");
    if (!m) return r;
    var items = m[2].match(/<li>[\s\S]*?<\/li>/g) || [];
    if (items.length < 2) return r;
    PR.consejos = items.slice(1);
    return { html: "<p>" + m[1] + "</p><ul class=\"pr-lista\">" + items[0] + "</ul>" + r.html.slice(m[0].length),
      chips: ["Otro consejo"].concat((r.chips || []).slice(0, 2)) };
  };
  function puOtroConsejo() {
    var l = PR.consejos || [];
    if (!l.length) return { html: "<p>Esos eran los que más te sirven con tus números de este mes. Si quieres, miramos una categoría en particular.</p>", chips: ["¿En qué gasto más?", "¿Qué categoría puedo recortar?"] };
    var x = l.shift(); PR.consejos = l;
    return { html: "<p>" + x.replace(/<\/?li>/g, "") + "</p>", chips: (l.length ? ["Otro consejo"] : []).concat(["¿En qué gasto más?", "¿Cómo cierro el mes?"]) };
  }

  // ---------- El aviso de los números del ejemplo, una sola vez ----------
  // Si la conversación ya lo muestra, las respuestas siguientes no lo repiten
  var PU_AVISO = /<p class="pr-nota">Por ahora uso los números del ejemplo\.[^<]*<\/p>/g;
  var _puConCifra = prConCifra;
  prConCifra = function (html) {
    if (typeof html === "string" && html.indexOf("números del ejemplo") > -1) {
      var log = $("pr-log"), ya = log && [].some.call(log.querySelectorAll(".pr-nota"), function (n) { return /números del ejemplo/.test(n.textContent); });
      if (ya) html = html.replace(PU_AVISO, "");
    }
    return _puConCifra(html);
  };

  // ---------- Cómo se elige ----------
  // [nombre, ¿es su caso?, respuesta]. s = { texto, t (con montos en cifras), r (sin corregir), montos, antes (intención anterior), cat (categoría anterior) }
  var PU_HOY = /^(hoy|hoySemana|disponible|quincena|alcanza|apretado)$/;
  var PU_CASOS = [
    ["olvidalo", function (s) { return /^(olvidalo|olvida eso|olvidate|olvidate de eso|dejalo asi|deja asi|no importa|ya no importa|cancela|cancela eso|borra eso)$/.test(s.t); }, function () {
      PR.ctx = null; PR.espera = null; PR.larga = null; PR.compra = null; PR.sim = null; PR.charla = null; PR.consejos = null;
      return { html: "<p>Listo, lo dejamos ahí. ¿Qué más quieres revisar?</p>", chips: ["¿Cuánto puedo gastar hoy?", "¿En qué gasto más?", "¿Qué tengo que pagar?"] };
    }],
    ["otroConsejo", function (s) { return /^(y )?(dame |dime |otro |otra )?(otro|otra|uno mas|otra idea|otro tip|otro consejo|mas consejos|mas ideas|siguiente)( consejo| idea| tip)?$/.test(s.t) && (PR.consejos || s.antes === "consejo"); }, puOtroConsejo],
    ["sinTrabajo", function (s) { return /\b(perdi (el|mi) (trabajo|empleo|puesto|camello)|me (echaron|despidieron|botaron|sacaron) (del trabajo|del empleo|de la empresa)?|me quede sin (trabajo|empleo|chamba|camello)|quede desemplead[oa]|estoy desemplead[oa]|estoy sin (trabajo|empleo|camello|chamba)|se me (acabo|termino) el contrato|no me renovaron el contrato)\b/.test(s.r) && !/\b(si|y si|que pasa si|en caso de que)\b/.test(s.r); }, puSinTrabajo],
    ["cuantoAguanto", function (s) { return /\b(si|y si|que pasa si|en caso de que|que pasaria si)\b.{0,20}\b(me quedo|quedara|me quedara|quedo|quedarme) sin (trabajo|empleo|ingresos|sueldo|plata)|\bsi (pierdo|perdiera) (el|mi) (trabajo|empleo)|cuanto (tiempo )?(aguanto|aguantaria|duro|duraria|resisto|resistiria) (sin|si)/.test(s.r); }, puCuantoAguanto],
    ["deudaDicha", function (s) { return s.montos.length && /^(y )?(yo )?(debo|estoy debiendo|tengo una deuda de|tengo deudas por|tengo una deuda por|le debo)\b/.test(s.t) && !/\b(me debe|le preste)\b/.test(s.t); }, puDeudaDicha],
    ["extraQueHago", function (s) { return PU_EXTRA.test(s.t) && /\b(me pagaron|me llego|me llegaron|me dieron|recibi|me entro|me entraron|me salio|me gane|cobre|tengo|me consignaron)\b/.test(s.t) && (/[¿?]/.test(s.texto) || /\b(que hago|que me recomiendas|en que (la|lo|las|los) (gasto|uso|invierto|meto)|como (la|lo|las|los) (uso|reparto|invierto|gasto|aprovecho)|que hacer|ideas?)\b/.test(s.t)); }, function (s) {
      var que = puQueExtra(s.t);
      if (s.montos.length) return puExtra(s.montos[0], que);
      PR.pulido = { tipo: "extra", que: que };
      return { html: prLEntendi("Te llegó " + que + " y quieres saber qué hacer con esa plata.") + "<p>¡Qué bien! ¿De cuánto fue? Con eso te digo cómo repartirla.</p>", chips: prLMontosChips([500000, 1000000, 2000000]) };
    }],
    ["subeSueldo", function (s) { return /\b(me (suben|subieran|subiera|sube|suba|suban|aumentan|aumentaran|aumentara|aumenta|incrementan)( el| mi)? (sueldo|salario|ingreso|ingresos|pago)|aumento de (sueldo|salario)|(gano|ganara|ganaria|me entra|me entraran?) \d+ (mas|extra))\b/.test(s.t) && (s.montos.length || /\d{1,3} ?(%|por ?ciento)/.test(s.t)); }, function (s) {
      var pc = /(\d{1,3}(?:,\d)?) ?(?:%|por ?ciento)/.exec(s.t), pct = pc ? parseFloat(pc[1].replace(",", ".")) / 100 : 0, A = s.montos[0] || Math.round(puIng() * pct / 1000) * 1000;
      return A > 0 ? puSubeSueldo(s, A, pct) : null;
    }],
    ["ysiPct", function (s) { return /^(y )?(que pasa |que pasaria |que tal |cuanto me ahorro |cuanto ahorro )?si (gasto|gastara|gastar|gastamos|gastaria|gastase) (\d{1,3}(,\d)?) ?(%|por ?ciento) menos (en|de) .+$/.test(s.r); }, function (s) {
      var m = /si (?:gasto|gastara|gastar|gastamos|gastaria|gastase) (\d{1,3}(?:,\d)?) ?(?:%|por ?ciento) menos (?:en|de) (.+)$/.exec(s.r);
      return { reescribir: "si recorto " + m[2] + " un " + m[1] + " %" };
    }],
    ["ysiDespues", function (s) { return /^(y )?si (dejo de|dejara de|dejo|quito|cancelo|recorto|bajo|reduzco|no (pido|compro|tomo)|ya no) (.+?) (cuanto|que tanto|cuanta plata) (me )?(ahorro|ahorraria|ahorrare|quedaria libre|gano|ganaria)\b/.test(s.t); }, function (s) {
      var m = /^(?:y )?si (.+?) (?:cuanto|que tanto|cuanta plata) (?:me )?(?:ahorro|ahorraria|ahorrare|queda|quedaria|gano|ganaria)\b/.exec(s.t);
      return { reescribir: "cuanto me ahorro si " + m[1] };
    }],
    ["tengoHasta", function (s) { return s.montos.length && /\b(tengo|me quedan?|cuento con|quedo con|me sobran?|tenemos|nos quedan?|nos queda)\b/.test(s.t) && !!puDiasHasta(s.t) && !/\b(debo|deuda|ahorrad[oa]s?)\b/.test(s.t); }, function (s) { return puTengoHasta(s.montos[0], puDiasHasta(s.t)); }],
    ["habito", function (s) { return /\b(cuanto|que tanto) (me )?(cuesta|cuestan|gasto|me gasto|se me va|sale|salen|pago)\b.*\b(diario|a diario|al dia|cada dia|todos los dias|diariamente)\b/.test(s.t) && /\b(cafe|tinto|almuerzo|cigarrillos?|cerveza|gaseosa|empanada|pasaje|bus|snack|mecato|jugo|pan|arepa|desayuno|domicilio)\b/.test(s.t); }, function (s) {
      var k = /\b(cafe|tinto|almuerzo|cigarrillos?|cerveza|gaseosa|empanada|pasaje|bus|snack|mecato|jugo|pan|arepa|desayuno|domicilio)\b/.exec(s.t)[1], que = PU_HABITOS[k];
      var precio = (s.t.match(/\b\d{3,6}\b/g) || []).map(Number).filter(function (v) { return v >= 300 && v <= 200000 && v !== 365; })[0];
      if (precio) return puHabito(precio, que);
      PR.pulido = { tipo: "habito", que: que };
      return { html: "<p>Te lo calculo. ¿Cuánto te cuesta " + esc(que) + ", más o menos?</p>", chips: prLMontosChips([3000, 5000, 8000]) };
    }],
    ["nuevaDeuda", function (s) { return s.montos.length && /\b(endeud\w*|sacar (un )?credito|saco (un )?credito|pedir (un )?prestamo|pido (un )?prestamo|a credito|con un credito|con un prestamo)\b/.test(s.r) && /\b(me puedo|puedo|deberia|me conviene|conviene|vale la pena|sera que|es buena idea|esta bien|hago bien)\b/.test(s.r); }, puNuevaDeuda],
    ["saludPension", function (s) { return /\b(cuanto|que) (me )?(descuentan|quitan|sacan|rebajan|retienen)\b.*\b(salud|pension|seguridad social|nomina|sueldo|salario)\b|\bdescuentos? de (salud|pension|nomina)\b/.test(s.t); }, puSaludPension],
    ["mesEnFrase", function (s) { return /\b(mi mes|el mes|como voy|como va mi mes|como va el mes)\b.*\b(en una (frase|linea|palabra)|en pocas palabras|en corto|cortico|rapidito|resumido)\b|^(explicame|resumeme|dime) (mi|el) mes (en una frase|en pocas palabras|rapido|corto)/.test(s.t); }, puMesEnFrase],
    ["pareja", function (s) { return /\b(mi (esposa|esposo|pareja|novia|novio|marido|mujer|senora)( y yo)?|con mi (esposa|esposo|pareja|novia|novio|marido|mujer)|en pareja|como pareja|entre los dos)\b/.test(s.t) && /\b(organiz\w*|presupuesto|finanzas|manejar la plata|manejar (las|nuestras) cuentas|dividir (los )?gastos|repartir (los )?gastos|cuentas claras|ordenarnos|plata juntos|(manejar|manejamos|manejo|llevar|llevamos) (la|las|nuestra|nuestras) (plata|cuentas|finanzas))\b/.test(s.t) && !/\b(vivir juntos|irnos a vivir)\b/.test(s.t); }, puPareja],
    ["deudasRapido", function (s) { return (state.deudas || []).some(function (d) { return d.saldo > 0; }) && /\b(pagar|salir de|acabar|terminar|liquidar|quitarme)\b.{0,25}\b(deudas?|creditos?|tarjetas?)\b.{0,20}\b(mas rapido|rapido|pronto|antes|cuanto antes|ya)\b/.test(s.t); }, function () {
      var r = puSeguir("¿Cómo salgo más rápido de las deudas?"), met = state.deudaMetodo === "bola" ? "bola" : "avalancha", b = simulate(state.deudas, 0, met, true), m = simulate(state.deudas, 100000, met, true), h = r.html;
      if (b.ok && m.ok && b.months > m.months) h += "<p>Y para ir más rápido: Con <b>" + money(100000) + " más al mes</b> sales " + prMeses(b.months - m.months) + " antes y te ahorras unos " + prMil(b.interest - m.interest) + " en intereses.</p>";
      return { html: h, chips: r.chips };
    }],
    ["masRaro", function (s) { return /\b(gasto|gastos|cobro|cobros|compra|compras|movimiento|movimientos) (mas )?(raro|raros|extrano|extranos|inusual|inusuales|sospechoso|sospechosos)\b/.test(s.t); }, function () { return puSeguir("¿Hay algo raro en mis gastos?"); }],
    ["recortar", function (s) { return /\b(que|cual|cuales|en que) (categoria|categorias|gasto|gastos)\b.{0,25}\b(recort\w*|baj\w*|reduc\w*|quit\w*|ajust\w*)\b|\bque (puedo|podria|deberia) (recortar|quitar|bajar|reducir)\b|\ben que (puedo|podria) (gastar menos|recortar|ahorrar)\b/.test(s.t) && !prCats(s.t).filter(function (id) { return id !== "ahorro"; }).length; }, puRecortar],
    ["comoBajo", function (s) { var c = prCats(s.t).filter(function (id) { return id !== "ahorro"; })[0]; return !!c && /\b(como|que hago para|que puedo hacer para|tips para|ideas para) (le )?(bajo|bajar|bajarle|reduzco|reducir|recorto|recortar|ahorro|ahorrar|gasto menos|gastar menos|controlo|controlar)\b/.test(s.t); }, function (s) { return puComoBajo(prCats(s.t).filter(function (id) { return id !== "ahorro"; })[0]); }],
    ["comoLoBajo", function (s) { return !!s.cat && s.cat !== "ahorro" && /^(y )?(como|que hago para|que puedo hacer para) (lo |la |le )?(bajo|reduzco|recorto|rebajo|controlo|disminuyo|bajarle|bajar|reducir|recortar)( eso| esa| ese gasto)?$/.test(s.t); }, function (s) { return puComoBajo(s.cat); }],
    ["porQuePoco", function (s) { return /^(y )?(pero )?(por ?que|porque) (tan|es tan|me da tan|sale tan|me sale tan|da tan) (poquito|poco|poquita|poquitico|bajo|baja|pequeno|poca plata)$/.test(s.t); }, function () { return puPorQuePoco(); }],
    ["semana", function (s) { return /\bcuanto (puedo|podria|me toca) gastar (esta|en la|la|en esta|por) semana\b|\bcuanto (tengo|me queda) para (la|esta) semana\b/.test(s.t); }, function () { return puSemana(); }],
    ["refPeriodo", function (s) { return PU_HOY.test(s.antes) && /^(no )?(me refiero|hablo|digo|quise decir|pregunto|preguntaba|te pregunto|era|es|mejor|y)? ?(a |de |por |para |en )?(la |el |esta |este |lo que queda de la )?(semana|mes|fin de semana|finde|quincena)$/.test(s.t); }, function (s) {
      var p = (/(fin de semana|finde|semana|mes|quincena)$/.exec(s.t) || [])[1];
      if (p === "semana") return puSemana();
      if (p === "mes") return puSeguir("¿Cuánto me queda este mes?");
      if (p === "quincena") return puSeguir("¿Cuánto puedo gastar hasta la quincena?");
      return puSeguir("¿Cuánto puedo gastar el fin de semana?");
    }],
    ["invito", function (s) { return /^(y )?(pero )?si (invito|llevo|voy con|salgo con|le pago a|pago lo de|tambien invito|tambien llevo) (a )?(mi |mis |a mi )?\w+/.test(s.t) && (PU_HOY.test(s.antes) || !!PR.compra); }, puInvito]
  ];
  // Lo que falta por saber llega en el mensaje siguiente ("$ 500.000")
  function puContinuar(pl, texto) {
    var t = puT(texto); if (t.split(" ").length > 6) return null;
    var nums = (t.match(/\b\d{3,10}\b/g) || []).map(Number).filter(function (v) { return v >= 300; }), m = nums[0];
    if (!m) return null;
    if (pl.tipo === "extra" && m >= 5000) return puExtra(m, pl.que);
    if (pl.tipo === "habito") return puHabito(m, pl.que);
    if (pl.tipo === "plan" && m >= 1000) return puSeguir("¿Me alcanza para algo de " + money(m) + "?");
    return null;
  }

  var _puResponder = prResponder;
  prResponder = function (texto) {
    var antes = PR.ultIntent || "", cat = PR.ultCat || (PR.ctx && PR.ctx.cat) || "", pl = PR.pulido; PR.pulido = null;
    var out = null, nombre = "";
    try {
      if (pl) { out = puContinuar(pl, texto); if (out) nombre = "pulido:" + pl.tipo; }
      if (!out) {
        var s = { texto: String(texto || ""), t: puT(texto), r: prNorm(texto), antes: antes, cat: cat };
        s.montos = prLMontos(texto);
        for (var i = 0; i < PU_CASOS.length && !out; i++) {
          if (!PU_CASOS[i][1](s)) continue;
          var r = PU_CASOS[i][2](s);
          if (r && r.reescribir) return _puResponder(r.reescribir);
          if (r && r.html) { out = r; nombre = "pulido:" + PU_CASOS[i][0]; }
        }
      }
    } catch (e) { out = null; reportarError("preguntas pulido: " + (e && e.message), e && e.stack, "preguntas"); }
    if (!out) return _puResponder(texto);
    PR.ultIntent = nombre; PR.ultCat = (PR.ctx && PR.ctx.cat) || ""; PR.charla = null; PR.larga = null;
    if (!/^pulido:(otroConsejo|olvidalo)$/.test(nombre)) PR.consejos = nombre === "pulido:otroConsejo" ? PR.consejos : null;
    out.html += prAviso();
    PR.ultima = { html: out.html, intent: nombre };
    return out;
  };
  var _puReiniciar = window.FinPreguntas.reiniciar;
  window.FinPreguntas.reiniciar = function () { PR.pulido = null; PR.consejos = null; return _puReiniciar(); };
