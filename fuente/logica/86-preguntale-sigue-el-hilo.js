  // ===================== Pregúntale sigue el hilo (29 de diciembre de 2026) =====================
  // Tercera ronda de pulido. Con 70 frases nuevas salieron mal unas 40: Seguimientos ("compáralo con noviembre", "¿y el
  // fin de semana?", "¿cuál es el más urgente?", "eso está mal"), el año y la temporada (2026, mejor y peor mes, Navidad,
  // Año Nuevo, un plan para 2027), el ritmo de la plata (última compra, qué día te pagan, cuánto te dura), cuentas rápidas
  // ("el 4 % de 3 millones", un CDT), situaciones de la vida y frases que piden ir a otra pantalla. Usa lo de 81 y 82:
  // Estos casos van antes que los de 82 y, como ellos, solo miran frases de hasta 13 palabras.

  var P3_MESES = "enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre";
  function p3Dias() { var d = d0(); return dim(d.getFullYear(), d.getMonth() + 1) - d.getDate(); }
  function p3Ultimo(l) { return l.length ? l[l.length - 1] : null; }
  function p3Lista(l) { return l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l[l.length - 1]; }
  function p3Cat(s) { return prCats(s.t).filter(function (id) { return id !== "ahorro"; })[0] || ""; }

  // ---------- 1. Seguimientos ----------
  function p3ComparaMes(cat, k) {
    var a = puMesK(state.mes), b = puMesK(k), nom = cat ? prCatNombre(cat) : "";
    if (!b) return { html: "<p>No tengo datos de " + esc(monthLabel(k).toLowerCase()) + ".</p>", chips: ["¿Gasté más que el mes pasado?"] };
    var ra = cat ? (a.byCat[cat] || { real: 0 }).real : a.gasReal, rb = cat ? (b.byCat[cat] || { real: 0 }).real : b.gasReal;
    var h = "<p>" + (cat ? cap(esc(nom)) + ": " : "En total: ") + "Este mes llevas <b>" + money(ra) + "</b> y " + prNombreMes(k) + " fueron <b>" + money(rb) + "</b>.</p>";
    h += Math.abs(ra - rb) < Math.max(1000, rb * 0.05) ? "<p>Vas prácticamente igual." : ra < rb ? "<p>Vas " + money(rb - ra) + " por debajo. ¡Bien!" : "<p>Vas " + money(ra - rb) + " por encima.";
    if (state.mes === nowKey() && p3Dias() > 0) h += " Como el mes no ha terminado, compáralo con calma.";
    PR.ctx = { intent: "gasto", cat: cat };
    return { html: h + "</p>", chips: cat ? ["¿Eso es mucho?", "¿Cómo bajo " + nom + "?"] : ["¿En qué gasto más?"] };
  }
  function p3FinDeSemana() {
    var h = hoyPuedes(totalsOf(cur()));
    if (!h || !h.plan) return null;
    var dw = d0().getDay(), dias = dw === 0 ? 1 : dw === 6 ? 2 : 2, cuando = dw === 0 ? "hoy domingo" : dw === 6 ? "este sábado y el domingo" : "el sábado y el domingo";
    var dia = Math.max(0, h.base), tot = redondeoMil(dia * dias);
    if (tot <= 0) return { html: "<p>Para " + cuando + " ya no queda espacio del día a día: Lo que gastes sale de lo necesario. Un plan sencillo o en casa te ayuda a cerrar el mes tranquilo.</p>", chips: ["¿Cómo cierro el mes?"] };
    return { html: "<p>Para " + cuando + " tienes unos <b>" + money(tot) + "</b> para el día a día" + (dias > 1 ? " (" + money(redondeoMil(dia)) + " por día)" : "") + ".</p><p>Si se te va más, lo que sobre se descuenta de los días que quedan del mes.</p>", chips: ["¿Cuánto puedo gastar hoy?", "¿Cómo cierro el mes?"] };
  }
  function p3Urgente() {
    var l = prPagosPendientes(40);
    if (!l.length) return { html: "<p>No tienes pagos pendientes en los próximos días. ¡Vas al día!</p>", chips: ["¿Cuánto puedo gastar hoy?"] };
    var x = l[0], cuando = x.dias < 0 ? "venció hace " + plural(-x.dias, "día") : x.dias === 0 ? "vence hoy" : x.dias === 1 ? "vence mañana" : "vence en " + plural(x.dias, "día");
    return { html: "<p>El más urgente es <b>" + esc(x.nombre) + "</b> (" + money(x.monto) + "): " + cap(cuando) + ".</p>"
      + (x.dias < 0 ? "<p>Págalo primero: Así evitas intereses de mora y que te reporten.</p>" : "<p>Separa esa plata desde ya para que no se vaya en otra cosa.</p>")
      + (l[1] ? "<p>Después sigue " + esc(l[1].nombre) + " (" + money(l[1].monto) + ").</p>" : ""), chips: ["Ya lo pagué", "¿Qué tengo que pagar?"] };
  }
  function p3Prioriza() {
    var gs = (state.metas || []).filter(function (g) { return g.objetivo > g.ahorrado; });
    if (!gs.length) return null;
    var fondo = gs.filter(function (g) { return /emergencia|colchon|imprevist/.test(nrm(g.nombre || "")); })[0], deuda = prLCara ? prLCara() : null, lis = [];
    if (deuda && deuda.tasa >= 20) lis.push("<li><b>Primero, la deuda cara</b>: " + esc(deuda.nombre) + " te cobra " + prLTasaTxt(deuda.tasa) + " % E. A. Ninguna meta de ahorro rinde eso.</li>");
    if (fondo) lis.push("<li><b>" + esc(fondo.nombre) + "</b>: Es la que te protege si algo sale mal. Ponle algo fijo cada mes, aunque sea poco.</li>");
    gs.filter(function (g) { return g !== fondo; }).sort(function (a, b) { return (a.fecha || "9") < (b.fecha || "9") ? -1 : 1; }).forEach(function (g) {
      lis.push("<li><b>" + esc(g.nombre) + "</b>: " + (g.fecha ? "La fecha la pones tú: Si no alcanzas, muévela antes que endeudarte." : "Ponle una fecha y te digo cuánto apartar.") + "</li>");
    });
    return { html: "<p>Te sugiero este orden:</p><ol class=\"pr-lista\">" + lis.join("") + "</ol>", chips: ["¿Cuál meta va más atrasada?", "¿Cuánto debería ahorrar al mes?"] };
  }
  function p3Siguiente() {
    var u = prCierreUno(), pend = prPagosPendientes(7);
    var h = pend.length && pend[0].dias < 0 ? "<p>Lo primero: Pagar <b>" + esc(pend[0].nombre) + "</b>, que está vencido.</p>"
      : u.actual && u.centro < 0 ? "<p>Lo que más te sirve ahora: Bajar un poco el ritmo, porque a este paso cerrarías el mes con unos " + prMil(u.centro) + " de menos.</p>"
      : "<p>Vas en orden. Un buen siguiente paso es mirar en qué se te va más y decidir si te gusta así.</p>";
    return { html: h, chips: ["¿Qué me recomiendas?", "¿En qué gasto más?", "¿Cómo cierro el mes?"] };
  }
  function p3EstaMal() {
    return { html: "<p>Gracias por decírmelo. ¿Qué está mal?</p><ul class=\"pr-lista\"><li><b>Si una cifra no cuadra</b>: Sale de lo que tienes anotado. Revisa el movimiento en Movimientos o el saldo en Cuentas, y la corrijo de una.</li>"
      + "<li><b>Si entendí otra cosa</b>: Dímelo con otras palabras, por ejemplo \"cuánto gasté en comida en noviembre\".</li></ul>", chips: ["¿Qué puedo preguntarte?"] };
  }
  function p3NoEntendi() {
    if (PR.ultima && /pr-calc/.test(PR.ultima.html || "")) return { reescribir: "explicame mas facil" };
    var txt = PR.ultima ? String(PR.ultima.html || "").replace(/<details[\s\S]*?<\/details>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "";
    var uno = (/^[^.!?]*[.!?]/.exec(txt) || [""])[0];
    if (!uno) return { html: "<p>Sin problema, vamos paso a paso. ¿Qué quieres saber? Puedes preguntarme como le preguntarías a un amigo.</p>", chips: ["¿Cuánto puedo gastar hoy?", "¿En qué gasto más?"] };
    return { html: "<p>Te lo digo en corto: " + esc(uno.charAt(0).toLowerCase() + uno.slice(1)) + "</p><p>Si quieres, pregúntame por una parte en particular.</p>", chips: ["¿Qué me recomiendas?"] };
  }

  // ---------- 2. El año y la temporada ----------
  function p3Ano(y) {
    var ks = monthKeys().filter(function (k) { return k.slice(0, 4) === String(y); });
    if (!ks.length) return { html: "<p>No tengo meses anotados de " + y + ".</p>", chips: ["¿Cómo me fue este mes?"] };
    var I = 0, G = 0, A = 0, cats = {}, filas = ks.map(function (k) { var t = totalsOf(state.meses[k]); I += t.ingReal; G += t.gasReal; A += t.ahorro; Object.keys(t.byCat).forEach(function (c) { if (c !== "ahorro") cats[c] = (cats[c] || 0) + t.byCat[c].real; }); return { k: k, t: t }; });
    var top = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; })[0];
    var h = "<p>Así va tu " + y + (ks.length < 12 ? " (" + (ks.length === 1 ? "1 mes anotado" : ks.length + " meses anotados") + ")" : "") + ":</p><ul class=\"pr-lista\">"
      + "<li><b>Te entró</b>: " + money(I) + ".</li><li><b>Gastaste</b>: " + money(G) + ".</li><li><b>Ahorraste</b>: " + money(A) + (I ? " (" + prPct(A / I) + ")" : "") + ".</li>"
      + (top ? "<li><b>Lo que más pesó</b>: " + cap(esc(prCatNombre(top))) + ", con " + money(cats[top]) + ".</li>" : "") + "</ul>";
    if (filas.length > 1) {
      var mej = filas.slice().sort(function (a, b) { return b.t.ahorro - a.t.ahorro; }), d = mej[0].t.ahorro - mej[mej.length - 1].t.ahorro;
      h += d < 1000 ? "<p>Tus meses fueron parecidos: Ahorraste más o menos lo mismo en cada uno.</p>" : "<p>Tu mejor mes fue <b>" + esc(monthLabel(mej[0].k).toLowerCase()) + "</b> y el más apretado, " + esc(monthLabel(mej[mej.length - 1].k).toLowerCase()) + ".</p>";
    }
    h += I && A / I >= 0.1 ? "<p>¡Buen año! Ahorraste más del 10 % de lo que te entró.</p>" : "<p>Para el año que viene, apartar el ahorro apenas te pagan es lo que más ayuda.</p>";
    if (typeof abrirHistoria === "function" && +y === d0().getFullYear()) h += '<p><button type="button" class="pr-chip" data-p3-historia="1">Ver mi año contado</button></p>';
    return { html: h, chips: ["¿Cuál fue mi mejor mes?", "Plan para 2027"] };
  }
  function p3MejorMes(peor) {
    var y = String(d0().getFullYear()), ks = monthKeys().filter(function (k) { return k.slice(0, 4) === y; }).map(function (k) { return { k: k, t: totalsOf(state.meses[k]) }; });
    if (ks.length < 2) return { html: "<p>Todavía tengo un solo mes anotado de " + y + ": Cuando tenga más, te digo cuál fue el mejor y cuál el más apretado.</p>", chips: ["¿Cómo me fue este mes?"] };
    ks.sort(function (a, b) { return peor ? a.t.ahorro - b.t.ahorro : b.t.ahorro - a.t.ahorro; });
    var x = ks[0], otro = ks[ks.length - 1];
    if (Math.abs(x.t.ahorro - otro.t.ahorro) < 1000) return { html: "<p>Tus meses de " + y + " fueron parecidos: En cada uno ahorraste unos " + money(x.t.ahorro) + ". Ninguno se destaca.</p>", chips: ["¿Cómo me fue en " + y + "?"] };
    return { html: "<p>Tu " + (peor ? "mes más apretado" : "mejor mes") + " fue <b>" + esc(monthLabel(x.k).toLowerCase()) + "</b>: Ahorraste " + money(x.t.ahorro) + (x.t.ingReal ? " (" + prPct(x.t.ahorro / x.t.ingReal) + " de lo que te entró)" : "") + ".</p>"
      + "<p>" + (peor ? "No pasa nada: Saber cuál fue ayuda a prepararse para el próximo." : "¡Ese es el ritmo!") + "</p>", chips: ["¿Cómo me fue en " + y + "?"] };
  }
  function p3Plan2027() {
    var y = d0().getFullYear() + (d0().getMonth() >= 10 ? 1 : 0), ing = puIng(), t = totalsOf(cur()), lis = [], c = prColchon ? prColchon() : null;
    if (ing) lis.push("<li><b>Ahorra apenas te paguen</b>: El 10 % son " + money(redondeoMil(ing * 0.1)) + " al mes, " + money(redondeoMil(ing * 1.2)) + " en el año.</li>");
    var fondo = (state.metas || []).filter(function (g) { return /emergencia|colchon|imprevist/.test(nrm(g.nombre || "")); })[0];
    if (fondo && fondo.objetivo > fondo.ahorrado) lis.push("<li><b>Completa tu " + esc(fondo.nombre.toLowerCase()) + "</b>: Te faltan " + money(fondo.objetivo - fondo.ahorrado) + "; son " + money(Math.ceil((fondo.objetivo - fondo.ahorrado) / 12 / 1000) * 1000) + " al mes en un año.</li>");
    var d = (state.deudas || []).filter(function (x) { return x.saldo > 0; });
    if (d.length) { var cara = prLCara(); lis.push("<li><b>Sal de la deuda más cara</b>: " + esc(cara ? cara.nombre : d[0].nombre) + ". Cada abono extra te ahorra intereses.</li>"); }
    var pas = Object.keys(t.byCat).filter(function (id) { var x = t.byCat[id]; return id !== "ahorro" && x.plan && x.real > x.plan; }).sort(function (a, b) { return (t.byCat[b].real - t.byCat[b].plan) - (t.byCat[a].real - t.byCat[a].plan); })[0];
    if (pas) lis.push("<li><b>Un tope realista para " + esc(prCatNombre(pas)) + "</b>: Es donde más te pasaste este mes.</li>");
    lis.push("<li><b>Lo de cada año</b>: Anota en Cuentas por pagar el SOAT, el predial o las matrículas para que no te lleguen de golpe.</li>");
    return { html: "<p>Un plan sencillo para " + y + ", con tus números:</p><ol class=\"pr-lista\">" + lis.slice(0, 5).join("") + "</ol><p>Mejor pocas metas que se cumplen que muchas que se olvidan.</p>", chips: ["¿Cómo me preparo para enero?", "¿Cuánto debería ahorrar al mes?"] };
  }
  var P3_NAVIDAD = /regalo|navidad|novena|aguinaldo|natilla|bunuelo|arbol|pesebre|decoracion|luces|cena de navidad|ancheta/;
  function p3Navidad() {
    var y = d0().getFullYear(), k = y + "-12", movs = (state.movs || []).filter(function (x) { return x.t === "g" && String(x.f).slice(0, 7) === k && P3_NAVIDAD.test(nrm((x.c || "") + " " + (x.com || ""))); });
    var m = state.meses[k], filas = m ? m.gastos.filter(function (r) { return P3_NAVIDAD.test(nrm(r.concepto || "")) && (r.real || r.plan); }) : [];
    if (!movs.length && !filas.length) {
      var t = m ? totalsOf(m) : null, cp = t && t.byCat.compras ? t.byCat.compras.real : 0, oc = t && t.byCat.ocio ? t.byCat.ocio.real : 0;
      return { html: "<p>No tengo gastos anotados como regalos o Navidad en diciembre.</p>" + (t ? "<p>Lo más cercano: En compras personales llevas " + money(cp) + " y en salidas y ocio, " + money(oc) + ".</p>" : "") + "<p>Si anotas los regalos con la palabra \"regalo\", te los sumo aparte.</p>", chips: ["¿Cuánto llevo en salidas?", "¿Cómo me preparo para enero?"] };
    }
    var tot = prSuma(movs) + filas.reduce(function (a, r) { return a + r.real; }, 0);
    return { html: "<p>En Navidad llevas <b>" + money(tot) + "</b>:</p><ul class=\"pr-lista\">" + filas.map(function (r) { return "<li>" + esc(r.concepto) + ": " + money(r.real) + (r.plan ? " de " + money(r.plan) : "") + "</li>"; }).join("")
      + movs.slice(0, 6).map(function (x) { return "<li>" + money(x.m) + " en " + esc(x.c || prCatNombre(x.cat)) + " (" + puFecha(x.f) + ")</li>"; }).join("") + "</ul>", chips: ["¿Cómo me preparo para enero?"] };
  }
  function p3AnoNuevo() {
    var h = hoyPuedes(totalsOf(cur())), oc = puCatMes("ocio"), resto = oc.plan - oc.real;
    var x = resto > 0 ? "<p>En salidas te quedan <b>" + money(resto) + "</b> de lo que planeaste este mes: Ese es un buen tope para celebrar.</p>"
      : "<p>Lo de salidas de este mes ya se usó" + (oc.plan ? " (llevas " + money(oc.real) + " de " + money(oc.plan) + ")" : "") + ". Si quieres celebrar, ponle un tope desde ya" + (h && h.base > 0 ? ", por ejemplo lo de dos días de tu día a día: Unos " + money(redondeoMil(h.base * 2)) : "") + ".</p>";
    return { html: x + "<p>Y separa lo de enero antes de la fiesta: El arriendo y los servicios llegan igual.</p>", chips: ["¿Cómo me preparo para enero?", "¿Cuánto puedo gastar hoy?"] };
  }

  // ---------- 3. El ritmo de tu plata ----------
  function p3UltimaCompra() {
    var l = (state.movs || []).filter(function (x) { return x.t === "g"; }).sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : 0; }), x = p3Ultimo(l);
    if (!x) return { html: "<p>Todavía no tengo compras anotadas una por una. Las veo a medida que las registras o conectas tu banco.</p>", chips: [] };
    return { html: "<p>Tu última compra anotada fue <b>" + money(x.m) + " en " + esc(x.c || prCatNombre(x.cat)) + "</b>, el " + puFecha(x.f) + ".</p>", chips: ["¿Cuánto gasté esta semana?", "¿Cuánto llevo en " + prCatNombre(x.cat) + "?"] };
  }
  var P3_DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  function p3DiaSemana() {
    var l = (state.movs || []).filter(function (x) { return x.t === "g"; });
    if (l.length < 8) return { html: "<p>Todavía tengo pocas compras anotadas una por una (" + l.length + "). Con unas semanas más te digo qué día gastas más.</p>", chips: ["¿En qué gasto más?"] };
    var s = [0, 0, 0, 0, 0, 0, 0]; l.forEach(function (x) { var p = String(x.f).split("-"); s[new Date(+p[0], +p[1] - 1, +p[2]).getDay()] += x.m; });
    var i = s.indexOf(Math.max.apply(null, s)), tot = s.reduce(function (a, b) { return a + b; }, 0);
    return { html: "<p>El día que más gastas es el <b>" + P3_DIAS[i] + "</b>: Se lleva el " + prPct(s[i] / tot) + " de tus compras anotadas.</p><p>Si quieres bajar el gasto, ese día es el que más se nota.</p>", chips: ["¿En qué gasto más?"] };
  }
  function p3DiaPago() {
    var q = typeof proxPago === "function" ? proxPago(new Date()) : null;
    if (!q) return { html: "<p>Todavía no sé qué día te pagan. Dímelo en Inicio, en la tarjeta \"¿Cuándo te pagan?\", y te cuento cuántos días faltan y cuánto te queda hasta entonces.</p>", chips: ["¿Cuánto puedo gastar hoy?"] };
    return { html: "<p>" + (q.faltan === 0 ? "¡Hoy te pagan!" : "Tu próximo pago llega el <b>" + fechaLarga(q.f) + "</b>: " + (q.faltan === 1 ? "Mañana." : "Faltan " + q.faltan + " días.")) + "</p>", chips: ["¿Cuánta plata me queda hasta la quincena?"] };
  }
  function p3FinDeMes() {
    var f = p3Dias(), h = hoyPuedes(totalsOf(cur()));
    var x = "<p>Faltan <b>" + plural(f, "día") + "</b> para fin de mes" + (h && h.plan && h.resto > 0 ? " y te quedan " + money(redondeoMil(h.resto)) + " para el día a día: Unos " + money(redondeoMil(h.base)) + " por día" : "") + ".</p>";
    return { html: x, chips: ["¿Cómo cierro el mes?", "¿Cuánto puedo gastar hoy?"] };
  }
  function p3Dura() {
    var t = totalsOf(cur()), h = hoyPuedes(t), u = prCierreUno(), f = p3Dias() + 1;
    var ritmo = u.P && u.P.ritmo ? u.P.ritmo : 0;
    if (!h || !h.plan || !ritmo) return { reescribir: "me alcanza hasta fin de mes" };
    var resto = Math.max(0, h.resto), dura = Math.floor(resto / ritmo);
    var x = "<p>Para el día a día (mercado, transporte, salidas) te quedan <b>" + money(redondeoMil(resto)) + "</b> de lo que planeaste este mes.</p>";
    x += dura >= f ? "<p>A tu ritmo de " + money(Math.round(ritmo / 100) * 100) + " al día, <b>te alcanza hasta fin de mes</b>.</p>"
      : "<p>A tu ritmo de " + money(Math.round(ritmo / 100) * 100) + " al día, " + (dura < 1 ? "<b>ya casi no te alcanza</b>" : dura === 1 ? "te alcanza para <b>un día</b>" : "te alcanza para unos <b>" + dura + " días</b>") + ", y faltan " + f + " contando hoy. " + (resto >= 1000 ? "Para llegar, ve con unos " + money(redondeoMil(resto / f)) + " al día." : "Lo que gastes de aquí a fin de mes sale de lo necesario o de tu ahorro: Mejor planes sencillos.") + "</p>";
    return { html: x, chips: ["¿Cómo cierro el mes?", "¿Cuánto puedo gastar hoy?"] };
  }
  function p3EnRojo() {
    var t = totalsOf(cur()), u = prCierreUno(), neg = (state.cuentas || []).filter(function (c) { return c.tipo !== "tarjeta" && c.saldo < 0; });
    var x = t.saldo >= 0 ? "<p><b>No, no estás en rojo</b>: De lo que te entró este mes te quedan " + money(t.saldo) + ".</p>" : "<p><b>Sí, este mes vas en rojo</b>: Has gastado " + money(-t.saldo) + " más de lo que te entró.</p>";
    if (t.saldo >= 0 && u.actual && u.centro < 0) x += "<p>Ojo: A este ritmo cerrarías el mes con unos " + prMil(u.centro) + " de menos. Todavía estás a tiempo de ajustar.</p>";
    if (neg.length) x += "<p>Y " + esc(neg[0].nombre) + " está en negativo (" + money(neg[0].saldo) + ").</p>";
    return { html: x, chips: ["¿Cómo cierro el mes?", "¿Qué me recomiendas?"] };
  }
  function p3Puntaje() {
    var t = totalsOf(cur()), p = puntaje(t), ing = t.ingReal || t.ingPlan, tasa = ing ? t.ahorro / ing : 0, lis = [];
    var conPlan = 0, ok = 0, pas = [];
    Object.keys(t.byCat).forEach(function (id) { var x = t.byCat[id], c = catById(id) || { group: "gus" }; if (!x.plan) return; conPlan++; if (c.group === "aho" ? x.real >= x.plan : x.real <= x.plan) ok++; else if (c.group !== "aho") pas.push(id); });
    var rd = ing ? (t.byCat.deudas ? t.byCat.deudas.real : 0) / ing : 0;
    lis.push("<li><b>Ahorro</b> (hasta 35 puntos): " + (tasa >= 0.2 ? "Ya lo tienes completo." : "Llega al 20 % de lo que te entra: Te faltan " + money(Math.ceil((0.2 * ing - t.ahorro) / 1000) * 1000) + ".") + "</li>");
    lis.push("<li><b>Cumplir el plan</b> (hasta 30): " + (pas.length ? "Te faltan " + p3Lista(pas.map(function (id) { return esc(prCatNombre(id)); })) + ", que van por encima del plan." : "Ya lo tienes completo.") + "</li>");
    lis.push("<li><b>No gastar más de lo que entra</b> (15): " + (t.saldo >= 0 ? "Ya lo tienes." : "Te faltan " + money(-t.saldo) + ".") + "</li>");
    lis.push("<li><b>Cuotas de deudas</b> (hasta 20): " + (rd <= 0.2 ? "Completo: Tus cuotas no pasan del 20 % de lo que entra." : "Tus cuotas son el " + prPct(rd) + " de lo que entra; bajan los puntos desde el 20 %.") + "</li>");
    return { html: "<p>Tu puntaje es <b>" + p.score + " de 100</b>. Sale de cuatro cosas; así subes:</p><ul class=\"pr-lista\">" + lis.join("") + "</ul>", chips: ["¿Cómo bajo " + (pas[0] ? prCatNombre(pas[0]) : "mis gastos") + "?", "¿Cuánto debería ahorrar al mes?"] };
  }

  // ---------- 4. Cuentas rápidas y datos ----------
  function p3Num(x) { return +String(x).replace(",", "."); }
  function p3Calcula(s) {
    var t = s.t, m;
    if ((m = /\b(\d+(?:[.,]\d+)?) ?(?:%|por ?ciento) de (\d+)\b/.exec(t))) { var v = p3Num(m[1]) / 100 * +m[2]; return "El " + String(m[1]).replace(".", ",") + " % de " + money(+m[2]) + " es <b>" + money(Math.round(v)) + "</b>."; }
    if ((m = /\b(\d+) (?:entre|dividido entre|dividido en|dividido por|en|para) (\d{1,2}|dos|tres|cuatro|cinco|seis) ?(personas|partes|amigos)?\b/.exec(t)) && /divid|repart|entre/.test(t)) {
      var n = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 }[m[2]] || +m[2]; if (!(n > 0)) return null;
      return money(+m[1]) + " entre " + n + " son <b>" + money(Math.round(+m[1] / n)) + "</b> " + (/personas|amigos/.test(t) ? "por persona" : "cada parte") + ".";
    }
    if ((m = /^(?:cuanto es )?(\d+) (mas|menos|por|x) (\d+)$/.exec(t.replace(/[¿?]/g, "").trim()))) {
      var a = +m[1], b = +m[3], r = m[2] === "mas" ? a + b : m[2] === "menos" ? a - b : a * b;
      return money(a) + " " + (m[2] === "x" ? "por" : m[2] === "mas" ? "más" : m[2]) + " " + (m[2] === "por" || m[2] === "x" ? b : money(b)) + " es <b>" + money(r) + "</b>.";
    }
    return null;
  }
  function p3Cdt(monto, tasa, dias) {
    dias = dias || 360;
    if (!tasa) { PR.pulido = { tipo: "cdt", monto: monto, dias: dias }; return { html: "<p>¡Te lo calculo! ¿Qué tasa te ofrecen, efectiva anual? Las tasas cambian cada semana: Mírala en la página de tu banco o en la Superfinanciera.</p>", chips: ["Al 8 %", "Al 9 %", "Al 10 %"] }; }
    var g = Math.round(monto * (Math.pow(1 + tasa / 100, dias / 365) - 1));
    return { html: "<p>Un CDT de <b>" + money(monto) + "</b> al " + String(tasa).replace(".", ",") + " % E. A. por " + dias + " días te da unos <b>" + money(g) + "</b> de rendimientos, antes de la retención en la fuente.</p>"
      + "<p>No la puedes sacar antes del plazo. Si es tu colchón para imprevistos, mejor una cuenta de ahorros que puedas mover.</p>", chips: ["¿Qué es un CDT?", "¿Dónde invierto?"] };
  }
  function p3Aux() {
    var y = d0().getFullYear();
    return { html: "<p>El auxilio de transporte es un pago extra para quienes ganan hasta dos salarios mínimos: Para " + y + " es de <b>" + money(AUX_TRANSPORTE) + "</b> al mes.</p><p>No te lo descuentan de salud ni pensión, pero sí cuenta para la prima y las cesantías.</p>", chips: ["¿Cuánto me dan de prima?", "¿Cuál es el salario mínimo?"] };
  }
  function p3Doble() {
    var r = puSeguir("¿Tengo cobros repetidos?");
    return { html: "<p>Si te cobraron dos veces lo mismo:</p><ol class=\"pr-lista\"><li><b>Míralo en tu extracto o en la app del banco</b>: A veces el segundo cobro es una reserva que se cae sola en unos días.</li>"
      + "<li><b>Si sigue ahí, llama a tu banco</b> y pide la reversión del cobro repetido. Ten a mano la fecha, el valor y el comercio.</li><li><b>Avísale también al comercio</b>, que puede devolverlo de su lado.</li></ol>" + r.html, chips: r.chips };
  }

  // ---------- 5. Situaciones de la vida ----------
  function p3Papas(s) {
    var ing = puIng(), quien = /\bmi mama\b/.test(s.r) ? "a tu mamá" : /\bmi papa\b/.test(s.r) ? "a tu papá" : /\bmi (hermano|hermana)\b/.test(s.r) ? "a tu " + /\bmi (hermano|hermana)\b/.exec(s.r)[1] : /\bmi familia\b/.test(s.r) ? "a tu familia" : "a tus papás";
    return { html: "<p>Ayudar " + quien + " dice mucho de ti. Para que no te desacomode:</p><ul class=\"pr-lista\"><li><b>Vuélvelo un gasto fijo</b>: Decide cuánto puedes dar cada mes" + (ing ? " (por ejemplo, el 5 % de lo que te entra son " + money(redondeoMil(ing * 0.05)) + ")" : "") + " y agrégalo en Tu presupuesto.</li>"
      + "<li><b>Dilo con claridad</b>: Una cifra fija y un día fijo evitan pedidos sueltos que no esperabas.</li><li><b>No dejes tu ahorro en cero</b>: Si a ti te va bien, los puedes seguir ayudando.</li></ul>", chips: ["¿Cuánto debería ahorrar al mes?"] };
  }
  function p3Minimo() {
    var tot = SMMLV + AUX_TRANSPORTE;
    return { html: "<p>Con el mínimo se puede ahorrar, poco a poco. Lo que más funciona:</p><ol class=\"pr-lista\"><li><b>Empieza pequeño</b>: Un 5 % de " + money(tot) + " (mínimo más auxilio) son unos " + money(redondeoMil(tot * 0.05)) + " al mes. Lo importante es la costumbre.</li>"
      + "<li><b>Apártalo el día que te pagan</b>, antes de gastar, en una cuenta aparte o un bolsillo.</li><li><b>Usa la prima y los extras</b>: Ahí está la mitad del ahorro de quien gana el mínimo.</li><li><b>Cuida los gastos pequeños</b>: Domicilios, paquetes y tintos se suman rápido.</li></ol>", chips: ["¿Cuáles son mis gastos hormiga?", "¿Cuánto me dan de prima?"] };
  }
  function p3Casa() {
    var v = puCatMes("vivienda"), arr = v.real || v.plan, ing = puIng();
    return { html: "<p>Depende menos del \"arriendo es plata perdida\" y más de estos números:</p><ul class=\"pr-lista\"><li><b>La cuota inicial</b>: Suele ser del 20 % al 30 % del valor, más escrituras y gastos de notaría.</li>"
      + "<li><b>La cuota del crédito</b> no debería pasar del 30 % de lo que te entra" + (ing ? ": Con tus ingresos, unos " + money(redondeoMil(ing * 0.3)) : "") + ".</li><li><b>Lo que no ves en el arriendo</b>: Predial, administración, arreglos y seguros.</li>"
      + "<li><b>Tu colchón</b>: Compra cuando tengas tu fondo de emergencia, no con él.</li></ul>" + (arr ? "<p>Hoy pagas " + money(arr) + " de arriendo: Si la cuota quedara cerca de eso y tienes la inicial, comprar empieza a tener sentido.</p>" : ""), chips: ["¿El arriendo es mucho para lo que gano?", "¿Tengo fondo de emergencia?"] };
  }
  function p3Treinta() {
    var ing = puIng();
    return { html: "<p>No hay una cifra exacta, pero sí una buena guía para tus 30:</p><ul class=\"pr-lista\"><li><b>Un colchón</b> de 3 a 6 meses de tus gastos necesarios.</li><li><b>Sin deudas caras</b> como la tarjeta o los créditos de consumo.</li>"
      + "<li><b>Ahorro constante</b> del 10 % al 20 % de lo que te entra" + (ing ? " (con tus ingresos, entre " + money(redondeoMil(ing * 0.1)) + " y " + money(redondeoMil(ing * 0.2)) + " al mes)" : "") + ".</li><li><b>Tus aportes a pensión al día</b>.</li></ul><p>Compárate con tu mes pasado, no con los demás.</p>", chips: ["¿Tengo fondo de emergencia?", "¿Cuánto debería ahorrar al mes?"] };
  }
  function p3Netflix(s) {
    var b = puCatMes("suscripciones"), nom = (/\b(netflix|spotify|disney|hbo|max|prime|youtube|star|paramount|crunchyroll|apple)\b/.exec(s.t) || [, "esa suscripción"])[1];
    return { html: "<p>Una buena pregunta para decidir: ¿La usaste en las últimas dos semanas? Si no, cancélala; la puedes volver a activar el mes que quieras ver algo.</p>"
      + (b.plan || b.real ? "<p>En suscripciones llevas " + money(b.real || b.plan) + " al mes: " + money((b.real || b.plan) * 12) + " al año.</p>" : "")
      + "<p>Un truco que funciona: Una suscripción a la vez, y rotarlas por mes.</p>", chips: ["¿Cuánto pago de suscripciones al año?"] };
  }
  function p3Persona() {
    return { html: "<p>Claro. En el menú, en <b>Ayuda</b>, puedes escribirnos una PQR y te responde una persona. Te damos un número de radicado para que le hagas seguimiento.</p><p>Mientras tanto, si es sobre tus números, aquí sigo.</p>", chips: ["¿Qué puedo preguntarte?"] };
  }

  // ---------- 6. Frases que piden ir a otra pantalla ----------
  function p3Anota(dicho) {
    setTimeout(function () { abrirCharla(dicho); }, reduceMotion ? 0 : 900);
    var tipo = /\bprest/.test(nrm(dicho)) ? "Queda en <b>Te deben</b> cuando lo confirmes." : /\b(me pagaron|me pago|recibi|me llego|me entro|me consignaron)\b/.test(nrm(dicho)) ? "Queda como ingreso cuando lo confirmes." : "";
    return { html: "<p>¡Listo! Lo anoto: <b>" + esc(dicho) + "</b>. Te abro <b>Cuéntame</b> para que lo confirmes." + (tipo ? " " + tipo : "") + "</p>", chips: [] };
  }
  function p3Traslado() {
    return { html: "<p>No muevo plata en tu banco: Todo lo de Finti se queda en tu teléfono. Haz la transferencia en la app de tu banco.</p><p>Cuando me llegue el aviso, lo marco como traslado entre tus cuentas: No cuenta como gasto. Si no tienes los avisos conectados, ajusta los dos saldos en Cuentas.</p>", chips: ["¿Cuánta plata tengo en total?"], guia: "bancos" };
  }
  function p3Recuerda(s) {
    var b = state.porPagar.filter(function (x) { var w = nrm(x.nombre || "").split(" ").filter(function (p) { return p.length > 3; })[0]; return w && new RegExp("\\b" + w.slice(0, 6)).test(s.t); })[0];
    if (b) return { html: "<p>Ya lo tengo: <b>" + esc(b.nombre) + "</b>, " + money(b.monto) + (b.f === "mensual" ? ", el " + b.dia + " de cada mes" : "") + ". Te aviso en Inicio " + (b.aviso ? b.aviso + " días antes" : "antes de que venza") + " y, si activaste las notificaciones, también en el celular.</p>"
      + (prPagosPendientes(0).some(function (x) { return x.nombre === b.nombre; }) ? "<p>Ojo: El de este mes ya está vencido. Págalo apenas puedas.</p>" : ""), chips: ["¿Qué tengo que pagar?"] };
    return { html: "<p>Agrégalo en <b>Cuentas</b>, en \"Por pagar\", con su valor y el día: Te aviso antes de que venza.</p>", chips: ["¿Qué tengo que pagar?"], guia: "pagos" };
  }
  function p3CreaMeta(s) {
    var m = s.montos[0], mes = prLMes(s.t), que = (/\b(viaje|paseo|vacaciones|carro|moto|casa|apartamento|celular|computador|matricula|estudio|boda|fiesta|regalo|emergencia)\b/.exec(s.t) || [])[1];
    var h = "<p>Las metas se crean en <b>Metas</b>: Toca \"Nueva meta\", ponle nombre, valor y fecha. Te muestro cómo.</p>";
    if (m) h = prLPlan(m, mes, false, que ? (que === "vacaciones" ? "las vacaciones" : que === "emergencia" ? "tu fondo de emergencia" : "el " + que) : "") + h;
    return { html: h, chips: ["¿Cómo voy con mis metas?"], guia: "metas" };
  }
  function p3SubePlan(s) {
    var cat = p3Cat(s), m = s.montos[0], b = cat ? puCatMes(cat) : null;
    var h = "<p>Todavía no cambio tu presupuesto desde aquí: Hazlo en <b>Movimientos</b>, en Tu presupuesto" + (cat ? ", en la fila de " + esc(prCatNombre(cat)) : "") + ".</p>";
    if (cat && m && b) {
      var dif = m - b.plan;
      h = "<p>Pasar " + esc(prCatNombre(cat)) + " de " + money(b.plan) + " a " + money(m) + " son " + money(Math.abs(dif)) + (dif > 0 ? " más" : " menos") + " al mes." + (dif > 0 ? " Lo ideal es sacarlos de los gustos para no descuadrar el mes." : "") + "</p>" + h;
    }
    return { html: h, chips: cat ? ["¿Qué categoría puedo recortar?"] : [], guia: "presupuesto" };
  }

  // ---------- Cómo se elige ----------
  var PU_CASOS3 = [
    // 1. Seguimientos
    ["estaMal", function (s) { return /^(eso )?(esta|estas|es|esta todo) (mal|malo|equivocad[oa])( eso)?$|^(te equivocaste|no es asi|eso no es asi|eso no es cierto|no es cierto|mentira|no cuadra|eso no cuadra|esta mal eso|no es correcto)$/.test(s.r); }, p3EstaMal],
    ["noEntendi", function (s) { return /^(no (te )?entendi( nada)?|no entiendo|no te entiendo|que\?*|como asi|no me quedo claro|no comprendo|en espanol|traduceme eso)$/.test(s.r); }, p3NoEntendi],
    ["siguiente", function (s) { return /^(ok |bueno |listo |vale |dale )?(y )?(ahora que|ahora que hago|que hago ahora|que sigue|y ahora|que mas hago)$/.test(s.r) && !/^(consejo|pulido:otroConsejo)$/.test(s.antes); }, p3Siguiente],
    ["comparaMes", function (s) { return /^(y )?(comparalo|comparemoslo|comparar|compara|comparado|frente|vs|y) (con|a|contra) (el mes pasado|el mes anterior|(el mes de )?(?:\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b))$/.test(s.r) && /^(gasto|comparar|top|pulido:(esMucho|detalleCat|masDetalle|gastandoMucho|alAno|alDia))$/.test(s.antes); }, function (s) {
      var m = new RegExp("\\b(" + P3_MESES + ")\\b").exec(s.r), k = m ? prPeriodo(m[1]).k : addMonths(nowKey(), -1); return p3ComparaMes(s.cat, k);
    }],
    ["finDeSemana", function (s) { return /\b(fin de semana|finde)\b/.test(s.r) && (/^(y )?(el |este |para el |en el )?(fin de semana|finde)$/.test(s.r) && PU_HOY.test(s.antes) || /\bcuanto (puedo|podre|podria) gastar (el|este|en el|para el) (fin de semana|finde)\b/.test(s.r)); }, p3FinDeSemana],
    ["urgente", function (s) { return /\b(mas urgente|primero|cual pago primero|que pago primero|cual va primero|cual vence primero)\b/.test(s.r) && (s.antes === "pagos" || /\b(pago|pagos|cuenta|cuentas|factura|recibo)\b/.test(s.r) && !/\bdeudas?\b/.test(s.r)); }, p3Urgente],
    ["prioriza", function (s) { return /\b(cual|que meta|cual meta) (priorizo|va primero|hago primero|empiezo|es mas importante)\b|\bpriorizo\b|\bque meta (priorizo|primero)\b/.test(s.r) && (s.antes === "metas" || /\bmetas?\b/.test(s.r)); }, p3Prioriza],
    ["typos", function (s) { return /\b(quda|qeda|qda|cuamto|cuanro|cunto|cuantp|gastdo)\b/.test(s.r); }, function (s) {
      return { reescribir: s.texto.replace(/\bquda\b|\bqeda\b|\bqda\b/gi, "queda").replace(/\bcuamto\b|\bcuanro\b|\bcunto\b|\bcuantp\b/gi, "cuanto").replace(/\bgastdo\b/gi, "gastado") };
    }],
    // 2. El año y la temporada
    ["anoResumen", function (s) { return /\b(como me fue|como me ha ido|como fue|como va|resumen|balance|como cerre|como cerro)\b/.test(s.r) && /\b(en 20\d\d|el ano|este ano|del ano|mi ano|en el ano|ano pasado|20\d\d)\b/.test(s.r) || /^(mi ano|resumen del ano|balance del ano)$/.test(s.r); }, function (s) {
      var m = /\b(20\d\d)\b/.exec(s.r); return p3Ano(m ? +m[1] : /ano pasado/.test(s.r) ? d0().getFullYear() - 1 : d0().getFullYear());
    }],
    ["mejorMes", function (s) { return /\b(mejor|peor|mas apretado|mas duro|mas malo) mes\b|\bmes (mas )?(duro|apretado|malo|bueno)\b/.test(s.r) && !/\b(este|el) mes (mas )?(bueno|malo)\b/.test(s.r); }, function (s) { return p3MejorMes(/\b(peor|apretado|duro|malo)\b/.test(s.r)); }],
    ["plan2027", function (s) { return /\b(proposito|propositos|plan|metas|planear|organizarme|organizar)\b.*\b(20\d\d|ano que viene|proximo ano|ano nuevo|nuevo ano|el otro ano)\b/.test(s.r) && !/\b(cuanto|celebr|fiesta|gastar)\b/.test(s.r) || /^plan para 20\d\d$/.test(s.r); }, p3Plan2027],
    ["navidad", function (s) { return /\b(navidad|navideno|navidenos|regalos de navidad|novena|novenas|aguinaldos)\b/.test(s.r) && /\b(cuanto|que|en que|llevo|gaste|he gastado|gastado)\b/.test(s.r) && !/\b(deberia|puedo|presupuesto para|cuanto gastar)\b/.test(s.r); }, p3Navidad],
    ["anoNuevo", function (s) { return /\b(ano nuevo|fin de ano|31 de diciembre|nochevieja|la fiesta de fin de ano|navidad)\b/.test(s.r) && /\b(deberia|puedo|cuanto gastar|cuanto gasto|presupuesto|celebrar|me alcanza)\b/.test(s.r); }, p3AnoNuevo],
    // 3. El ritmo de tu plata
    ["ultimaCompra", function (s) { return /\b(ultima|ultimo) (compra|gasto|movimiento|pago que hice)\b|\b(que|cual) (fue|es) lo ultimo que (compre|gaste|pague)\b/.test(s.r); }, p3UltimaCompra],
    ["diaSemana", function (s) { return /\bque dia (de la semana )?(gasto|gaste|compro) mas\b|\bdia de la semana\b.*\b(gasto|gaste) mas\b/.test(s.r); }, p3DiaSemana],
    ["diaPago", function (s) { return /\b(que dia|cuando) (me pagan|me consignan|me llega el sueldo|me cae la plata|pagan|es el pago|me entra el sueldo|cae la quincena)\b|\bcuanto falta para (que me paguen|el pago|la quincena)\b/.test(s.r); }, p3DiaPago],
    ["finDeMes", function (s) { return /^(y )?cuanto (me )?falta para (fin|final|el fin|el final) de(l)? mes$|^cuantos dias (faltan|quedan) (para fin de mes|del mes)$/.test(s.r); }, p3FinDeMes],
    ["dura", function (s) { return /\b(cuanto|hasta cuando|cuantos dias) (me )?(dura|va a durar|alcanza|me alcanza) (la plata|el sueldo|lo que tengo|la quincena|lo que me queda)\b/.test(s.r); }, p3Dura],
    ["enRojo", function (s) { return /^(y )?(estoy|voy|ando|quede|estoy quedando) (en )?(rojo|en negativo|negativo|quebrado|en la quiebra|sin plata)$/.test(s.r) || /\bestoy en rojo\b/.test(s.r); }, p3EnRojo],
    ["puntaje", function (s) { return /\b(como|que hago para|que tengo que hacer para) (subo|subir|mejoro|mejorar|aumento|aumentar)\b.*\b(puntaje|salud financiera|calificacion|nota)\b|\bpor que (mi|tengo) (puntaje|salud financiera)\b/.test(s.r) && !/\b(datacredito|transunion|centrales|credito)\b/.test(s.r); }, p3Puntaje],
    // 4. Cuentas rápidas y datos
    ["calcula", function (s) { return /\d/.test(s.t) && /\b(%|por ?ciento|entre|dividido|divide|dividir|repartir|reparte|mas|menos|por|x)\b|%/.test(s.t) && !!p3Calcula(s) && !/\b(gaste|gastar|ahorro|ahorrar|recorto|recortar|menos en|mas en|sueldo|salario|me suben|aumentan)\b/.test(s.t); }, function (s) {
      return { html: "<p>" + cap(p3Calcula(s)) + "</p>", chips: ["¿Cuánto puedo gastar hoy?"] };
    }],
    ["cdt", function (s) { return /\bcdt\b/.test(s.r) && (s.montos.length > 0 || /\b(cuanto (me )?(da|rinde|gano|paga)|rendimiento)\b/.test(s.r)); }, function (s) {
      var tasa = /\b(?:al|a una tasa de|tasa del?) (\d+(?:[.,]\d+)?) ?(?:%|por ?ciento)/.exec(s.t), d = /\b(\d{2,3}) dias\b/.exec(s.t), mm = /\b(\d{1,2}) meses\b/.exec(s.t);
      if (!s.montos.length) { PR.pulido = { tipo: "cdtMonto" }; return { html: "<p>¡Te lo calculo! ¿De cuánto sería el CDT?</p>", chips: prLMontosChips([1000000, 5000000, 10000000]) }; }
      return p3Cdt(s.montos[0], tasa ? p3Num(tasa[1]) : 0, d ? +d[1] : mm ? +mm[1] * 30 : 360);
    }],
    ["minimoAno", function (s) { var m = /\b(salario minimo|el minimo)\b.*\b(20\d\d)\b/.exec(s.r); return !!m && +m[2] > SMMLV_ANO && /\b(cuanto|cual|de cuanto|que)\b/.test(s.r); }, function (s) {
      var y = /\b(20\d\d)\b/.exec(s.r)[1], v = typeof SMMLV_TABLA === "object" && SMMLV_TABLA[y];
      if (v) return { html: "<p>Para " + y + " el salario mínimo es de <b>" + money(v.smmlv) + "</b> al mes, más el auxilio de transporte (" + money(v.aux) + ") si ganas hasta dos salarios mínimos. Rige desde el 1 de enero de " + y + ".</p>", chips: ["¿Cuánto me dan de prima?"] };
      var r = puSeguir("¿Cuál es el salario mínimo?"); return { html: "<p>Todavía no tengo cargado el salario mínimo de " + y + " en Finti.</p>" + r.html, chips: r.chips };
    }],
    ["auxilio", function (s) { return /\b(auxilio|subsidio) de transporte\b/.test(s.r); }, p3Aux],
    ["datacredito", function (s) { return /\b(datacredito|transunion|cifin|centrales de riesgo|reportado|reporte negativo)\b/.test(s.r); }, function () { return puSeguir("¿Qué es Datacrédito?"); }],
    ["doble", function (s) { return /\b(me (cobraron|cobro|descontaron)) (doble|dos veces|repetido)\b|\bcobro (doble|repetido)\b/.test(s.r); }, p3Doble],
    // 5. Situaciones de la vida
    ["parejaGasta", function (s) { return /\bmi (esposa|esposo|pareja|novia|novio|marido|mujer|senora) (gasta|se gasta|bota|derrocha|compra)( mucho| demasiado| todo| un monton)?\b/.test(s.r); }, function () { var r = puPareja(); return { html: r.html.replace("¡Qué bueno que lo hablen! ", "Es normal que pase, y se arregla mejor con números que con reclamos. "), chips: r.chips }; }],
    ["bajamos", function (s) { return !!p3Cat(s) && /\b(como|que hacemos para|que podemos hacer para) (le )?(bajamos|reducimos|recortamos|ahorramos|controlamos)\b/.test(s.r); }, function (s) { return puComoBajo(p3Cat(s)); }],
    ["papas", function (s) { return /\b(mis papas|mi mama|mi papa|mi familia|mis padres|mi hermano|mi hermana)\b.*\b(me piden|me pide|piden|pide|pedirme|ayudar|ayudo|le doy|les doy|mando|les mando|le mando)\b.*\b(plata|dinero|cada mes|mensual)?/.test(s.r) && !s.montos.length && !/\bprest/.test(s.r); }, p3Papas],
    ["minimo", function (s) { return /\b(gano|ganando|me pagan|con) (el )?(minimo|salario minimo|un minimo)\b/.test(s.r) && /\b(ahorr\w*|alcanza|vivir|organiz\w*|como)\b/.test(s.r); }, p3Minimo],
    ["casa", function (s) { return /\b(comprar|compro) (casa|apartamento|vivienda)\b/.test(s.r) && /\b(arrend\w*|arriendo|vale la pena|conviene|o seguir|mejor)\b/.test(s.r); }, p3Casa],
    ["treinta", function (s) { return /\b(cuanto|que) (deberia|debo|deberiamos) (tener|haber ahorrado|tener ahorrado)\b.*\b(a los|antes de los|para los) \d{2}\b/.test(s.r); }, p3Treinta],
    ["netflix", function (s) { return /\b(cancel\w*|quito|quitar|dejo|dejar|vale la pena|sirve|me conviene)\b/.test(s.r) && /\b(netflix|spotify|disney|hbo|max|prime video|amazon prime|youtube premium|paramount|crunchyroll|apple tv|suscripcion|suscripciones)\b/.test(s.r) && !/\bcuanto\b/.test(s.r); }, p3Netflix],
    ["persona", function (s) { return /\b(hablar|comunicarme|contactar|escribirle) (con|a) (una persona|alguien|un humano|un asesor|soporte|servicio al cliente)\b|\b(quiero|necesito) (un humano|una persona|un asesor de verdad)\b/.test(s.r); }, p3Persona],
    // 6. Frases que piden ir a otra pantalla
    ["anotaQue", function (s) { return /^(anota|anotame|apunta|registra|pon) que /.test(s.r) || /^(le|les) preste\b/.test(s.r) || /^(anota|registra|anotame) (que )?(me pagaron|recibi|me llego|me consignaron|le preste)\b/.test(s.r); }, function (s) {
      return p3Anota(s.texto.replace(/^\s*(anota|anótame|anotame|apunta|registra|pon)\s+(que\s+)?/i, "").trim());
    }],
    ["traslado", function (s) { return /\b(pasame|pasa|mueve|muevele|mueveme|transfiere|transfiereme|manda|mandame|consigna|consignale) /.test(s.r) && /\b(de|desde) (mis |mi |la |el )?(ahorros|cuenta|nequi|daviplata|bancolombia|efectivo|banco)\b.*\b(a|para) (mi |la |el )?(nequi|daviplata|ahorros|cuenta|bancolombia|efectivo|tarjeta)\b/.test(s.r); }, p3Traslado],
    ["recuerda", function (s) { return /\b(recuerdame|recordarme|avisame|acuerdame|me recuerdas|me avisas)\b/.test(s.r) && /\b(pagar|pago|cuota|arriendo|factura|recibo|servicios|vence)\b/.test(s.r); }, p3Recuerda],
    ["creaMeta", function (s) { return /\b(crea|creame|crear|haz|hazme|abre|abreme|arma|armame|agrega|agregame|ponme) (una )?meta\b/.test(s.r); }, p3CreaMeta],
    ["subePlan", function (s) { return /\b(sube|subele|subir|baja|bajale|bajar|cambia|cambiale|cambiar|pon|ponle|ajusta|ajustale) (el )?(plan|presupuesto|tope|limite) (de|del|para|a) /.test(s.r) || /\b(subele|bajale|ponle) (a )?\w+ (a|hasta) \d/.test(s.t); }, p3SubePlan]
  ];

  // Lo que se espera: La tasa o el monto del CDT
  var _p3Continuar = puContinuar;
  puContinuar = function (pl, texto) {
    if (pl && (pl.tipo === "cdt" || pl.tipo === "cdtMonto")) {
      var t = puT(texto), n = /(\d+(?:[.,]\d+)?)/.exec(t), mm = prLMontos(texto);
      if (pl.tipo === "cdt" && n && +String(n[1]).replace(",", ".") > 0 && +String(n[1]).replace(",", ".") < 40) return p3Cdt(pl.monto, +String(n[1]).replace(",", "."), pl.dias);
      if (pl.tipo === "cdtMonto" && mm.length) return p3Cdt(mm[0], 0, 360);
      return null;
    }
    return _p3Continuar(pl, texto);
  };

  PU_CASOS3.forEach(function (c) { var f = c[1]; c[1] = function (s) { return s.r.split(" ").length <= 13 && f(s); }; });
  PU_CASOS.unshift.apply(PU_CASOS, PU_CASOS3);

  // Una respuesta puede traer la guía paso a paso (r.guia), como las de "¿cómo hago…?"
  $("pr-log").addEventListener("click", function (e) {
    var b = e.target.closest("[data-p3-historia]"); if (!b) return;
    try { abrirHistoria(true); } catch (er) { reportarError("historia desde preguntale: " + (er && er.message), er && er.stack, "preguntas"); }
  });
