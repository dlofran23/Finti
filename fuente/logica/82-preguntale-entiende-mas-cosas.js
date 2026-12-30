  // ===================== Pregúntale entiende más cosas (24 de diciembre de 2026) =====================
  // Segunda ronda de pulido: Con 65 frases nuevas (fechas, la tarjeta, enero, lo de cada año, el arriendo frente a lo que
  // entra, metas, ahorro del año, seguimientos como "¿y al día?" o "dame más detalle") salieron mal unas 30. Aquí van sus
  // respuestas. Usa lo de 81 (PU_CASOS, puSeguir, PR.pulido): Estos casos van antes que los de 81.

  function puMesK(k) { return state.meses[k] ? totalsOf(state.meses[k]) : null; }
  function puCatMes(id, k) { var t = puMesK(k || state.mes); return t && t.byCat[id] ? t.byCat[id] : { plan: 0, real: 0 }; }
  function puDiasMes() { var d = d0(); return state.mes === nowKey() ? d.getDate() : dim(+state.mes.slice(0, 4), +state.mes.slice(5, 7)); }
  function puMovsCat(id, k) { k = k || state.mes; return (state.movs || []).filter(function (x) { return x.t === "g" && x.cat === id && String(x.f).slice(0, 7) === k; }).sort(function (a, b) { return b.m - a.m; }); }
  function puFecha(f) { var p = String(f).split("-"); return +p[2] + " de " + MESES[+p[1] - 1]; }
  function puCatDe(s) { return prCats(s.t).filter(function (id) { return id !== "ahorro"; })[0] || ""; }

  // ---------- Una categoría: el detalle, si es mucho, al año y al día ----------
  function puDetalleCat(id) {
    var nom = prCatNombre(id), b = puCatMes(id), filas = cur().gastos.filter(function (r) { return r.cat === id && (r.plan || r.real); }), movs = puMovsCat(id), h;
    h = "<p>En " + esc(nom) + " llevas <b>" + money(b.real) + "</b> este mes" + (b.plan ? " de " + money(b.plan) + " que planeaste" : "") + ".</p>";
    if (filas.length > 1 || (filas.length === 1 && !movs.length)) h += "<p>En tu presupuesto:</p><ul class=\"pr-lista\">" + filas.map(function (r) { return "<li>" + esc(r.concepto || nom) + ": " + money(r.real) + (r.plan ? " de " + money(r.plan) : "") + "</li>"; }).join("") + "</ul>";
    if (movs.length) h += "<p>Lo que anotaste uno por uno:</p><ul class=\"pr-lista\">" + movs.slice(0, 6).map(function (x) { return "<li>" + money(x.m) + " en " + esc(x.c || nom) + " (" + puFecha(x.f) + ")</li>"; }).join("") + "</ul>" + (movs.length > 6 ? "<p>Y " + plural(movs.length - 6, "más") + ".</p>" : "");
    PR.ctx = { intent: "gasto", cat: id };
    return { html: h, chips: ["¿Eso es mucho?", "¿Cómo bajo " + nom + "?"] };
  }
  function puEsMucho(id) {
    var nom = prCatNombre(id), b = puCatMes(id), ing = puIng(), kp = addMonths(state.mes, -1), bp = state.meses[kp] ? puCatMes(id, kp) : null, lis = [];
    if (b.plan) lis.push(b.real > b.plan ? "<li><b>Frente a tu plan</b>: Te pasaste " + money(b.real - b.plan) + " de los " + money(b.plan) + " que planeaste.</li>" : "<li><b>Frente a tu plan</b>: Vas en el " + prPct(b.real / b.plan) + " de lo que planeaste" + (state.mes === nowKey() ? ", y va el " + prPct(puDiasMes() / dim(d0().getFullYear(), d0().getMonth() + 1)) + " del mes" : "") + ".</li>");
    if (bp && bp.real) lis.push("<li><b>Frente al mes pasado</b>: " + (Math.abs(b.real - bp.real) < 1000 ? "Vas igual (" + money(bp.real) + ")." : b.real > bp.real ? "Vas " + money(b.real - bp.real) + " más." : "Vas " + money(bp.real - b.real) + " menos.") + "</li>");
    if (ing) lis.push("<li><b>Frente a lo que te entra</b>: Es el " + prPct(b.real / ing) + ".</li>");
    var mucho = b.plan && b.real > b.plan, casi = !mucho && b.plan && b.real >= b.plan * 0.85;
    PR.ctx = { intent: "gasto", cat: id };
    return { html: "<p>" + (mucho ? "Un poco sí: " + cap(esc(nom)) + " va por encima de lo que planeaste." : casi ? "Todavía no te pasas, pero ya casi llegas a lo planeado en " + esc(nom) + ": Te quedan " + money(b.plan - b.real) + "." : "No, va bien: " + cap(esc(nom)) + " está dentro de lo que planeaste.") + "</p><ul class=\"pr-lista\">" + lis.join("") + "</ul>"
      + (mucho ? "<p>Si es algo que valoras, súbele el plan. Si no, lo que queda del mes ve más suave en " + esc(nom) + " y el próximo ponle un tope.</p>" : ""),
      chips: mucho ? ["¿Cómo bajo " + nom + "?", "¿Y si recorto " + nom + " un 20 %?"] : ["¿En qué gasto más?", "¿Cómo cierro el mes?"] };
  }
  function puAlAno(id) {
    var nom = id ? prCatNombre(id) : "", b = id ? puCatMes(id) : null, t = totalsOf(cur()), v = id ? Math.max(b.real, b.plan) : Math.max(t.gasReal, t.gasPlan);
    return { html: "<p>Si cada mes es como este, " + (id ? esc(nom) : "tus gastos") + " te " + (id ? "cuesta" : "cuestan") + " unos <b>" + money(redondeoMil(v)) + " al mes</b> y <b>" + money(redondeoMil(v * 12)) + " al año</b>.</p>"
      + "<p>Tomé lo planeado o lo gastado este mes, lo que sea más.</p>", chips: id ? ["¿Cómo bajo " + nom + "?", "¿En qué gasto más?"] : ["¿En qué gasto más?"] };
  }
  function puAlDia(id) {
    var dias = puDiasMes(), b = id ? puCatMes(id) : null, v = id ? b.real : totalsOf(cur()).gasReal, nom = id ? prCatNombre(id) : "";
    var h = "<p>En lo que va del mes (" + plural(dias, "día") + ") llevas unos <b>" + puCien(v / dias) + " al día</b>" + (id ? " en " + esc(nom) : "") + ".</p>";
    if (id && b.plan && state.mes === nowKey()) {
      var fin = dim(d0().getFullYear(), d0().getMonth() + 1), quedan = fin - dias + 1, resto = b.plan - b.real;
      h += "<p>" + (resto > 0 ? "Para no pasarte, lo que queda del mes ve con unos " + puCien(resto / quedan) + " al día." : "Ya usaste lo planeado: Lo que gastes de aquí a fin de mes va por encima del plan.") + "</p>";
    }
    return { html: h, chips: id ? ["¿Eso es mucho?", "¿Cómo bajo " + nom + "?"] : ["¿Cuánto puedo gastar hoy?"] };
  }
  function puMenos() {
    var t = totalsOf(cur()), ids = Object.keys(t.byCat).filter(function (id) { return id !== "ahorro" && t.byCat[id].real > 0; }).sort(function (a, b) { return t.byCat[a].real - t.byCat[b].real; }).slice(0, 3);
    if (!ids.length) return null;
    return { html: "<p>Donde menos has gastado este mes:</p><ul class=\"pr-lista\">" + ids.map(function (id) { return "<li>" + esc(cap(prCatNombre(id))) + ": " + money(t.byCat[id].real) + (t.byCat[id].plan ? " de " + money(t.byCat[id].plan) : "") + "</li>"; }).join("") + "</ul>",
      chips: ["¿En qué gasto más?", "¿Cómo cierro el mes?"] };
  }
  function puTopResto() {
    var t = totalsOf(cur()), ids = Object.keys(t.byCat).filter(function (id) { return id !== "ahorro" && t.byCat[id].real > 0; }).sort(function (a, b) { return t.byCat[b].real - t.byCat[a].real; }).slice(3, 8);
    if (!ids.length) return { html: "<p>Esas eran todas: No hay más categorías con gastos este mes.</p>", chips: ["¿En qué gasté menos?"] };
    return { html: "<p>Después de esas siguen:</p><ul class=\"pr-lista\">" + ids.map(function (id) { return "<li>" + esc(cap(prCatNombre(id))) + ": " + money(t.byCat[id].real) + " (" + prPct(t.byCat[id].real / Math.max(1, t.gasReal)) + ")</li>"; }).join("") + "</ul>",
      chips: ["¿En qué gasté menos?", "¿Qué categoría puedo recortar?"] };
  }
  function puPorcentaje(id) {
    var b = puCatMes(id), t = totalsOf(cur()), ing = puIng(), nom = prCatNombre(id);
    var h = "<p>" + cap(esc(nom)) + " se lleva el <b>" + prPct(b.real / Math.max(1, ing)) + " de lo que te entra</b> (" + money(b.real) + " de " + money(ing) + ") y el " + prPct(b.real / Math.max(1, t.gasReal)) + " de lo que gastas.</p>";
    if (id === "vivienda") h += puArriendoNota(b.real, ing);
    return { html: h, chips: ["¿En qué gasto más?", "¿Cumplo la regla 50 30 20?"] };
  }
  function puArriendoNota(v, ing) {
    var pc = v / Math.max(1, ing), tope = redondeoMil(ing * 0.3);
    return "<p>" + (pc <= 0.3 ? "Está bien: Lo recomendado es que la vivienda no pase del 30 % de lo que entra (con tus ingresos, unos " + money(tope) + ")." : "Es alto: Lo recomendado es que no pase del 30 % de lo que entra (unos " + money(tope) + "). Si se puede, compártelo, negocia en la renovación o busca algo un poco más barato.") + "</p>";
  }
  function puArriendo(s) {
    var b = puCatMes("vivienda"), ing = puIng();
    if (/cuanto (deberia|debo|puedo|me alcanza para) pagar|cuanto me alcanza para (el |un )?arriendo|de cuanto (deberia|puede) ser/.test(s.t))
      return { html: "<p>Lo recomendado es que la vivienda no pase del <b>30 % de lo que te entra</b>: Con tus ingresos de " + money(ing) + ", hasta unos <b>" + money(redondeoMil(ing * 0.3)) + " al mes</b>, con administración.</p><p>Hoy pagas " + money(b.real || b.plan) + " (" + prPct((b.real || b.plan) / Math.max(1, ing)) + ").</p>", chips: ["¿En qué gasto más?"] };
    return { html: "<p>Tu vivienda es de " + money(b.real || b.plan) + " al mes: El <b>" + prPct((b.real || b.plan) / Math.max(1, ing)) + "</b> de lo que te entra.</p>" + puArriendoNota(b.real || b.plan, ing), chips: ["¿Cuánto debería pagar de arriendo?", "¿En qué gasto más?"] };
  }

  // ---------- Fechas, la tarjeta, enero y lo de cada año ----------
  function puGastoDia(dia, mes) {
    var y = d0().getFullYear(); if (mes > d0().getMonth() + 1) y--;
    var f = y + "-" + ("0" + mes).slice(-2) + "-" + ("0" + dia).slice(-2), l = (state.movs || []).filter(function (x) { return x.t === "g" && x.f === f; });
    if (!l.length) return { html: "<p>No tengo gastos anotados el " + dia + " de " + MESES[mes - 1] + ".</p>" + (!(state.movs || []).length ? "<p>Los veo a medida que los registras o conectas tu banco.</p>" : ""), chips: ["¿Cuánto gasté esta semana?", "¿En qué gasto más?"] };
    if (l.length === 1) return { html: "<p>El " + dia + " de " + MESES[mes - 1] + " gastaste <b>" + money(l[0].m) + "</b> en " + esc(l[0].c || prCatNombre(l[0].cat)) + ".</p>", chips: ["¿Cuánto gasté esta semana?", "¿En qué gasto más?"] };
    return { html: "<p>El " + dia + " de " + MESES[mes - 1] + " gastaste <b>" + money(prSuma(l)) + "</b>" + (l.length > 1 ? " en " + plural(l.length, "movimiento") : "") + ":</p><ul class=\"pr-lista\">" + l.map(function (x) { return "<li>" + money(x.m) + " en " + esc(x.c || prCatNombre(x.cat)) + "</li>"; }).join("") + "</ul>",
      chips: ["¿Cuánto gasté esta semana?", "¿En qué gasto más?"] };
  }
  function puTarjetas() { return (state.cuentas || []).filter(function (c) { return c.tipo === "tarjeta"; }); }
  function puCorte() {
    var l = puTarjetas();
    if (!l.length) return { html: "<p>No tengo una tarjeta de crédito en tus cuentas. Agrégala en Cuentas con su día de corte y de pago, y te digo hasta cuándo pagas lo que compres.</p>", chips: [] };
    var con = l.filter(function (c) { return c.corte > 0; });
    if (!con.length) return { html: "<p>Todavía no tengo el día de corte de <b>" + esc(l[0].nombre || "tu tarjeta") + "</b>. Está en tu extracto: Ponlo en Cuentas, en tu tarjeta, junto con el día de pago.</p><p>Con eso te digo a qué corte entra cada compra, hasta cuándo la pagas y cuál es el mejor día para comprar.</p>", chips: ["¿Cuánto debo en la tarjeta?"] };
    return { html: con.map(function (c) { return "<p><b>" + esc(c.nombre || "Tu tarjeta") + "</b>: Corte el " + c.corte + " de cada mes" + (c.pagoDia ? " y pago el " + c.pagoDia : "") + ".</p>" + tjTextoCiclo(c); }).join(""), chips: ["¿Cuánto debo en la tarjeta?"] };
  }
  function puDeboTarjeta() {
    var l = puTarjetas(), d = (state.deudas || []).filter(function (x) { return x.saldo > 0 && /tarjeta/i.test(x.nombre || ""); }), h = "";
    if (d.length) h += d.map(function (x) { return "<p>En tu plan de deudas, <b>" + esc(x.nombre) + "</b> va en <b>" + money(x.saldo) + "</b>" + (x.tasa ? ", al " + prLTasaTxt(x.tasa) + " % E. A." : "") + (x.cuota ? ", con cuotas de " + money(x.cuota) : "") + (x.tasa ? ". Este mes te cobra unos " + prMil(x.saldo * prLTasaMes(x.tasa)) + " de intereses" : "") + ".</p>"; }).join("");
    if (l.length) h += l.map(function (c) { return "<p>En Cuentas, " + esc(c.nombre || "tu tarjeta") + " tiene " + money(Math.max(0, c.saldo)) + " usados" + (c.cupo ? " de " + money(c.cupo) + " de cupo" : "") + ".</p>"; }).join("");
    if (d.length && l.length && Math.abs(d[0].saldo - l[0].saldo) > 1000) h += "<p>Las dos cifras no coinciden: Revisa tu extracto y actualiza la que esté atrasada.</p>";
    if (!h) h = "<p>No tengo una tarjeta de crédito anotada. Agrégala en Cuentas o en el plan de deudas de Metas.</p>";
    return { html: h, chips: ["¿Cómo salgo más rápido de las deudas?", "¿Cuándo es el corte de mi tarjeta?"] };
  }
  function puAnuales() { try { return caPlan().items; } catch (e) { return []; } }
  function puEnero() {
    var hoy = d0(), y = hoy.getMonth() === 11 ? hoy.getFullYear() + 1 : hoy.getFullYear(), lis = [], total = 0;
    state.porPagar.forEach(function (b) {
      if (!(b.monto > 0)) return;
      if (b.f === "mensual" && b.dia) { lis.push([b.dia, esc(b.nombre) + ": " + money(b.monto) + " (el " + b.dia + ")"]); total += b.monto; }
    });
    puAnuales().forEach(function (x) { if (x.due.getFullYear() === y && x.due.getMonth() === 0) { lis.push([x.due.getDate(), esc(x.b.nombre) + ": " + money(x.b.monto) + " (el " + x.due.getDate() + ", de cada año)"]); total += x.b.monto; } });
    lis.sort(function (a, b) { return a[0] - b[0]; });
    var h = "<p>Enero pesa porque llegan juntos lo de siempre y lo de una vez al año. Así se ve el tuyo:</p>";
    if (lis.length) h += "<ul class=\"pr-lista\">" + lis.map(function (x) { return "<li>" + x[1] + "</li>"; }).join("") + "</ul><p>Son unos <b>" + money(total) + "</b> en pagos que ya conozco.</p>";
    h += "<ul class=\"pr-lista\"><li><b>Lo de una vez al año</b>: Matrículas, útiles, SOAT, predial o el seguro. Anótalos en Cuentas por pagar como \"Cada año\" y te digo cuánto apartar cada mes.</li>"
      + "<li><b>Aparta desde diciembre</b>: Antes de los regalos, separa lo de enero. Si recibiste prima, una parte va aquí.</li>"
      + "<li><b>Lo que llega</b>: Los intereses de tus cesantías te los pagan antes del 31 de enero.</li></ul>";
    return { html: h, chips: ["¿Cuánto me dan de prima?", "¿Qué tengo que pagar?"] };
  }
  function puAnual(k) {
    var nom = { soat: "SOAT", predial: "predial", impuesto: "impuesto del carro", tecnomecanica: "revisión técnico-mecánica", matricula: "matrícula" }[k] || k;
    var x = puAnuales().filter(function (i) { return nrm(i.b.nombre || "").indexOf(k === "impuesto" ? "impuesto" : k.slice(0, 5)) > -1; })[0];
    if (x) return { html: "<p><b>" + esc(x.b.nombre) + "</b>: " + money(x.b.monto) + ", vence el " + fechaLarga(x.due) + ".</p>"
      + (x.meses > 0 ? "<p>Llevas " + money(x.a) + " apartados. Para tenerlo a tiempo, aparta <b>" + money(x.cuota) + " este mes</b>.</p>" : "<p>Ya es este mes: Te faltan " + money(x.falta) + ".</p>"), chips: ["¿Qué tengo que pagar?", "¿Cómo me preparo para enero?"] };
    return { html: "<p>Todavía no tengo tu " + esc(nom) + " anotado. Agrégalo en Cuentas por pagar como \"Cada año\", con su valor y fecha, y te digo cuánto apartar cada mes para que no te llegue de golpe.</p>"
      + (k === "soat" ? "<p>El SOAT se renueva cada año y su valor depende del tipo de vehículo y del cilindraje.</p>" : ""), chips: ["¿Cómo me preparo para enero?"] };
  }

  // ---------- Ahorro, metas y plata que viene ----------
  function puAhorroAno() {
    var y = String(d0().getFullYear()), ks = monthKeys().filter(function (k) { return k.slice(0, 4) === y; }), tot = 0, ing = 0;
    ks.forEach(function (k) { var t = totalsOf(state.meses[k]); tot += t.ahorro; ing += t.ingReal; });
    return { html: "<p>En " + y + " llevas <b>" + money(tot) + "</b> ahorrados en " + (ks.length === 1 ? "1 mes anotado" : ks.length + " meses anotados") + (ing ? ": El " + prPct(tot / ing) + " de lo que te entró" : "") + ".</p>"
      + (ing && tot / ing >= 0.1 ? "<p>¡Muy bien! Vas por encima del 10 %.</p>" : "<p>Apartarlo apenas te pagan es lo que más ayuda a que crezca.</p>"), chips: ["¿Cuánto debería ahorrar al mes?", "¿Cómo voy con mis metas?"] };
  }
  function puMetaTxt(g) {
    var falta = Math.max(0, g.objetivo - g.ahorrado), h = "<p><b>" + esc(g.nombre) + "</b>: Llevas " + money(g.ahorrado) + " de " + money(g.objetivo) + " (" + prPct(g.ahorrado / Math.max(1, g.objetivo)) + ").";
    if (!falta) return h + " ¡Ya la lograste!</p>";
    if (g.fecha) { var p = g.fecha.split("-"), n = (+p[0] - d0().getFullYear()) * 12 + (+p[1] - 1 - d0().getMonth()); if (n > 0) { var al = Math.ceil(falta / n / 1000) * 1000, ing = puIng(); h += " Para tenerla en " + MESES[+p[1] - 1] + " de " + p[0] + " aparta <b>" + money(al) + " al mes</b>."; if (ing && al > ing * 0.3) h += "</p><p>Es mucho para tan poco tiempo: Si le das unos meses más (en Metas puedes moverle la fecha), te pide bastante menos cada mes."; } }
    return h + "</p>";
  }
  function puMetaNombrada(w) { return (state.metas || []).filter(function (g) { return nrm(g.nombre || "").indexOf(w) > -1; })[0]; }
  function puMetaAtrasada() {
    var l = (state.metas || []).filter(function (g) { return g.objetivo > g.ahorrado && g.fecha; }).map(function (g) {
      var p = g.fecha.split("-"), n = Math.max(1, (+p[0] - d0().getFullYear()) * 12 + (+p[1] - 1 - d0().getMonth())); return { g: g, n: n, al: (g.objetivo - g.ahorrado) / n };
    }).sort(function (a, b) { return b.al - a.al; });
    if (!l.length) return null;
    var x = l[0], ing = puIng();
    return { html: "<p>La que más te pide es <b>" + esc(x.g.nombre) + "</b>: Para llegar a tiempo necesitas " + money(Math.ceil(x.al / 1000) * 1000) + " al mes durante " + prMeses(x.n) + (ing ? ", el " + prPct(x.al / ing) + " de lo que te entra" : "") + ".</p>"
      + (ing && x.al / ing > 0.2 ? "<p>Es bastante: Puedes darle más tiempo y moverle la fecha en Metas, o juntar un poco de la prima.</p>" : "<p>Se puede: Apártalo apenas te paguen.</p>"), chips: ["¿Cómo voy con mis metas?", "¿Cuánto debería ahorrar al mes?"] };
  }
  function puVacaciones() {
    var g = puMetaNombrada("viaje") || puMetaNombrada("vacacion") || puMetaNombrada("paseo");
    if (g) return { html: "<p>Tu meta te dice cuándo:</p>" + puMetaTxt(g) + "<p>Si te vas antes, lo que falte saldría de tu mes. Mejor esperar a completarla o hacer un plan más corto que quepa en lo que llevas.</p>", chips: ["¿Cuánto puedo gastar hoy?", "¿Cómo voy con mis metas?"] };
    PR.pulido = { tipo: "plan" };
    return { html: "<p>¡Te lo calculo! ¿Cuánto costaría el viaje, más o menos?</p>", chips: prLMontosChips([500000, 1000000, 2000000]) };
  }
  function puIntereses() {
    var d = (state.deudas || []).filter(function (x) { return x.saldo > 0 && x.tasa; });
    if (!d.length) return { html: "<p>No tengo deudas con tasa anotadas. Agrégalas en Metas, en \"Plan para salir de deudas\", y te digo cuánto te cobran de intereses.</p>", chips: [] };
    var tot = 0, lis = d.map(function (x) { var i = x.saldo * prLTasaMes(x.tasa); tot += i; return "<li>" + esc(x.nombre) + ": Unos " + prMil(i) + " (" + prLTasaTxt(x.tasa) + " % E. A.)</li>"; });
    return { html: "<p>Este mes tus deudas te cobran unos <b>" + prMil(tot) + "</b> de intereses:</p><ul class=\"pr-lista\">" + lis.join("") + "</ul><p>Cada abono extra a la de mayor tasa baja esa cifra desde el mes siguiente.</p>", chips: ["¿Cómo salgo más rápido de las deudas?"] };
  }
  function puCobraBanco() {
    var t = totalsOf(cur()), g = calcGmf(t.gasReal, false, d0().getFullYear()), d = (state.deudas || []).filter(function (x) { return x.saldo > 0 && x.tasa; }), i = 0;
    d.forEach(function (x) { i += x.saldo * prLTasaMes(x.tasa); });
    var lis = ["<li><b>4x1000</b>: Unos " + money(g.sinExencion) + " al mes por lo que sale de tus cuentas." + (g.ahorroAno > 0 ? " Con una cuenta exenta te ahorras " + money(g.ahorroAno) + " al año." : "") + "</li>"];
    if (i) lis.push("<li><b>Intereses de tus deudas</b>: Unos " + prMil(i) + " al mes.</li>");
    lis.push("<li><b>Cuotas de manejo</b>: Están en tu extracto. Hay cuentas y tarjetas sin cuota de manejo: Vale la pena preguntar.</li>");
    return { html: "<p>Lo que te cuesta el banco, con tus números:</p><ul class=\"pr-lista\">" + lis.join("") + "</ul>", chips: ["¿Qué es el 4x1000?", "¿Cómo salgo más rápido de las deudas?"] };
  }
  function puAhorraPorMi() {
    var ing = puIng();
    return { html: "<p>No puedo mover tu plata: Todo se queda en tu teléfono. Pero sí te ayudo a que el ahorro salga solo:</p><ol class=\"pr-lista\">"
      + "<li><b>Una transferencia automática</b> desde tu banco el día que te pagan, a una cuenta aparte" + (ing ? ": Con el 10 % serían " + money(redondeoMil(ing * 0.1)) + " al mes" : "") + ".</li>"
      + "<li><b>Una meta en Metas</b>, para ver cómo crece y cuándo llegas.</li>"
      + "<li><b>Lo que sobre del mes</b>, pásalo a esa cuenta el último día.</li></ol>", chips: ["¿Cuánto debería ahorrar al mes?", "¿Cómo creo una meta?"] };
  }
  function puDisfrutar(s) {
    var gus = puGustosMes(), ocio = puCatMes("ocio"), ing = puIng(), salir = /salir|salidas|rumba|paseo/.test(s.t);
    var h = salir ? "<p>No es malo: Salir es parte de vivir bien. Lo que importa es que quepa en tu plan" + (ocio.plan ? ": Este mes llevas " + money(ocio.real) + " de " + money(ocio.plan) + " en salidas" + (ocio.real > ocio.plan ? " (te pasaste " + money(ocio.real - ocio.plan) + ")" : "") + "." : ".") + "</p>"
      : "<p>¡Disfrutar también es parte del plan! Este mes tienes " + money(gus) + " para gustos" + (ing ? ", el " + prPct(gus / ing) + " de lo que te entra" : "") + ".</p>";
    h += "<p>El truco es que el gusto sea elegido y no por costumbre. Y si apartas aunque sea un poco apenas te pagan, lo demás lo disfrutas sin culpa.</p>";
    return { html: h, chips: ["¿Cuánto puedo gastar hoy?", "¿Cuánto debería ahorrar al mes?"] };
  }
  function puVieneplata(s) {
    var m = s.montos[0], dia = /\bel (\d{1,2})\b/.exec(s.t), r = puSeguir("¿Qué hago con " + m + " extra?");
    return { html: prLEntendi("Te van a llegar " + money(m) + (dia ? " el " + dia[1] : "") + " y quieres saber qué hacer con esa plata.") + r.html, chips: r.chips };
  }
  function puGaneVs() {
    var tk = state.mes, kp = addMonths(tk, -1), a = puMesK(tk), b = puMesK(kp);
    if (!a || !b) return null;
    var dif = a.ingReal - b.ingReal, h = "<p>Este mes te han entrado <b>" + money(a.ingReal) + "</b> y el mes pasado te entraron <b>" + money(b.ingReal) + "</b>.</p>";
    h += "<p>" + (Math.abs(dif) < 1000 ? "Vas igual." : dif < 0 ? "Llevas " + money(-dif) + " menos" + (a.ingPlan > a.ingReal ? ", pero todavía esperas " + money(a.ingPlan - a.ingReal) + " este mes" : "") + "." : "Llevas " + money(dif) + " más. ¡Bien!") + "</p>";
    return { html: h, chips: ["¿Cuánto gasté este mes?", "¿Cuánto estoy ahorrando?"] };
  }
  function puComoPresupuesto() {
    return { html: "<p>Un presupuesto es darle un destino a cada peso antes de gastarlo. En cuatro pasos:</p><ol class=\"pr-lista\">"
      + "<li><b>Lo que te entra</b> al mes, lo seguro.</li><li><b>Lo fijo</b>: Arriendo, servicios, cuotas y lo que pagas cada mes.</li>"
      + "<li><b>Tu ahorro</b>, antes que los gustos: Aunque sea el 10 %.</li><li><b>Lo que queda</b>, para el día a día y los gustos, con un tope por categoría.</li></ol>"
      + "<p>En Tu presupuesto lo tienes armado así: Ajusta las cifras y te aviso si te pasas.</p>", chips: ["¿Qué es la regla 50 30 20?", "¿Cuánto debería ahorrar al mes?"] };
  }

  // ---------- Cómo se elige: Van antes que los casos de 81 ----------
  var PU_CASOS2 = [
    ["gastoDia", function (s) { return /\b(gaste|compre|pague|me gaste|gasto)\b/.test(s.r) && /\b(cuanto|que|en que|cuales)\b/.test(s.r) && /\bel (\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/.test(s.r); }, function (s) {
      var m = /\bel (\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/.exec(s.r); return puGastoDia(+m[1], MESES.indexOf(m[2]) + 1);
    }],
    ["corte", function (s) { return /\bcorte\b/.test(s.r) && /\b(tarjeta|cuando|cual|que dia|fecha)\b/.test(s.r) || /\bcuando (cierra|hace el corte) (la|mi) tarjeta\b/.test(s.r); }, puCorte],
    ["deboTarjeta", function (s) { return /\bcuanto (debo|le debo|tengo|llevo|tengo gastado|he usado) (en|a|de) (la|mi) tarjeta\b|\b(cuanto|cual) es (la|el) (deuda|saldo) de (la|mi) tarjeta\b|\bcuanto debo de tarjeta\b/.test(s.r); }, puDeboTarjeta],
    ["enero", function (s) { return /\b(enero|cuesta de enero|principio de ano|inicio de ano)\b/.test(s.r) && /\b(prepar\w*|vienen?|gastos?|pagos?|que (pago|tengo)|organiz\w*|como (hago|llego|me va)|plan|aguanto)\b/.test(s.r) && !/\b(cuanto gaste|gaste en|me fue)\b/.test(s.r); }, puEnero],
    ["anual", function (s) { return !s.montos.length && /\b(soat|predial|impuesto del carro|impuesto vehicular|tecnomecanica|matricula)\b/.test(s.r) && /\b(cuanto|cuando|necesito|apartar|aparto|pagar|pago|vence|preparo)\b/.test(s.r); }, function (s) {
      var k = (/\b(soat|predial|impuesto|tecnomecanica|matricula)\b/.exec(s.r) || [])[1]; return puAnual(k);
    }],
    ["disfrutar", function (s) { return /\bno quiero ahorrar\b|\bquiero disfrutar\b|\b(es|esta) (malo|mal) (gastar|salir|darme gustos|darse gustos|disfrutar)\b|\bme da culpa (gastar|salir)\b/.test(s.r); }, puDisfrutar],
    ["ahorroAno", function (s) { return /\b(cuanto|que tanto) (he ahorrado|llevo ahorrado|ahorre|ahorro|hemos ahorrado)\b.*\b(este ano|en el ano|en lo que va del ano|en 20\d\d|del ano)\b/.test(s.r); }, puAhorroAno],
    ["fijoMayor", function (s) { return /\b(gasto|gastos|pago|pagos) fijos?\b.*\b(mas grande|mayor|mas alto|mas caro)\b|\b(mas grande|mayor) (gasto|pago) fijo\b|\bcuales son mis (gastos|pagos) fijos\b/.test(s.r); }, function () {
      var l = cur().gastos.filter(function (r) { return r.dia > 0 && (r.plan || r.real); }).sort(function (a, b) { return Math.max(b.plan, b.real) - Math.max(a.plan, a.real); });
      if (!l.length) return null;
      return { html: "<p>Tu gasto fijo más grande es <b>" + esc(l[0].concepto || prCatNombre(l[0].cat)) + "</b>, con " + money(Math.max(l[0].plan, l[0].real)) + " al mes.</p><p>Tus fijos, de mayor a menor:</p><ul class=\"pr-lista\">"
        + l.slice(0, 6).map(function (r) { return "<li>" + esc(r.concepto || prCatNombre(r.cat)) + ": " + money(Math.max(r.plan, r.real)) + " (el " + r.dia + ")</li>"; }).join("") + "</ul><p>Suman " + money(l.reduce(function (a, r) { return a + Math.max(r.plan, r.real); }, 0)) + " al mes.</p>",
        chips: ["¿Qué tengo que pagar?", "¿El arriendo es mucho para lo que gano?"] };
    }],
    ["arriendo", function (s) { return /\b(arriendo|vivienda|renta del apartamento)\b/.test(s.r) && /\b(es mucho|es demasiado|es caro|muy caro|para lo que gano|para mis ingresos|cuanto (deberia|debo|puedo) pagar|cuanto me alcanza para|de cuanto (deberia|puede) ser|esta bien|es normal)\b/.test(s.r); }, puArriendo],
    ["porcentaje", function (s) { return !!puCatDe(s) && /\b(porcentaje|cuanto por ciento|que parte|que tanto por ciento|que %)\b/.test(s.r); }, function (s) { return puPorcentaje(puCatDe(s)); }],
    ["despuesDe", function (s) { return /\bcuanto (me )?(queda|quedaria|sobra|sobraria)\b.*\b(despues|luego) (del|de la|de los|de las) (?!pagar)\w+/.test(s.r); }, function (s) {
      var m = /\b(?:despues|luego) (del|de la|de los|de las) (.+)$/.exec(s.r); return { reescribir: "cuanto me queda despues de pagar " + ({ del: "el", "de la": "la", "de los": "los", "de las": "las" }[m[1]]) + " " + m[2] };
    }],
    ["meFueBien", function (s) { return /^(y )?(como )?me fue (bien|mal) (en|el mes de) (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b|^(y )?me fue bien el mes pasado\b/.test(s.r); }, function (s) {
      var m = /(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|mes pasado)/.exec(s.r); return { reescribir: "como me fue " + (m[1] === "mes pasado" ? "el mes pasado" : "en " + m[1]) };
    }],
    ["menos", function (s) { return /\b(en que|donde|en cual categoria) (gaste|gasto|he gastado|me gaste) menos\b/.test(s.r); }, puMenos],
    ["detalleCat", function (s) { return !!puCatDe(s) && /\b(en que (gaste|he gastado|se fue|se me fue)|que (gaste|compre) en|detalle de|desglose de|muestrame (el detalle|los gastos|mis gastos) de)\b/.test(s.r); }, function (s) { return puDetalleCat(puCatDe(s)); }],
    ["masDetalle", function (s) { return !!s.cat && s.cat !== "ahorro" && /^(y )?(dame |dime |quiero |muestrame )?(mas )?(detalle|detalles|el detalle|desglose|el desglose|en que exactamente|en que fue|mas info|mas informacion)( de eso)?$/.test(s.r); }, function (s) { return puDetalleCat(s.cat); }],
    ["esMucho", function (s) { return !!s.cat && s.cat !== "ahorro" && /^(y )?(eso |y eso )?(es|sera|esta) (mucho|poco|normal|bien|caro|demasiado|alto)( eso)?$/.test(s.r); }, function (s) { return puEsMucho(s.cat); }],
    ["gastandoMucho", function (s) { return !!puCatDe(s) && /\b(estoy gastando|gaste|he gastado|me gaste|me estoy gastando|gasto) (mucho|demasiado|un monton|harto|full)\b/.test(s.r) && !/\b(bajar|bajarle|reducir|recortar|controlar|frenar|como)\b/.test(s.r); }, function (s) { return puEsMucho(puCatDe(s)); }],
    ["alAno", function (s) { return /^(y )?(cuanto (es|seria|sale|serian) )?(eso )?(al ano|en un ano|en el ano|anual|por ano)$/.test(s.r) && /^(gasto|pulido:(comoBajo|comoLoBajo|detalleCat|masDetalle|esMucho|gastandoMucho|alDia))$/.test(s.antes); }, function (s) { return puAlAno(s.cat); }],
    ["alDia", function (s) { return /^(y )?(cuanto (es|seria) )?(eso )?(al dia|por dia|diario|cada dia)$/.test(s.r) && /^(gasto|pulido:(comoBajo|comoLoBajo|detalleCat|masDetalle|esMucho|gastandoMucho|alAno))$/.test(s.antes); }, function (s) { return puAlDia(s.cat); }],
    ["topResto", function (s) { return s.antes === "top" && /^(y )?(despues|que mas|y que mas|las otras|y las otras|las demas|y las demas|el resto|y el resto|que sigue|y luego)$/.test(s.r); }, puTopResto],
    ["manana", function (s) { return /\bcuanto (puedo|podre|podria|voy a poder) gastar manana\b/.test(s.r); }, function () { puSeguir("¿Cuánto puedo gastar hoy?"); return puSeguir("¿Y mañana?"); }],
    ["planConMes", function (s) { return s.montos.length && /\b(me alcanza|alcanzo|puedo|logro)\b/.test(s.t) && !!prLMes(s.t) && /\b(viaje|viajar|paseo|vacaciones|comprar|compra|regalo|matricula|fiesta|carro|moto|celular|computador)\b/.test(s.t); }, function (s) {
      var mes = prLMes(s.t), que = (/\b(viaje|paseo|vacaciones|matricula|fiesta|carro|moto|celular|computador|regalo)\b/.exec(s.t) || [])[1];
      var queTxt = que ? ({ viaje: "el viaje", paseo: "el paseo", vacaciones: "las vacaciones", matricula: "la matrícula", fiesta: "la fiesta", moto: "la moto" }[que] || "el " + que) : "";
      return { html: prLEntendi("Quieres " + money(s.montos[0]) + (queTxt ? " para " + queTxt : "") + " " + mes.txt + ".") + prLPlan(s.montos[0], mes, false, queTxt), chips: ["¿Cómo creo una meta?", "¿Cuánto debería ahorrar al mes?"] };
    }],
    ["carroCorto", function (s) { return /^(yo )?(quiero|me quiero|pienso|planeo|voy a|quisiera) (comprar|comprarme|sacar|tener) (un |una |mi )?(carro|moto)\b/.test(s.t); }, function (s) {
      var idea = PR_IDEAS.filter(function (x) { return x[0] === "carro"; })[0]; return idea ? idea[2](prLSenales(s.texto)) : null;
    }],
    ["comoPresupuesto", function (s) { return /\bcomo (hago|armo|creo|hacer|armar|se hace|se arma) (un |mi |el )?presupuesto\b/.test(s.r); }, puComoPresupuesto],
    ["regla", function (s) { return /\b(cumplo|voy|como voy con|estoy cumpliendo|me sirve)\b.*\b(regla|50 ?30 ?20)\b/.test(s.r); }, function () { return puSeguir("¿Qué es la regla 50 30 20?"); }],
    ["vacaciones", function (s) { return /\b(me puedo ir|puedo irme|podria irme|me alcanza para irme|puedo viajar|me alcanza para viajar|puedo tomar|me puedo tomar) (de |unas )?(vacaciones|viaje|paseo)?\b/.test(s.r) && /\b(vacaciones|viajar|viaje|paseo)\b/.test(s.r) && !s.montos.length; }, puVacaciones],
    ["metaNombrada", function (s) { return /\b(meta|ahorro) (del|de la|de|para el|para la|para) (\w+)/.test(s.r) && /\b(cuando llego|como va|como voy|cuanto me falta|cuanto llevo|cuanto tengo)\b/.test(s.r); }, function (s) {
      var ws = s.r.replace(/^.*\b(?:meta|ahorro) (?:del|de la|de|para el|para la|para) /, "").split(" ").filter(function (w) { return w.length > 3; }), g = null;
      ws.some(function (w) { g = puMetaNombrada(w.slice(0, 6)); return !!g; });
      return g ? { html: puMetaTxt(g), chips: ["¿Cómo voy con mis metas?", "¿Cuánto debería ahorrar al mes?"] } : null;
    }],
    ["metaAtrasada", function (s) { return /\b(cual|que) (meta|de mis metas)\b.*\b(atrasada|mas lejos|mas lejana|peor|mas dificil|va mal|mas atras|mas me cuesta|mas pide)\b/.test(s.r); }, function () { return puMetaAtrasada(); }],
    ["ahorraPorMi", function (s) { return /\b(ahorra|ahorrame|guarda|guardame|aparta|apartame) (por mi|mi plata|la plata|plata)\b|\bahorra tu\b/.test(s.r); }, puAhorraPorMi],
    ["prima", function (s) { return /\b(cuanto|cuando|de cuanto) (me )?(va a llegar|llega|van a dar|van a pagar|toca|corresponde|me sale|sale|seria)\b.*\bprima\b/.test(s.r); }, function () { return puSeguir("¿Cuánto me dan de prima?"); }],
    ["cobraBanco", function (s) { return /\b(cuanto|que) (me )?(cobra|cobran|quita|quitan|descuenta|descuentan) (el banco|los bancos|mi banco|bancolombia|davivienda|nequi)\b/.test(s.r); }, puCobraBanco],
    ["intereses", function (s) { return /\bcuanto (pago|pague|me cobran|estoy pagando|me cuesta|me cuestan|se me va) (de|en) intereses\b|\bcuantos intereses (pago|estoy pagando)\b/.test(s.r); }, puIntereses],
    ["vienePlata", function (s) { return s.montos.length > 0 && /^(y )?(voy a recibir|me van a pagar|me va a llegar|me van a llegar|me van a consignar|me va a entrar|me van a dar)\b/.test(s.r) && !/\b(prima|sueldo|salario|cuanto|cuando)\b/.test(s.r); }, puVieneplata],
    ["ganeVs", function (s) { return /\b(gane|me entro|me entraron|recibi|me pagaron) (menos|mas) (que|de lo que)( gane)? (el mes pasado|el mes anterior)\b/.test(s.r); }, function () { return puGaneVs(); }]
  ];
  // Las frases largas (más de 13 palabras) cuentan una situación: Esas las piensa 78 con sus planes, no estos atajos.
  PU_CASOS2.forEach(function (c) { var f = c[1]; c[1] = function (s) { return s.r.split(" ").length <= 13 && f(s); }; });
  PU_CASOS.unshift.apply(PU_CASOS, PU_CASOS2);
