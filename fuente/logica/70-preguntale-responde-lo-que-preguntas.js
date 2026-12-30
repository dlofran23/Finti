  // ===================== Pregúntale responde lo que preguntas (10 de diciembre de 2026) =====================
  // Antes cada pregunta caía en una ficha fija de su tema: "¿cuánto me ahorro si dejo de pedir domicilios?" respondía
  // cuánto ahorras en general y "¿en cuánto tiempo pago mis deudas?" repetía la lista de deudas. Aquí van primero las
  // formas de pregunta que piden algo concreto: ¿y si…?, comparar dos categorías, plazos de deudas, diferir a cuotas,
  // qué es…, invertir, colchón, resumen, por qué, qué subió, lo que queda después de pagar algo, en qué gasté y
  // promedios por mes. Todo se calcula aquí, sin IA externa ni red, y el cierre del mes sale de un solo cálculo
  // (el mismo de Análisis) para que dos respuestas nunca se contradigan.

  function prMil(v) { return money(redondeoMil(Math.abs(v))); }
  function prHoyK() { var h = new Date(); return h.getFullYear() + "-" + ("0" + (h.getMonth() + 1)).slice(-2); }
  function prMesesCon(cat) {   // meses guardados anteriores al que se ve, con gasto real en la categoría (o en total)
    return monthKeys().filter(function (k) { return k < state.mes; }).slice(-6).filter(function (k) {
      var t = totalsOf(state.meses[k]); return cat ? (t.byCat[cat] || { real: 0 }).real > 0 : t.gasReal > 0;
    });
  }
  // Todas las categorías que nombra la frase, en el orden en que aparecen ("compara comida y transporte")
  function prCats(t) {
    var vistos = {}, out = [];
    var lista = cats().concat(state.categorias.filter(function (c) { return !cats().some(function (x) { return x.id === c.id; }); }));
    lista.forEach(function (c) { var w = nrm(c.name).split(" ")[0], m; if (w.length > 3 && (m = new RegExp("\\b" + w + "\\b").exec(t)) && !vistos[c.id]) { vistos[c.id] = 1; out.push([m.index, c.id]); } });
    Object.keys(PR_SIN).forEach(function (id) { var m = new RegExp("\\b(?:" + PR_SIN[id] + ")\\b").exec(t); if (m && !vistos[id] && catById(id)) { vistos[id] = 1; out.push([m.index, id]); } });
    return out.sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
  }

  // ---------- Un solo cierre del mes ----------
  // El número central es el de Análisis y la gráfica del pronóstico (pronostico); la simulación de cierreMes solo
  // da el rango. Así "¿cómo voy?", "¿cómo cierro el mes?" y "compara" dicen lo mismo.
  function prCierreUno() {
    var t = totalsOf(cur()), ci = prCierre(), P = pronostico(t), uno = { t: t, ci: ci, actual: false, centro: t.saldo };
    if (P && P.d >= 3) { uno.actual = true; uno.centro = P.cierre; uno.bajo = P.cierre + (ci.p10 - ci.p50); uno.alto = P.cierre + (ci.p90 - ci.p50); uno.P = P; uno.rojo = ci.rojo; }
    else if (ci.actual) { uno.actual = true; uno.centro = ci.p50; uno.bajo = ci.p10; uno.alto = ci.p90; uno.rojo = ci.rojo; }
    return uno;
  }
  PR_R.cierre = function () {
    PR.ctx = { intent: "cierre" };
    var u = prCierreUno(), t = u.t, h;
    if (!u.actual) {
      return { html: "<p>" + esc(monthLabel(state.mes)) + (state.mes >= nowKey() ? " va con un saldo de <b>" : " cerró con un saldo de <b>") + money(t.saldo) + "</b>" + (t.ingReal ? " y una tasa de ahorro del " + prPct(t.ahorro / t.ingReal) : "") + ".</p>" + prAviso(), chips: ["¿En qué gasto más?", "Resúmeme el mes"] };
    }
    var d = new Date(), dias = dim(d.getFullYear(), d.getMonth() + 1), quedan = Math.max(1, dias - d.getDate());
    if (u.centro < 0) {
      h = "<p>A este ritmo <b>cerrarías el mes en rojo</b>, con unos " + prMil(u.centro) + " de menos" + (u.bajo != null ? " (entre " + prMil(Math.min(0, u.alto)) + " y " + prMil(u.bajo) + ")" : "") + ".</p>";
      h += "<p>Todavía estás a tiempo: Si bajas tus gastos del día a día unos " + money(Math.ceil(-u.centro / quedan / 1000) * 1000) + " al día, cierras en cero. Empieza por los gustos.</p>";
    } else {
      h = "<p>Si sigues a este ritmo, cierras el mes con unos <b>" + prMil(u.centro) + "</b> a favor" + (u.bajo != null ? " (entre " + prMil(Math.max(0, u.bajo)) + " y " + prMil(Math.max(0, u.alto)) + ")" : "") + ".</p>";
      h += u.rojo >= 0.05 ? "<p>Hay un " + Math.round(u.rojo * 100) + " % de probabilidad de cerrar en rojo. Un ajuste pequeño en gustos lo evita.</p>" : "<p>Todo indica que cierras en orden.</p>";
    }
    var pasos = ["Vas en el día " + d.getDate() + " de " + dias + "."];
    if (u.P) pasos.push("Llevas " + money(u.P.real) + " gastados; tu día a día va a " + money(Math.round(u.P.ritmo / 100) * 100) + " por día. Lo proyecto a los días que faltan, categoría por categoría y sin multiplicar lo que pagaste de una vez (como el mercado del mes), más los pagos fijos y el ahorro que aún no salen: " + money(u.P.proy) + " en el mes.", "Te entran " + money(u.P.ing) + ". Es la misma cifra que ves en Análisis.");
    pasos.push("El rango sale de simular 400 cierres posibles con la variación de tus gastos: Cubre 8 de cada 10.");
    return { html: h + prCalc(pasos) + prAviso(), chips: ["¿Cuánto puedo gastar hoy?", "¿Por qué gasté tanto?", "¿En qué gasto más?"] };
  };

  // ---------- 1. ¿Y si…? ----------
  // "¿Cuánto me ahorro si dejo de pedir domicilios?", "¿qué pasa si recorto el mercado un 10 %?",
  // "si gasto 100 mil menos en salidas", "si ahorro 200 mil al mes"
  var PR_PALABRAS_DE = {   // lo que se busca en los movimientos para algo que no es una categoría entera
    domicilio: "domicilio|rappi|ifood|didi food|merqueo|picap|domicilios", tinto: "tinto|cafe|juan valdez|tostao|oma",
    uber: "uber|didi|indriver|cabify|taxi|picap", cerveza: "cerveza|pola|trago|licor|bar", cigarrillo: "cigarrillo|cigarro|vape",
    netflix: "netflix", spotify: "spotify", gimnasio: "gimnasio|gym|smart fit|bodytech", apuesta: "apuesta|betplay|wplay|rushbet|loteria|chance"
  };
  function prQueDeja(t) {   // la cosa de la que se habla: "dejo de pedir domicilios" → "domicilios"
    var m = /(?:dejo de|dejara de|deje de|dejar de|quito|quitara|quitar|no (?:pido|compro|gasto en|tomo|pago)|cancelo|cancelar|recorto|recortara|recortar|bajo|bajara|bajarle a|bajar|reduzco|reducir|redujera|gasto menos en|gastara menos en|corto|cortar)\s+(?:(?:el|la|los|las|lo|mis|mi|un|una|de|en|a|pedir|comprar|tomar|pagar|gastar en|usar)\s+)*([a-zñ ]{3,40}?)(?:\s+(?:un|el|al|en|a|de|por|cada|unos?|\d).*)?$/.exec(t);
    return m ? m[1].trim() : "";
  }
  function prGastoDe(que, cat) {
    // 1) Palabras de movimientos (últimos 90 días, llevado a un mes)
    var clave = Object.keys(PR_PALABRAS_DE).filter(function (k) { return new RegExp("\\b" + k).test(que); })[0];
    var patron = clave ? PR_PALABRAS_DE[clave] : que.length >= 4 && !cat ? que.split(" ")[0] : "";
    if (patron) {
      var desde = new Date(d0()); desde.setDate(desde.getDate() - 89); var dStr = hoyStr(desde), re = new RegExp("\\b(?:" + patron + ")");
      var l = state.movs.filter(function (x) { return x.t === "g" && x.f >= dStr && re.test(nrm((x.c || "") + " " + (x.com || ""))); });
      if (l.length >= 2) { var dias = Math.max(30, diasEntre(parseD(l.map(function (x) { return x.f; }).sort()[0]), d0()) + 1); return { v: prSuma(l) / dias * 30, como: "Sumé " + plural(l.length, "movimiento") + " de " + esc(que) + " de los últimos " + Math.min(90, dias) + " días y lo llevé a un mes.", n: l.length }; }
      if (clave || !cat) return null;
    }
    // 2) Una categoría entera: promedio de los meses guardados o el plan de este mes
    if (!cat) return null;
    var ks = prMesesCon(cat).slice(-3), t = totalsOf(cur()), c = t.byCat[cat] || { plan: 0, real: 0 };
    if (ks.length) { var s = ks.reduce(function (a, k) { return a + (totalsOf(state.meses[k]).byCat[cat] || { real: 0 }).real; }, 0); return { v: s / ks.length, como: "Promedio de " + esc(prCatNombre(cat)) + " en " + plural(ks.length, "mes").replace("mess", "meses") + " guardados." }; }
    var v = Math.max(c.plan, c.real); if (!(v > 0)) return null;
    return { v: v, como: "Lo de " + esc(prCatNombre(cat)) + " este mes (" + (c.plan >= c.real ? "lo planeado" : "lo que llevas") + ")." };
  }
  function prEfectoAhorro(A) {   // qué logras con A pesos al mes: deudas, metas o simplemente ahorrar
    var h = "", d = state.deudas.filter(function (x) { return x.saldo > 0 && x.cuota > 0; });
    if (d.length) {
      var met = state.deudaMetodo === "bola" ? "bola" : "avalancha", base = simulate(state.deudas, 0, met, true), mas = simulate(state.deudas, A, met, true);
      if (base.ok && mas.ok && base.months > mas.months) return "<p>Si lo abonas a tus deudas, sales de ellas <b>" + prMeses(base.months - mas.months) + " antes</b>, " + prCuando(mas.months) + ", y te ahorras unos " + prMil(base.interest - mas.interest) + " en intereses.</p>";
    }
    var g = state.metas.filter(function (x) { return x.objetivo > x.ahorrado; })[0];
    if (g) { var falta = g.objetivo - g.ahorrado; h = "<p>Si lo apartas para <b>" + esc(g.nombre || "tu meta") + "</b> (te faltan " + money(falta) + "), la completas " + prCuando(falta / A) + ".</p>"; }
    return h;
  }
  PR_R.simular = function (q) {
    var t = q.texto, sim = PR.sim || {}, que = sim.que || prQueDeja(t), pct = 0, m;
    // La categoría sale de la cosa que se recorta, no de toda la frase ("¿cuánto me ahorro si…?" no es la categoría Ahorro)
    var cat = sim.cat || (que ? prCat(que) : /\b(ahorr|apart|guard)/.test(t) ? "" : q.cat) || "";
    if ((m = /(\d{1,3}(?:[.,]\d)?)\s?(?:%|por ?ciento)/.exec(t))) pct = parseFloat(m[1].replace(",", ".")) / 100;
    else if (/la mitad|a la mitad/.test(t)) pct = 0.5;
    else if (/dejo de|dejara de|deje de|dejar de|quito|quitara|quitar|cancelo|cancelar|no (pido|compro|gasto|tomo|pago)/.test(t)) pct = 1;
    var monto = /\d/.test(t.replace(/\d{1,3}(?:[.,]\d)?\s?(?:%|por ?ciento)/, "")) ? q.monto : 0, A = 0, base = null, h, calc = [];
    // "si ahorro 200 mil al mes", "si guardo 100 mil": el monto es lo que se aparta
    if (sim.monto) A = 1;   // ya nos dijo cuánto gasta en eso: se calcula abajo
    else if (monto && /\b(ahorr|apart|guard|abon|meto|gano|entra|suben)/.test(t) && !que) A = monto;
    else if (monto && !pct) { A = monto; base = prGastoDe(que, cat); }
    else {
      base = prGastoDe(que, cat);
      if (!base) {
        PR.sim = { que: que, cat: cat, pct: pct || sim.pct || 0 }; PR.espera = { tipo: "monto", intent: "simular" };
        return { html: "<p>Te ayudo a calcularlo. " + (que ? "No tengo " + esc(que) + " anotados aparte" + (cat ? " (van dentro de " + esc(prCatNombre(cat)) + ")" : "") + ". " : "") + "¿Cuánto gastas en eso al mes, más o menos?</p>", chips: ["$ 50.000", "$ 100.000", "$ 200.000"] };
      }
      A = base.v * (pct || sim.pct || 0.2); calc.push(base.como);
      if (!pct && !sim.pct) calc.push("No me dijiste cuánto recortar: Tomé un 20 %.");
    }
    if (sim.monto) { A = sim.monto * (pct || sim.pct || 1); base = null; monto = 0; calc = ["Me dijiste que gastas unos " + money(sim.monto) + " al mes en eso."]; }
    pct = pct || sim.pct || 0;
    PR.sim = null;
    A = Math.round(A / 1000) * 1000;
    if (!(A > 0)) return { html: "<p>Con esos números el cambio sería muy pequeño para notarlo. Prueba con un recorte más grande o con otra categoría.</p>", chips: ["¿En qué gasto más?"] };
    PR.ctx = { intent: "simular", cat: cat, que: que, pct: pct, gasta: sim.monto || 0 };
    var queTxt = que ? (pct === 1 ? "dejas de gastar en " + esc(que) : "recortas " + esc(que) + (pct && pct < 1 ? " un " + pctf(pct) : "")) : cat ? (pct === 1 ? "dejas de gastar en " + esc(prCatNombre(cat)) : "recortas " + esc(prCatNombre(cat)) + (pct && pct < 1 ? " un " + pctf(pct) : "")) : "apartas eso";
    if (monto && base && !pct) queTxt = "gastas " + money(monto) + " menos en " + esc(que || prCatNombre(cat));
    if (monto && !base && !que) h = "<p>Si apartas <b>" + money(A) + " al mes</b>, juntas " + money(A * 6) + " en seis meses y <b>" + money(A * 12) + " en un año</b>.</p>";
    else h = "<p>Si " + queTxt + ", te quedan <b>" + money(A) + " al mes</b> libres: " + cap(money(A * 6)) + " en seis meses y <b>" + money(A * 12) + " en un año</b>.</p>";
    h += prEfectoAhorro(A);
    var tt = totalsOf(cur()), ing = tt.ingReal || tt.ingPlan; if (ing > 0) calc.push("Es el " + pctf(A / ing) + " de lo que te entra al mes.");
    if (base && base.v) calc.push("Base: Unos " + prMil(base.v) + " al mes.");
    return { html: h + (calc.length ? prCalc(calc) : "") + prAviso(), chips: ["¿Y si fuera la mitad?", "¿En qué gasto más?", "¿Cuánto debería ahorrar al mes?"] };
  };

  // ---------- 2. Comparar dos categorías ----------
  PR_R.compararCats = function (q) {
    var l = q.cats.slice(0, 2), t = totalsOf(cur()), kp = addMonths(state.mes, -1), tp = state.meses[kp] ? totalsOf(state.meses[kp]) : null;
    PR.ctx = { intent: "gasto", per: prPeriodoBase(), cat: l[1], com: null };
    var fila = function (id) { var c = t.byCat[id] || { plan: 0, real: 0 }, p = tp ? (tp.byCat[id] || { real: 0 }).real : null; return { id: id, real: c.real, plan: c.plan, antes: p }; };
    var a = fila(l[0]), b = fila(l[1]), mayor = a.real >= b.real ? a : b, menor = mayor === a ? b : a;
    var h = "<p>Este mes llevas <b>" + money(mayor.real) + "</b> en " + esc(prCatNombre(mayor.id)) + " y " + money(menor.real) + " en " + esc(prCatNombre(menor.id)) + ".</p>";
    if (menor.real > 0 && mayor.real > menor.real) h += "<p>" + cap(esc(prCatNombre(mayor.id))) + " se lleva " + (mayor.real / menor.real >= 1.95 ? String(Math.round(mayor.real / menor.real * 10) / 10).replace(".", ",") + " veces más" : money(mayor.real - menor.real) + " más") + ".</p>";
    h += "<ul class=\"pr-lista\">" + [a, b].map(function (x) {
      return "<li><b>" + esc(cap(prCatNombre(x.id))) + ":</b> " + money(x.real) + (x.plan ? " de " + money(x.plan) + " planeados" + (x.real > x.plan ? " (te pasaste " + money(x.real - x.plan) + ")" : "") : "") + (x.antes != null ? ". El mes pasado, " + money(x.antes) : "") + ".</li>";
    }).join("") + "</ul>";
    return { html: h + prAviso(), chips: ["¿Cuánto gasté en " + prCatNombre(mayor.id) + "?", "¿En qué gasto más?"] };
  };

  // ---------- 3. Deudas: plazo, abonos y diferir a cuotas ----------
  function prDeudaNombrada(t) {
    return state.deudas.filter(function (d) { return d.saldo > 0 && prPalabras(d.nombre || "").some(function (w) { return w.length > 3 && new RegExp("\\b" + w).test(t); }); })[0] || null;
  }
  PR_R.deudasPlazo = function (q) {
    PR.ctx = { intent: "deudas" };
    var t = q.texto, ds = state.deudas.filter(function (d) { return d.saldo > 0; });
    if (!ds.length) return { html: "<p>No tienes deudas registradas. Si tienes alguna, agrégala en Metas, en \"Plan para salir de deudas\", con su saldo, tasa y cuota, y te digo en cuánto tiempo sales.</p>", chips: ["¿Cómo agrego una deuda?"] };
    var met = state.deudaMetodo === "bola" ? "bola" : "avalancha", base = simulate(state.deudas, 0, met, true), una = prDeudaNombrada(t);
    var sinCuota = ds.filter(function (d) { return d.cuota <= d.saldo * (Math.pow(1 + d.tasa / 100, 1 / 12) - 1); });
    if (sinCuota.length) return { html: "<p>Con la cuota que anotaste, <b>" + esc(sinCuota[0].nombre || "una deuda") + "</b> no baja: La cuota apenas cubre los intereses. Revisa la cuota o la tasa en Metas y te calculo el plazo.</p>", chips: ["¿Qué deuda pago primero?"] };
    var mensual = /al mes|cada mes|mensual|mes a mes|todos los meses/.test(t), h = "", calc = [];
    if (q.monto && /abon|pago extra|pagar extra|meto|le pongo|adelant/.test(t)) {
      var otra;
      if (mensual) otra = simulate(state.deudas, q.monto, met, true);
      else {
        var obj = una || ds.slice().sort(met === "bola" ? function (a, b) { return a.saldo - b.saldo; } : function (a, b) { return b.tasa - a.tasa; })[0];
        otra = simulate(state.deudas.map(function (d) { return d === obj ? Object.assign({}, d, { saldo: Math.max(0, d.saldo - q.monto) }) : d; }), 0, met, true);
        h += "<p>Abonando " + money(q.monto) + " una vez a <b>" + esc(obj.nombre || "esa deuda") + "</b>:</p>";
      }
      if (mensual) h += "<p>Abonando " + money(q.monto) + " más cada mes:</p>";
      h += "<ul class=\"pr-lista\"><li>Sales de tus deudas " + prCuando(otra.months) + ", <b>" + prMeses(Math.max(0, base.months - otra.months)) + " antes</b>.</li><li>Te ahorras unos <b>" + prMil(base.interest - otra.interest) + "</b> en intereses.</li></ul>";
      calc.push("Sin abonos pagarías " + prMil(base.interest) + " de intereses en " + prMeses(base.months) + ".");
    } else {
      var objetivo = una ? base.order.filter(function (o) { return o.id === una.id; })[0] : null;
      h = objetivo ? "<p>Con tus cuotas de hoy terminas de pagar <b>" + esc(una.nombre) + "</b> " + prCuando(objetivo.paid) + ".</p>"
        : "<p>Con tus cuotas de hoy sales de todas tus deudas <b>" + prCuando(base.months) + "</b>.</p>";
      if (!objetivo && base.order.length > 1) h += "<ol class=\"pr-lista\">" + base.order.map(function (o) { return "<li>" + esc(o.nombre || "Deuda") + ": " + prCuando(o.paid).replace(/^en /, "") + "</li>"; }).join("") + "</ol>";
      h += "<p>En intereses pagarías unos " + prMil(base.interest) + ".</p>";
      var extra = Math.max(50000, Math.round(ds.reduce(function (a, d) { return a + d.cuota; }, 0) * 0.15 / 50000) * 50000), mas = simulate(state.deudas, extra, met, true);
      if (mas.ok && mas.months < base.months) h += "<p>Si le abonas " + money(extra) + " más al mes, sales " + prMeses(base.months - mas.months) + " antes y te ahorras " + prMil(base.interest - mas.interest) + ".</p>";
    }
    calc.push("Simulé mes a mes con la tasa y la cuota de cada deuda. Cuando una se termina, su cuota pasa a la siguiente (" + (met === "bola" ? "bola de nieve: Primero la de menor saldo" : "avalancha: Primero la de mayor interés") + ").");
    return { html: h + prCalc(calc) + PR_NO_PROF, chips: ["¿Y si abono $ 200.000 al mes?", "¿Qué deuda pago primero?"] };
  };
  PR_R.diferir = function (q) {
    var t = q.texto;
    if (!q.monto) { PR.espera = { tipo: "monto", intent: "diferir" }; PR.difTexto = t; return { html: "<p>Te muestro cuánto pagarías en cada plazo. ¿De cuánto es la compra?</p>", chips: ["$ 300.000", "$ 1.000.000", "$ 3.000.000"] }; }
    if (PR.difTexto) { t = PR.difTexto + " " + t; PR.difTexto = ""; }
    PR.ctx = { intent: "diferir", monto: q.monto };
    var tj = state.deudas.filter(function (d) { return d.saldo > 0 && /tarjeta/i.test(d.nombre || "") && d.tasa > 0; })[0] ||
      state.cuentas.filter(function (c) { return c.tipo === "tarjeta" && c.tasa > 0; })[0];   // la tasa guardada en la tarjeta (Cuentas)
    var ea = tj ? tj.tasa / 100 : SUPUESTOS.usura, r = Math.pow(1 + ea, 1 / 12) - 1, P = q.monto;
    var filas = [1, 3, 6, 12, 24, 36].map(function (n) { var c = n === 1 ? P : P * r / (1 - Math.pow(1 + r, -n)); return { n: n, c: c, i: n === 1 ? 0 : c * n - P }; });
    var h = "<p>A <b>una cuota</b> no pagas intereses en la mayoría de tarjetas: " + cap(money(P)) + " y listo. Desde dos cuotas empiezan a correr.</p><ul class=\"pr-lista\">" +
      filas.slice(1).map(function (f) { return "<li><b>" + f.n + " cuotas:</b> " + money(Math.round(f.c / 100) * 100) + " al mes; pagas " + money(Math.round(f.i / 1000) * 1000) + " de intereses.</li>"; }).join("") + "</ul>";
    var t0 = totalsOf(cur()), libre = prCierreUno();
    h += libre.centro >= P ? "<p>Según tu cierre del mes, puedes pagarla a una cuota sin descuadrarte.</p>"
      : "<p>Si no te alcanza a una cuota, el plazo más corto que puedas pagar es el que menos te cuesta.</p>";
    var calc = ["Tasa: " + String(Math.round(ea * 1000) / 10).replace(".", ",") + " % E. A. " + (tj ? "(la de " + esc(tj.nombre) + (tj.tipo === "tarjeta" ? ")" : " en tus deudas)") : "(supuse la " + esc(SUPUESTOS.usuraFuente) + "; la tuya está en el extracto)") + ", que es " + String(Math.round(r * 10000) / 100).replace(".", ",") + " % al mes.", "Cuota fija sobre el saldo (sistema francés). Algunas tarjetas suman cuota de manejo o seguros."];
    if (t0.ingReal) calc.push("Te entran " + money(t0.ingReal) + " al mes.");
    return { html: h + prCalc(calc) + PR_NO_PROF, chips: ["¿Cuánto debo?", "¿Me alcanza para algo de " + money(P) + "?"] };
  };

  // ---------- 4. ¿Qué es…? Las palabras de la plata en Colombia ----------
  var PR_GLOSARIO = [
    [/\bcdt\b|certificado de deposito/, "CDT", "Un <b>CDT</b> (certificado de depósito a término) es prestarle tu plata al banco por un plazo fijo, por ejemplo 90, 180 o 360 días, a una tasa que se pacta desde el principio. No la puedes sacar antes de que se cumpla el plazo. Está cubierto por el seguro de depósitos de Fogafín, y a sus rendimientos se les hace retención en la fuente.", function () { return "Sirve para plata que no vas a necesitar en ese plazo, como parte de una meta. Tu colchón para imprevistos va mejor en una cuenta de la que puedas sacar rápido."; }, ["¿Debería invertir?", "¿Qué es un fondo de inversión?"]],
    [/4 ?x ?1\.?000|4 ?por ?mil|cuatro por mil|\bgmf\b|gravamen/, "4x1000", "El <b>4x1000</b> (gravamen a los movimientos financieros) es un impuesto: Por cada $ 1.000 que sale de tus cuentas, el banco cobra $ 4 y se lo pasa al Estado. Puedes marcar <b>una</b> cuenta como exenta y sus retiros no pagan hasta 350 UVT al mes.", function () { return "UVT_TXT"; }, ["¿Cuánto pago de 4x1000?"]],
    [/50 ?\/? ?30 ?\/? ?20|cincuenta treinta veinte/, "la regla 50/30/20", "La <b>regla 50/30/20</b> reparte lo que te entra: 50 % para lo necesario (vivienda, comida, transporte, servicios, deudas), 30 % para gustos y 20 % para ahorro.", function () {
      var t = totalsOf(cur()), ing = t.ingReal || t.ingPlan; if (!(ing > 0)) return "";
      return "Este mes vas así: Necesario " + prPct(t.byGroup.nec / ing) + ", gustos " + prPct(t.byGroup.gus / ing) + " y ahorro " + prPct(t.ahorro / ing) + ". " + (t.ahorro / ing >= 0.2 ? "¡Ya cumples la parte del ahorro!" : "Para llegar al 20 % de ahorro te faltan " + prMil(ing * 0.2 - t.ahorro) + ".");
    }, ["¿Cuánto debería ahorrar al mes?", "¿En qué gasto más?"]],
    [/fondo de emergencia|colchon|fondo para imprevistos/, "fondo de emergencia", "", null, []],
    [/(tasa )?efectiva anual|tasa nominal|mes vencido|^que (es|significa) (la )?(e a|ea|m v|mv)$/, "tasa efectiva anual", "La <b>tasa efectiva anual (E. A.)</b> es lo que de verdad cuesta (o rinde) la plata en un año, con los intereses sobre intereses. Para comparar dos créditos o dos ahorros, compara siempre la E. A. Una tasa de 2 % mensual no es 24 % al año: Es un 26,8 % E. A.", function () { var d = state.deudas.filter(function (x) { return x.saldo > 0 && x.tasa > 0; }).sort(function (a, b) { return b.tasa - a.tasa; })[0]; return d ? esc(d.nombre) + " te cobra " + String(d.tasa).replace(".", ",") + " % E. A., que es " + String(Math.round((Math.pow(1 + d.tasa / 100, 1 / 12) - 1) * 10000) / 100).replace(".", ",") + " % al mes." : ""; }, ["¿Qué es la tasa de usura?"]],
    [/usura/, "tasa de usura", "La <b>tasa de usura</b> es el máximo que la ley deja cobrar por un crédito. La certifica la Superintendencia Financiera y cambia con el tiempo. Cobrar por encima de ella es delito.", function () { return "La última que tengo es " + String(Math.round(SUPUESTOS.usura * 1000) / 10).replace(".", ",") + " % E. A. (" + esc(SUPUESTOS.usuraFuente) + ")."; }, ["¿Qué es la tasa efectiva anual?"]],
    [/interes compuesto|intereses sobre intereses/, "interés compuesto", "El <b>interés compuesto</b> es ganar intereses sobre los intereses: Lo que rinde tu plata se suma y el mes siguiente también rinde. Por eso empezar temprano pesa más que ahorrar mucho de golpe. En las deudas funciona al revés: Si no pagas, los intereses también crecen.", function () { var r = Math.pow(1.09, 1 / 12) - 1, v = 0; for (var i = 0; i < 120; i++) v = v * (1 + r) + 100000; return "Un ejemplo: $ 100.000 al mes durante 10 años al 9 % E. A. suman " + money(12000000) + " tuyos y se vuelven unos " + prMil(v) + "."; }, ["¿Debería invertir?"]],
    [/inflacion|\bipc\b/, "inflación", "La <b>inflación</b> es cuánto suben los precios en un año. En Colombia la mide el DANE con el IPC. Si tu plata está quieta, cada año compra un poco menos; por eso conviene que tu ahorro rinda al menos lo que sube la inflación.", function () { return "La última que tengo es " + String(Math.round(SUPUESTOS.inflacion * 1000) / 10).replace(".", ",") + " % (" + esc(SUPUESTOS.inflacionFuente) + ")."; }, ["¿Debería invertir?"]],
    [/cesantias/, "cesantías", "Las <b>cesantías</b> son un salario por cada año trabajado que tu empleador consigna en tu fondo de cesantías antes del 14 de febrero. Además te paga directamente los intereses, el 12 % de ese valor, antes del 31 de enero. Puedes retirarlas para vivienda, estudio o si quedas sin empleo.", null, ["¿Cuánto me dan de prima?"]],
    [/\bprima\b(?! de seguro)/, "prima", "La <b>prima de servicios</b> es medio salario por cada semestre trabajado: Te la pagan a más tardar el 30 de junio y el 20 de diciembre. La reciben los empleados con contrato laboral.", null, ["¿Cuánto me dan de prima?", "¿Qué hago con la prima?"]],
    [/datacredito|centrales de riesgo|reportado|reporte negativo|transunion|cifin|puntaje de credito|historial crediticio|vida crediticia/, "las centrales de riesgo", "Las <b>centrales de riesgo</b> (Datacrédito Experian y TransUnion) guardan cómo pagas tus créditos. Si te atrasas, la entidad debe avisarte antes de reportarte. Cuando pagas, el reporte negativo se queda el doble del tiempo que duró la mora, y máximo cuatro años. Pagar a tiempo, aunque sea el mínimo, es lo que más sube tu puntaje.", null, ["¿Qué deuda pago primero?"]],
    [/cuota de manejo/, "cuota de manejo", "La <b>cuota de manejo</b> es lo que te cobra el banco cada mes por tener una tarjeta o una cuenta. Muchas cuentas y billeteras digitales no la cobran; si pagas una, pregunta si te la pueden quitar o cambia de producto.", null, ["¿Qué suscripciones tengo?"]],
    [/avalancha|bola de nieve/, "avalancha y bola de nieve", "Son dos formas de salir de deudas pagando el mínimo en todas y el extra en una. En <b>avalancha</b> el extra va a la de mayor interés: Pagas menos intereses en total. En <b>bola de nieve</b> va a la de menor saldo: Cierras una pronto y eso motiva.", function () { return state.deudas.some(function (d) { return d.saldo > 0; }) ? "Tú usas " + (state.deudaMetodo === "bola" ? "bola de nieve" : "avalancha") + "; lo cambias en Metas, en el plan para salir de deudas." : ""; }, ["¿En cuánto tiempo pago mis deudas?"]],
    [/gastos? hormiga/, "gastos hormiga", "Los <b>gastos hormiga</b> son compras pequeñas que se repiten (el tinto, el paquete, el domicilio). Solas no se notan, pero sumadas en un mes pueden ser mucha plata.", null, ["¿Cuánto se me va en gastos hormiga?"]],
    [/bre ?-?b\b|llaves? bre/, "Bre-B", "<b>Bre-B</b> es el sistema de pagos inmediatos del Banco de la República: Mandas plata de un banco o billetera a otro en segundos, a cualquier hora, usando una llave (el celular, la cédula o el correo) en vez del número de cuenta.", null, []],
    [/\buvt\b|unidad de valor tributario/, "UVT", "La <b>UVT</b> (unidad de valor tributario) es la medida que usa la DIAN para fijar topes e impuestos. Cambia cada año.", function () { return "UVT_TXT"; }, ["¿Debo declarar renta?"]],
    [/retencion en la fuente|retefuente/, "retención en la fuente", "La <b>retención en la fuente</b> es un cobro anticipado del impuesto de renta: Quien te paga descuenta una parte y se la entrega a la DIAN. Al declarar renta, lo retenido se resta de lo que debes pagar.", null, ["¿Debo declarar renta?"]],
    [/fondos? de inversion|\bfic\b|fiducia/, "fondo de inversión colectiva", "Un <b>fondo de inversión colectiva</b> junta la plata de muchas personas y la administra una fiduciaria o comisionista vigilada por la Superintendencia Financiera. Según el fondo, puedes sacar la plata en días. La rentabilidad cambia: Puede subir o bajar, y no está cubierta por el seguro de Fogafín.", null, ["¿Debería invertir?", "¿Qué es un CDT?"]],
    [/pension voluntaria|cuenta afc|\bafc\b/, "pensión voluntaria y cuenta AFC", "Son ahorros con beneficio tributario: Lo que aportas a un <b>fondo de pensiones voluntarias</b> o a una <b>cuenta AFC</b> (para comprar vivienda) puede bajar tu retención y tu impuesto de renta, con topes que fija la ley. Si sacas la plata antes de tiempo o para otro fin, pierdes el beneficio.", null, ["¿Debo declarar renta?"]],
    [/salario minimo|\bsmmlv\b|\bsmlv\b/, "salario mínimo", "El <b>salario mínimo</b> lo fija el Gobierno cada año.", function () { return "Para " + SMMLV_ANO + " es de " + money(SMMLV) + " al mes, más el auxilio de transporte (" + money(AUX_TRANSPORTE) + ") si ganas hasta dos salarios mínimos."; }, ["¿Cuánto me dan de prima?"]],
    [/presupuesto/, "presupuesto", "Un <b>presupuesto</b> es decidir antes de que llegue el mes en qué se va a ir tu plata: Cuánto entra, cuánto va a cada cosa y cuánto ahorras. Después comparas lo planeado con lo real y ajustas.", function () { return "En Movimientos ves tu plan y lo real de cada categoría."; }, ["¿Cómo voy?", "¿En qué gasto más?"]],
    [/acciones|bolsa de valores|cripto|bitcoin|criptomoneda|dolares/, "acciones, dólares y cripto", "Las <b>acciones</b>, los <b>dólares</b> y las <b>criptomonedas</b> pueden subir mucho, pero también bajar mucho en poco tiempo. Son para plata que no vas a necesitar en años y que aguantarías ver caer. Las criptomonedas no tienen respaldo ni vigilancia de la Superintendencia Financiera en Colombia.", null, ["¿Debería invertir?"]]
  ];
  function prGlosario(t) {
    var pide = /^(y )?(que (es|son|significa|significan|quiere decir)|cual es (la|el)|como (funciona|funcionan|se calcula)|para que (sirve|sirven)|explicame|me explicas|en que consiste|definicion de|que onda con|que se entiende por)\b/.test(t);
    // Sola ("cdt", "tasa de usura") también vale, salvo las que ya tienen su cálculo ("prima", "4x1000")
    if (!pide && !/^(el |la |los |las |un |una )?\S+( \S+){0,2}$/.test(t)) return null;
    if (/premium|finti|la app|esta app/.test(t)) return null;
    var CALC = { "4x1000": "gmf", prima: "prima", "gastos hormiga": "hormiga", "fondo de emergencia": "fondo", "cesantías": "prima", presupuesto: "" };
    for (var i = 0; i < PR_GLOSARIO.length; i++) if (PR_GLOSARIO[i][0].test(t)) {
      var g = PR_GLOSARIO[i];
      if (pide || !(g[1] in CALC)) return g;
      return CALC[g[1]] ? { calc: CALC[g[1]] } : null;
    }
    return null;
  }
  PR_R.glosario = function (q) {
    var g = q.glosa; PR.ctx = { intent: "glosario" };
    if (g[1] === "fondo de emergencia") return PR_R.fondo(q);
    var extra = g[3] ? g[3]() : "";
    if (extra === "UVT_TXT") { var y = new Date().getFullYear(), uvt = COL_UVT[y] || COL_UVT[2026]; extra = "Para " + (COL_UVT[y] ? y : 2026) + " la UVT vale " + money(uvt) + (/4x1000/.test(g[1]) ? ", así que una cuenta exenta no paga 4x1000 hasta unos " + money(Math.round(350 * uvt / 1000) * 1000) + " de retiros al mes." : "."); }
    return { html: "<p>" + g[2] + "</p>" + (extra ? "<p>" + extra + "</p>" : ""), chips: g[4] };
  };

  // ---------- 5. Invertir y colchón para imprevistos ----------
  function prColchon() {
    var t = totalsOf(cur()), nec = 0;
    cur().gastos.forEach(function (r) { if ((catById(r.cat) || { group: "gus" }).group === "nec") nec += Math.max(r.plan, r.real); });
    var meta = state.metas.filter(function (g) { return /emergencia|imprevist|colch/i.test(g.nombre || ""); })[0];
    var liquido = state.cuentas.filter(function (c) { return c.tipo !== "tarjeta"; }).reduce(function (a, c) { return a + Math.max(0, c.saldo); }, 0);
    var tiene = meta ? meta.ahorrado : liquido;
    return { nec: nec || t.gasPlan * 0.5, meta: meta, tiene: tiene, deLiquido: !meta };
  }
  PR_R.fondo = function () {
    PR.ctx = { intent: "fondo" };
    var c = prColchon(), obj3 = redondeoMil(c.nec * 3), obj6 = redondeoMil(c.nec * 6), meses = c.nec ? c.tiene / c.nec : 0;
    var h = "<p>Un colchón para imprevistos cubre de 3 a 6 meses de tus gastos necesarios: Con tus números, entre <b>" + money(obj3) + "</b> y <b>" + money(obj6) + "</b>.</p>";
    if (c.meta) h += "<p>Tu meta <b>" + esc(c.meta.nombre) + "</b> va en " + money(c.meta.ahorrado) + ", que te cubre unos " + (Math.round(meses * 10) / 10 + "").replace(".", ",") + " meses. " + (meses >= 3 ? "¡Ya tienes lo básico!" : "Te faltan " + money(Math.max(0, obj3 - c.meta.ahorrado)) + " para los primeros tres meses.") + "</p>";
    else h += "<p>No tienes una meta de colchón. Entre tus cuentas tienes " + money(c.tiene) + (c.tiene > 0 ? ", que alcanzaría para unos " + (Math.round(meses * 10) / 10 + "").replace(".", ",") + " meses si se usara solo para eso" : "") + ". Crear la meta te ayuda a no gastarla en otra cosa.</p>";
    h += "<p>Guárdalo donde lo puedas sacar rápido y no se mezcle con el día a día, como una cuenta de ahorros aparte.</p>";
    return { html: h + prCalc(["Gastos necesarios del mes (vivienda, comida, transporte, servicios, salud, educación y cuotas): " + money(c.nec) + "."]) + prAviso(), chips: c.meta ? ["¿Cuándo llego a mi meta?", "¿Debería invertir?"] : ["¿Cómo creo una meta?", "¿Cuánto debería ahorrar al mes?"] };
  };
  PR_R.invertir = function (q) {
    PR.ctx = { intent: "invertir" };
    var caras = state.deudas.filter(function (d) { return d.saldo > 0 && d.tasa >= 15; }).sort(function (a, b) { return b.tasa - a.tasa; }), c = prColchon(), pasos = [];
    if (caras.length) pasos.push("<b>Primero, la deuda cara.</b> " + esc(caras[0].nombre || "Tu deuda") + " te cobra " + String(caras[0].tasa).replace(".", ",") + " % E. A.; ninguna inversión segura rinde eso. Cada peso que le abonas es una ganancia segura.");
    pasos.push(c.meta && c.meta.ahorrado >= c.nec * 3 ? "<b>Tu colchón ya está.</b> Tienes al menos tres meses de gastos necesarios guardados." : "<b>Después, el colchón.</b> Junta de 3 a 6 meses de gastos necesarios (" + money(redondeoMil(c.nec * 3)) + " a " + money(redondeoMil(c.nec * 6)) + ") en una cuenta de ahorros aparte, de la que puedas retirar rápido.");
    pasos.push("<b>Luego, según cuándo la necesites:</b> Para menos de un año, una cuenta de ahorros que rinda o un CDT corto. De uno a tres años, CDT o fondos de inversión colectiva conservadores. Para más de cinco años, la pensión voluntaria o fondos con acciones, que suben y bajan más.");
    pasos.push("<b>Antes de poner la plata,</b> revisa que la entidad esté vigilada por la Superintendencia Financiera. Si te prometen ganancias altas y seguras, como un 3 % al mes, casi siempre es una estafa.");
    var monto = q.monto ? "<p>Con " + money(q.monto) + ", sigue el mismo orden.</p>" : "";
    return { html: "<p>Invertir sí vale la pena, en este orden:</p><ol class=\"pr-lista\">" + pasos.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ol>" + monto + PR_NO_PROF, chips: ["¿Qué es un CDT?", "¿Qué es un fondo de inversión?", "¿Tengo fondo de emergencia?"] };
  };

  // ---------- 6. Resumen, por qué y qué subió ----------
  function prDesvios(t) {   // categorías que se pasaron de lo planeado, de mayor a menor exceso
    return Object.keys(t.byCat).filter(function (id) { var c = t.byCat[id]; return id !== "ahorro" && c.plan > 0 && c.real > c.plan; })
      .map(function (id) { return { id: id, ex: t.byCat[id].real - t.byCat[id].plan, real: t.byCat[id].real, plan: t.byCat[id].plan }; }).sort(function (a, b) { return b.ex - a.ex; });
  }
  function prCambios(t, tp) {   // cuánto cambió cada categoría frente al mes anterior
    return Object.keys(t.byCat).concat(Object.keys(tp.byCat)).filter(function (id, i, l) { return l.indexOf(id) === i && id !== "ahorro"; })
      .map(function (id) { var a = (t.byCat[id] || { real: 0 }).real, b = (tp.byCat[id] || { real: 0 }).real; return { id: id, a: a, b: b, d: a - b }; }).filter(function (x) { return Math.abs(x.d) >= 1000; }).sort(function (x, y) { return y.d - x.d; });
  }
  PR_R.resumen = function (q) {
    var per = q.per && q.per.tipo === "mes" ? q.per : prPeriodoBase(), m = state.meses[per.k];
    if (!m) return { html: "<p>No tengo datos " + esc(prDe(per.nombre)) + ".</p>", chips: ["Resúmeme el mes"] };
    var t = totalsOf(m), actual = per.k === state.mes && per.k === prHoyK(), lis = [], ing = t.ingReal || t.ingPlan;
    PR.ctx = { intent: "resumen", per: per };
    lis.push("<b>Entró:</b> " + money(t.ingReal) + (t.ingPlan > t.ingReal ? " de " + money(t.ingPlan) + " que esperas" : "") + ".");
    lis.push("<b>Gastaste:</b> " + money(t.gasReal) + (t.gasPlan ? " de " + money(t.gasPlan) + " planeados" : "") + ".");
    if (ing) lis.push("<b>Ahorro:</b> " + money(t.ahorro) + " (" + prPct(t.ahorro / ing) + " de lo que entra" + (t.ahorro / ing >= 0.2 ? ", ¡muy bien!" : "") + ").");
    var top = Object.keys(t.byCat).filter(function (id) { return id !== "ahorro" && t.byCat[id].real > 0; }).sort(function (a, b) { return t.byCat[b].real - t.byCat[a].real; }).slice(0, 3);
    if (top.length) lis.push("<b>Lo que más pesa:</b> " + cap(top.map(function (id) { return esc(prCatNombre(id)) + " (" + money(t.byCat[id].real) + ")"; }).join(", ")) + ".");
    var dv = prDesvios(t); if (dv.length) lis.push("<b>Se pasó del plan:</b> " + cap(dv.slice(0, 2).map(function (x) { return esc(prCatNombre(x.id)) + " (+" + money(x.ex) + ")"; }).join(", ")) + ".");
    if (actual) {
      var u = prCierreUno(); if (u.actual) lis.push("<b>Cierre:</b> " + (u.centro >= 0 ? "Si sigues así, terminas con unos " + prMil(u.centro) + " a favor." : "A este ritmo te faltarían unos " + prMil(u.centro) + "."));
      var pend = prPagosPendientes(7); if (pend.length) lis.push("<b>Esta semana pagas:</b> " + cap(pend.slice(0, 3).map(function (p) { return esc(p.nombre) + " (" + money(p.monto) + ")"; }).join(", ")) + ".");
    }
    var p = puntaje(t);
    return { html: "<p>" + cap(esc(per.nombre)) + " en pocas palabras: Salud financiera de <b>" + p.score + " de 100</b> (" + esc(p.label.toLowerCase()) + ").</p><ul class=\"pr-lista\">" + lis.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" + prAviso(),
      chips: dv.length ? ["¿Por qué gasté tanto?", "¿Qué me recomiendas?"] : ["¿Qué me recomiendas?", "¿Cómo cierro el mes?"] };
  };
  PR_R.porque = function (q) {
    PR.ctx = { intent: "porque" };
    var t = totalsOf(cur()), dv = prDesvios(t), kp = addMonths(state.mes, -1), tp = state.meses[kp] ? totalsOf(state.meses[kp]) : null, h = "", razones = [];
    if (/negativ|en rojo|sobregir/.test(q.texto)) {
      var neg = state.cuentas.filter(function (c) { return c.tipo !== "tarjeta" && c.saldo < 0; });
      if (!neg.length && t.saldo >= 0) { var u0 = prCierreUno(); return { html: "<p>Hoy ninguna de tus cuentas está en negativo y el mes va con <b>" + money(t.saldo) + "</b> a favor.</p>" + (u0.actual && u0.centro < 0 ? "<p>Lo que sí puede pasar es que, a este ritmo, cierres el mes en rojo: Te faltarían unos " + prMil(u0.centro) + ".</p>" : "<p>Si en tu banco ves otra cifra, ajusta el saldo en Cuentas y sigo desde ahí.</p>") + prAviso(), chips: ["¿Cómo cierro el mes?", "¿Cuánta plata tengo?"] }; }
      if (neg.length) return { html: "<p><b>" + esc(neg[0].nombre) + "</b> quedó en " + money(neg[0].saldo) + ". Suele pasar cuando anotas un gasto con esa cuenta pero no el ingreso o la transferencia que lo cubrió.</p><p>Revísala en Cuentas y ajusta el saldo al de tu banco; yo sigo desde ahí.</p>", chips: ["¿Cuánta plata tengo?"] };
    }
    dv.slice(0, 3).forEach(function (x) { razones.push("<b>" + esc(cap(prCatNombre(x.id))) + "</b> se pasó " + money(x.ex) + " de lo planeado (llevas " + money(x.real) + " de " + money(x.plan) + ")."); });
    if (tp) prCambios(t, tp).filter(function (x) { return x.d > 0 && !dv.some(function (y) { return y.id === x.id; }); }).slice(0, 2).forEach(function (x) { razones.push("<b>" + esc(cap(prCatNombre(x.id))) + "</b> subió " + money(x.d) + " frente al mes pasado."); });
    var big = prMovsMes().slice().sort(function (a, b) { return b.m - a.m; })[0];
    if (big && t.gasReal && big.m >= t.gasReal * 0.15) razones.push("Un solo gasto pesó mucho: " + money(big.m) + " en " + esc(big.c || prCatNombre(big.cat)) + ".");
    if (t.ingPlan > t.ingReal && t.ingReal > 0) razones.push("Todavía no te entran " + money(t.ingPlan - t.ingReal) + " de lo que esperas este mes, por eso el saldo se ve más bajo.");
    if (!razones.length) return { html: "<p>La verdad, no veo nada fuera de lo normal: Ninguna categoría se pasó de lo planeado" + (tp ? " y vas parecido al mes pasado" : "") + ". Si sientes que la plata no rinde, revisemos los gastos pequeños.</p>", chips: ["¿Cuánto se me va en gastos hormiga?", "¿En qué gasto más?"] };
    h = "<p>Esto es lo que más explica tus gastos de " + esc(monthLabel(state.mes).toLowerCase()) + ":</p><ul class=\"pr-lista\">" + razones.map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul>";
    if (dv.length) h += "<p>Lo que más mueve la aguja es " + esc(prCatNombre(dv[0].id)) + ". Si es algo que valoras, súbele el plan; si no, ahí está el ajuste.</p>";
    return { html: h + prAviso(), chips: dv.length ? ["¿Cuánto me ahorro si recorto " + prCatNombre(dv[0].id) + " un 20 %?", "¿Cómo cierro el mes?"] : ["¿Qué me recomiendas?"] };
  };
  PR_R.subio = function (q) {
    var t = totalsOf(cur()), kp = addMonths(state.mes, -1);
    PR.ctx = { intent: "comparar" };
    if (!state.meses[kp]) {
      var dv = prDesvios(t);
      return { html: "<p>Todavía no tengo " + esc(monthLabel(kp).toLowerCase()) + " para compararlo. " + (dv.length ? "Frente a lo que planeaste, lo que más se pasó es <b>" + esc(prCatNombre(dv[0].id)) + "</b> (" + money(dv[0].ex) + " de más)." : "Frente a lo que planeaste, ninguna categoría se ha pasado.") + "</p>" + prAviso(), chips: ["¿Por qué gasté tanto?", "¿En qué gasto más?"] };
    }
    var l = prCambios(t, totalsOf(state.meses[kp])), sube = l.filter(function (x) { return x.d > 0; }), baja = l.filter(function (x) { return x.d < 0; }).reverse();
    var actual = state.mes === prHoyK(), h = "<p>Frente a " + esc(monthLabel(kp).toLowerCase()) + (actual ? " (y el mes todavía no termina)" : "") + ":</p><ul class=\"pr-lista\">";
    h += sube.slice(0, 3).map(function (x) { return "<li><b>" + esc(cap(prCatNombre(x.id))) + "</b> subió " + money(x.d) + (x.b > 0 ? " (" + prPct(x.d / x.b) + ")" : "") + ".</li>"; }).join("");
    h += baja.slice(0, 2).map(function (x) { return "<li><b>" + esc(cap(prCatNombre(x.id))) + "</b> bajó " + money(-x.d) + ".</li>"; }).join("") + "</ul>";
    if (!sube.length && !baja.length) h = "<p>Tus categorías van prácticamente igual que " + esc(prNombreMes(kp)) + ".</p>";
    return { html: h + prAviso(), chips: sube.length ? ["¿Cuánto gasté en " + prCatNombre(sube[0].id) + "?", "¿Por qué gasté tanto?"] : ["¿En qué gasto más?"] };
  };

  // ---------- 7. Lo que queda después de pagar algo, cuánto voy a gastar y en qué gasté ----------
  PR_R.despues = function (q) {
    var t = totalsOf(cur()), m = /despues de (?:pagar|que pague|cubrir|sacar)\s+(?:el |la |los |las |mis |mi )?([a-zñ ]{3,30})$/.exec(q.texto), que = m ? m[1].trim() : "";
    PR.ctx = { intent: "disponible" };
    var fijos = cur().gastos.filter(function (r) { return r.dia > 0 && r.real < r.plan; }), pend = prPagosPendientes(31).filter(function (p) { return p.due.getMonth() === new Date().getMonth(); });
    var lista = [];
    fijos.forEach(function (r) { lista.push({ n: r.concepto || prCatNombre(r.cat), v: r.plan - r.real, cat: r.cat }); });
    pend.forEach(function (p) { if (!lista.some(function (x) { return nrm(x.n) === nrm(p.nombre); })) lista.push({ n: p.nombre, v: p.monto }); });
    var cat = que ? prCat(que) : "";
    if (que && !/cuentas|todo|pagos|deudas fijas|lo fijo/.test(que)) {
      var sel = lista.filter(function (x) { return nrm(x.n).indexOf(que.split(" ")[0]) > -1 || (cat && x.cat === cat); });
      if (!sel.length) {
        var c = cat ? t.byCat[cat] : null;
        if (c && c.plan > 0 && c.real >= c.plan) return { html: "<p>" + cap(esc(que)) + " de este mes ya está pagado (" + money(c.real) + "). Te quedan <b>" + money(t.saldo) + "</b> de lo que te ha entrado.</p>" + prAviso(), chips: ["¿Cuánto puedo gastar hoy?", "¿Qué tengo que pagar?"] };
        return { html: "<p>No encuentro " + esc(que) + " entre tus pagos pendientes del mes. Hoy te quedan <b>" + money(t.saldo) + "</b> de lo que te ha entrado.</p>" + prAviso(), chips: ["¿Qué tengo que pagar?"] };
      }
      lista = sel;
    }
    var tot = lista.reduce(function (a, x) { return a + x.v; }, 0), queda = t.saldo - tot;
    var h = "<p>Después de pagar " + (que ? esc(que) : "lo que falta del mes") + " te quedarían <b>" + money(queda) + "</b>" + (queda < 0 ? ": Todavía no entra todo lo de este mes" : "") + ".</p>";
    if (lista.length) h += "<ul class=\"pr-lista\">" + lista.slice(0, 6).map(function (x) { return "<li>" + esc(x.n) + ": " + money(x.v) + "</li>"; }).join("") + "</ul>";
    else h = "<p>No tienes pagos pendientes este mes. Te quedan <b>" + money(t.saldo) + "</b>.</p>";
    return { html: h + prCalc(["Hoy te quedan " + money(t.saldo) + " (lo que entró menos lo que gastaste).", "Pagos pendientes del mes: " + money(tot) + "."]) + prAviso(), chips: ["¿Cuánto puedo gastar hoy?", "¿Cómo cierro el mes?"] };
  };
  PR_R.proyeccion = function (q) {
    var u = prCierreUno(), t = u.t; PR.ctx = { intent: "cierre" };
    if (q.cat) {
      var c = t.byCat[q.cat] || { plan: 0, real: 0 }, d = new Date(), D = dim(d.getFullYear(), d.getMonth() + 1), proy = u.actual ? Math.max(c.real, c.real / Math.max(0.25, d.getDate() / D)) : c.real;
      return { html: "<p>En " + esc(prCatNombre(q.cat)) + " vas en " + money(c.real) + "; a este ritmo terminarías el mes en unos <b>" + prMil(proy) + "</b>" + (c.plan ? " de " + money(c.plan) + " que planeaste" : "") + ".</p>" + prAviso(), chips: ["¿Cuánto me queda en " + prCatNombre(q.cat) + "?"] };
    }
    var gas = u.P ? u.P.proy : u.ci.actual ? u.ci.gas : t.gasReal;
    return { html: "<p>A este ritmo vas a gastar unos <b>" + prMil(gas) + "</b> en " + esc(monthLabel(state.mes).toLowerCase()) + (t.gasPlan ? ", frente a " + money(t.gasPlan) + " que planeaste" : "") + ".</p><p>" + (u.centro >= 0 ? "Con eso cierras con unos " + prMil(u.centro) + " a favor." : "Con eso te faltarían unos " + prMil(u.centro) + ".") + "</p>" + prAviso(), chips: ["¿Cómo cierro el mes?", "¿Por qué gasté tanto?"] };
  };
  PR_R.detalle = function (q) {
    var per = q.per || { tipo: "rango", desde: hoyStr(d0()), hasta: hoyStr(d0()), nombre: "hoy" }, l = prMovs(per, "g").slice().sort(function (a, b) { return (b.f + (b.h || 0)) < (a.f + (a.h || 0)) ? -1 : 1; });
    PR.ctx = { intent: "gasto", per: per };
    if (!l.length) return { html: "<p>No tengo gastos anotados " + esc(per.nombre) + "." + (!state.movs.length ? " Tus movimientos aparecen cuando los cuentas, conectas tu banco o importas el extracto." : "") + "</p>", chips: ["¿Cómo te cuento un gasto?", "¿Cuánto gasté este mes?"] };
    var h = "<p>" + cap(esc(per.nombre)) + " gastaste <b>" + money(prSuma(l)) + "</b> en " + plural(l.length, "movimiento") + ":</p><ul class=\"pr-lista\">" +
      l.slice(0, 8).map(function (x) { var f = parseD(x.f); return "<li>" + money(x.m) + " en " + esc(x.c || prCatNombre(x.cat)) + (per.desde !== per.hasta && f ? " (" + fechaLarga(f) + ")" : "") + "</li>"; }).join("") + "</ul>";
    if (l.length > 8) h += "<p>Y " + (l.length - 8) + " más. Los ves todos en Movimientos.</p>";
    return { html: h, chips: ["¿En qué gasto más?", "¿Cuánto gasto al día en promedio?"] };
  };
  // "¿Cuánto gasto en promedio en mercado cada mes?" y "¿cuánto gasto al día?" sin mezclar el arriendo
  var _prPromedio0 = PR_R.promedio;
  PR_R.promedio = function (q) {
    q = q || {};
    var t0 = q.texto || "";
    if (q.cat || /al mes|cada mes|mensual|por mes|mes a mes/.test(t0)) {
      var ks = prMesesCon(q.cat).concat(totalsOf(cur()).gasReal > 0 ? [state.mes] : []), cat = q.cat;
      PR.ctx = { intent: "promedio", cat: cat };
      if (!ks.length) return { html: "<p>Todavía no tengo meses con gastos" + (cat ? " en " + esc(prCatNombre(cat)) : "") + " para sacar el promedio.</p>", chips: ["¿Cuánto gasté este mes?"] };
      var vals = ks.map(function (k) { var t = totalsOf(state.meses[k]); return { k: k, v: cat ? (t.byCat[cat] || { real: 0 }).real : t.gasReal }; });
      var cerr = vals.filter(function (x) { return x.k !== prHoyK(); }), base = cerr.length ? cerr : vals, prom = base.reduce(function (a, x) { return a + x.v; }, 0) / base.length;
      var h = "<p>En promedio gastas <b>" + prMil(prom) + " al mes</b>" + (cat ? " en " + esc(prCatNombre(cat)) : "") + (base.length > 1 ? " (" + plural(base.length, "mes").replace("mess", "meses") + ")" : "") + ".</p>";
      if (base.length === 1 && base[0].k === prHoyK()) h += "<p>Es lo que llevas de este mes; el promedio de verdad sale cuando cierres este mes y tengas más meses.</p>";
      return { html: h + prCalc(vals.map(function (x) { return esc(monthLabel(x.k)) + ": " + money(x.v) + (x.k === prHoyK() ? " (va en curso)" : ""); })) + prAviso(), chips: cat ? ["¿Cuánto gasté en " + prCatNombre(cat) + "?", "¿En qué gasto más?"] : ["¿En qué gasto más?"] };
    }
    var t = totalsOf(cur()), hoy = new Date(), actual = state.mes === prHoyK(), dias = actual ? hoy.getDate() : dim(+state.mes.slice(0, 4), +state.mes.slice(5, 7));
    if (!(t.gasReal > 0)) return _prPromedio0(q);
    var flex = 0; cur().gastos.forEach(function (r) { if (!r.dia && (catById(r.cat) || { group: "gus" }).group !== "aho") flex += r.real; });
    PR.ctx = { intent: "promedio" };
    var h2 = "<p>En promedio gastas <b>" + prMil(flex / dias) + " al día</b> en mercado, transporte, salidas y lo demás del día a día" + (actual ? " en lo que va del mes" : " en " + esc(monthLabel(state.mes).toLowerCase())) + ".</p>";
    h2 += "<p>Contando el arriendo, los servicios y los demás pagos fijos, el promedio es de " + prMil(t.gasReal / dias) + " al día.</p>";
    var hp = actual ? hoyPuedes(t) : null;
    if (hp && hp.plan) h2 += "<p>Para que te alcance hasta fin de mes, tu día a día puede ir en unos <b>" + prMil(Math.max(0, hp.base)) + " por día</b>.</p>";
    return { html: h2 + prCalc(["Gastos del día a día: " + money(flex) + " en " + plural(dias, "día") + ".", "Todos los gastos del mes: " + money(t.gasReal) + "."]) + prAviso(), chips: ["¿Cuánto puedo gastar hoy?", "¿Cuál fue mi gasto más grande?"] };
  };

  // "¿Cómo voy en comida frente al mes pasado?" sin el mes pasado: lo de esa categoría frente a su plan
  var _prComparar0 = PR_R.comparar;
  PR_R.comparar = function (q) {
    var kp = addMonths(state.mes, -1);
    if (q.cat && !state.meses[kp]) {
      var c = totalsOf(cur()).byCat[q.cat] || { plan: 0, real: 0 }; PR.ctx = { intent: "comparar", cat: q.cat };
      return { html: "<p>Todavía no tengo " + esc(monthLabel(kp).toLowerCase()) + " para compararlo. Este mes llevas <b>" + money(c.real) + "</b> en " + esc(prCatNombre(q.cat)) + (c.plan ? " de " + money(c.plan) + " que planeaste" + (c.real > c.plan ? ": Te pasaste " + money(c.real - c.plan) : "") : "") + ".</p>" + prAviso(), chips: ["¿En qué gasto más?", "¿Por qué gasté tanto?"] };
    }
    return _prComparar0(q);
  };
  // "¿Cómo salgo de deudas?": además de cuál pagar primero, cuándo sales
  var _prDeudas0 = PR_R.deudas;
  PR_R.deudas = function (q) {
    var r = _prDeudas0(q), base = state.deudas.some(function (d) { return d.saldo > 0 && d.cuota > 0; }) ? simulate(state.deudas, 0, state.deudaMetodo === "bola" ? "bola" : "avalancha", true) : null;
    if (base && base.ok && base.months > 0) { r.html = r.html.replace(/(<p class="pr-nota">|$)/, "<p>Con tus cuotas de hoy sales de todas " + prCuando(base.months) + ".</p>$1"); r.chips = ["¿Y si abono $ 200.000 al mes?"].concat(r.chips || []).slice(0, 3); }
    return r;
  };

  // ---------- Las formas de pregunta, antes que los temas ----------
  var PR_INVERTIR = /\binvert|\binvierto|\binversion(es)?\b(?! (en|de) (la )?(casa|educacion))|poner a (rendir|producir|trabajar) (la |mi )?plata|donde (pongo|meto|guardo) (mi |la )?plata|que hago con (los|mis|unos) ahorros|hacer crecer (mi |la )?plata/;
  var PR_FORMAS = [
    ["glosario", function (t) { return prGlosario(t); }],
    ["deudasPlazo", /(en )?cuanto tiempo (pago|salgo|termino|acabo|me libero|quedo)|cuando (termino|acabo|salgo|quedo libre|voy a terminar|termino de pagar|acabo de pagar)|(cuanto|que tanto) me falta (para|por) (pagar|terminar|salir)|cuantos meses (me faltan|faltan|me quedan)|(si|que pasa si|y si) (le )?(abono|pago extra|meto|adelanto)|abonar? .*(a|al) (la |el |mi |las |los )?(tarjeta|credito|deuda|prestamo)|fecha (de|para) (salir|terminar)/],
    ["diferir", /(diferir|difiero|diferido)|(a|en) (una|1|dos|tres|seis|doce|\d{1,2}) cuotas?\b|cuantas cuotas|a que plazo|(pagar|pago|meter|meto|compro) (eso |algo |la compra )?(a|en) cuotas|una sola cuota/],
    ["invertir", function (t) { return !/ahorro e inversion|cuanto (llevo|gaste|tengo|he puesto|va) (en|de) |cuanto (invierto|he invertido|llevo invertido|inverti)|invierto en (el|la|los|las|mi|mis) (carro|moto|casa|apartamento|comida|mercado|transporte|gasolina|ropa)/.test(t) && PR_INVERTIR.test(t); }],
    ["fondo", /fondo de (emergencia|emergencias|imprevistos)|(tengo|cuanto|deberia tener|necesito).{0,20}colchon|colchon (para|de) (imprevistos|emergencias)|para (una )?emergencia/],
    ["simular", /\b(si|y si|que pasa si|que tal si|que pasaria si|cuanto (me )?(ahorro|ahorraria|ganaria|me queda|me quedaria) si)\b.{0,40}\b(dejo de|dejara de|deje de|dejar de|quito|quitara|cancelo|recorto|recortara|bajo|bajara|bajarle|reduzco|redujera|gasto menos|gastara menos|ahorro|ahorrara|aparto|apartara|corto|no (pido|compro|gasto|tomo))|(dejo|dejar|dejara) de (pedir|comprar|gastar|tomar|fumar|ir)|cuanto (me )?(ahorro|ahorraria|ganaria) (si|dejando|sin)|recortar? .{0,25}\d{1,3} ?(%|por ?ciento)/],
    ["compararCats", function (t) { var l = prCats(t); return l.length >= 2 && /compar|\bvs\b|versus|frente a|o en |\by en\b|\bo\b|contra|diferencia entre|entre/.test(t) && !/mes pasado|anterior|(compar\w*|frente) (con|a|al) (el|lo) (mes|planead|presupuest)/.test(t) ? l : null; }],
    ["resumen", /resum|balance del mes|como me fue (el|en|este|con)|como (me )?fue (el|este) mes|dame (un|el) (resumen|balance|panorama)|como quedo (el|este) mes|informe del mes|cuentame como va (el|mi) mes/],
    ["subio", /que (categoria|gasto|cosa)s? (me )?(subio|subieron|aumento|aumentaron|crecio|crecieron|se disparo)|(en|de) que (gaste|gasto|he gastado) mas que (el mes pasado|antes|el otro mes)|que (cambio|subio) (mas )?(frente|respecto|comparado)|que se (subio|disparo)|categoria (que )?mas (subio|aumento|crecio)/],
    ["porque", /(en que|donde) (me estoy pasando|me paso|me pase|estoy gastando de mas|gasto de mas|gaste de mas)|gastando de mas|me estoy pasando (en|de)|^(y )?(por ?que|porque) (gaste|gasto|me gaste|se me fue|se me va|me pase|estoy gastando|no me alcanza|no me rinde|me queda tan poco|estoy en rojo|voy en rojo|tengo menos|me salio negativo|salio negativo|quede en rojo|el saldo|mi saldo|tengo tan poca)|que (me )?paso (con|este) (el |mi )?mes|(que|cual) es la razon/],
    ["despues", /(cuanto|que) (me )?(queda|quedaria|sobra|sobraria|tengo) (libre )?(despues|luego) de (pagar|que pague|cubrir|sacar)/],
    ["proyeccion", /cuanto (voy a|vamos a|iria a|alcanzo a) gastar|cuanto (gastare|terminare gastando)|(cuanto|que tanto) (voy a llevar|llevare) (al final|a fin)|a este ritmo cuanto (gasto|voy a gastar|gastare)/],
    ["detalle", /^(y )?(en que|que) (gaste|compre|pague|se me fue la plata|he gastado|he comprado)\b.*\b(hoy|ayer|semana|ultimos \d+ dias)|(que|cuales) (gastos|compras|movimientos) (tuve|hice|tengo) (hoy|ayer|esta semana|la semana pasada)|(cuanto gaste|gastos de) (hoy|ayer)( y)? en que|muestrame (mis )?(gastos|movimientos|compras) de (hoy|ayer|esta semana|la semana pasada)/],
    ["promedio", /(en promedio|normalmente|usualmente|por lo general|promedio).{0,30}(al mes|cada mes|mensual|por mes)|(al mes|cada mes|por mes|mensual).{0,30}(en promedio|normalmente|usualmente|por lo general|promedio)/]
  ];
  // ---------- Contar un gasto en Pregúntale (12 de diciembre de 2026) ----------
  // "Gasté 20 mil en almuerzo" no es una pregunta: se anota. Y después de "¿me alcanza para unos tenis de 200 mil?",
  // "los compré" anota esa compra. Pregúntale no anota por su cuenta: abre Cuéntame un gasto con la frase, que pregunta
  // con qué se pagó y deja confirmar o corregir, como siempre.
  var _prAlcanza0 = PR_R.alcanza;
  PR_R.alcanza = function (q) {
    var r = _prAlcanza0(q);
    if (q && q.monto) {
      var m = /(?:para|comprar(?:me)?|darme|pagar|gastarme)\s+(?:algo de |algo por )?((?:un|una|unos|unas|el|la|los|las|mi|mis) [a-zñ ]{2,30}?)\s+(?:de|por|que (?:cuesta|cuestan|vale|valen)|en)\s/.exec(q.texto || "");
      PR.compra = { monto: q.monto, que: m ? m[1].trim() : "" };
    }
    return r;
  };
  function prMontoTxt(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function prEsPregunta(texto, t) {
    return /[¿?]/.test(texto) || /^(y )?(cuanto|cuanta|cuantos|cuantas|que|como|donde|cual|cuales|cuando|quien|puedo|me alcanza|alcanza|tengo|hay|voy|estoy|deberia|debo|en que|por que|porque|sera|es|me conviene|vale la pena)\b/.test(t);
  }
  var PR_YA_COMPRE = /^(si |ya |listo |bueno |ok |pues |de una |al final )*(me )?(lo|la|los|las)? ?(compre|compramos|pague|pagamos|adquiri|saque)\b|^(si |ya |listo |bueno |ok )*(anotalo|anotala|anotalos|registralo|registrala|agregalo|apuntalo|anota (eso|esa compra|ese gasto)|registra (eso|esa compra|ese gasto))\b/;
  var PR_VOY_A_COMPRAR = /^(si |bueno |listo |ok )*(me )?(lo|la|los|las)? ?(voy a comprar|compro|voy a pagar|lo voy a hacer|me (lo|la|los|las) (voy a )?compr)/;
  var PR_CUENTO = /^(hoy |ayer |anoche |ya |esta manana |esta tarde |acabo de |acabe de |el (lunes|martes|miercoles|jueves|viernes|sabado|domingo) )*(gaste|pague|compre|me compre|le preste|preste|me pagaron|me pago|me pagó|recibi|me entro|me entraron|me consignaron|me llego|me llegaron|me devolvieron|ahorre|invite|almorce|desayune|cene|tanquie|eche gasolina|di|le di|le pague|le devolvi|me prestaron|vendi|cobre|gano|gane)\b/;
  PR_R.anotar = function (q) {
    PR.ctx = null; PR.compra = null;
    setTimeout(function () { abrirCharla(q.dicho); }, reduceMotion ? 0 : 900);
    return { html: "<p>¡Listo! Lo anoto: <b>" + esc(q.dicho) + "</b>. Te abro <b>Cuéntame un gasto</b> para que lo confirmes.</p>", chips: [] };
  };
  PR_R.luegoCompro = function () {
    return { html: "<p>¡Que lo disfrutes! Cuando lo compres, dime <b>lo compré</b> y lo anoto.</p>", chips: ["Lo compré", "¿Cuánto puedo gastar hoy?"] };
  };

  // "Ya lo pagué" después de ver los pagos: abre Pagar de esa cuenta (monto y cuenta para confirmar)
  function prPendientesB() { var lim = new Date(d0()); lim.setDate(lim.getDate() + 31); return state.porPagar.filter(function (b) { var e = estadoPago(b); return !e.pagado && e.due <= lim; }); }
  var _prPagos0 = PR_R.pagos;
  PR_R.pagos = function (q) { var r = _prPagos0(q); PR.pagosVistos = prPendientesB().map(function (b) { return b.id; }); return r; };
  var PR_YA_PAGUE = /^(si |ya |listo |bueno |ok )*(lo |la |los |las )?(pague|pagamos|cancele)\b/;
  function prPagoNombrado(t, lista) {
    var w = t.replace(PR_YA_PAGUE, "").split(" ").filter(function (x) { return x.length > 2 && !/^(el|la|los|las|de|del|con|por|ya|hoy|ayer|mes|cuota|todo|todos)$/.test(x); });
    if (!w.length) return lista;
    return lista.filter(function (b) { var n = nrm(b.nombre || ""); return w.some(function (x) { return n.indexOf(x) > -1 || (x.length > 4 && n.indexOf(x.slice(0, 5)) > -1); }); });
  }
  PR_R.pagarUno = function (q) {
    var b = q.pago; PR.ctx = null; PR.pagosVistos = null;
    setTimeout(function () { abrirPagar(b.id); }, reduceMotion ? 0 : 900);
    return { html: "<p>¡Bien! Te abro el pago de <b>" + esc(b.nombre) + "</b> para que confirmes el monto y con qué cuenta lo pagaste.</p>", chips: [] };
  };
  PR_R.cualPago = function (q) {
    PR.pagosVistos = q.lista.map(function (b) { return b.id; });
    return { html: "<p>¿Cuál pagaste?</p>", chips: q.lista.slice(0, 4).map(function (b) { return "Pagué " + b.nombre; }) };
  };
  // "Mejor no lo compro"
  PR_R.noCompro = function () {
    var c = PR.compra; PR.compra = null; PR.ctx = null;
    if (c && c.monto) PR.espera = { tipo: "si", accion: function () { return prPlanCompra(c.monto, 0); } };
    return { html: "<p>Bien pensado. " + (c && c.monto ? "¿Quieres que te diga cuánto apartar para comprarlo más adelante sin descuadrarte?" : "Esa plata sigue trabajando para ti.") + "</p>", chips: c && c.monto ? ["Sí, calcúlalo", "No, gracias"] : ["¿Cuánto puedo gastar hoy?"] };
  };
  // "Explícame", "¿por qué?", "¿qué hago?" sobre la respuesta anterior
  var _prResponder0 = prResponder;
  prResponder = function (texto) { var r = _prResponder0(texto); if (r && r.html && !r.noEntendi) PR.ultima = { html: r.html, intent: PR.ultIntent }; return r; };
  PR_R.explicar = function () {
    var u = PR.ultima, m = u && /<details class="pr-calc"><summary>[^<]*<\/summary><ul>([\s\S]*?)<\/ul><\/details>/.exec(u.html);
    if (m) return { html: "<p>Te explico cómo llegué a esa cifra:</p><ul class=\"pr-lista\">" + m[1] + "</ul>", chips: ["¿Qué me recomiendas?", "¿En qué gasto más?"] };
    return { html: "<p>Te lo digo más fácil: Esa respuesta sale de lo que tienes anotado en tu presupuesto y en tus movimientos de este mes. Si una cifra no te cuadra, revísala en Movimientos o pregúntame por una categoría en particular.</p>", chips: ["¿En qué gasto más?", "¿Cuánto me queda este mes?"] };
  };

  var _prEntender1 = prEntender;
  prEntender = function (texto) {
    var t = prArreglarPregunta(prNorm(chPrevio(texto)));
    // Un monto que esperábamos para ¿y si…? o para diferir
    if (PR.espera && PR.espera.tipo === "monto" && /^(simular|diferir)$/.test(PR.espera.intent)) {
      var mm = prMonto(nrm(texto).replace(/[¿?¡!]/g, " "));
      if (mm) { var it = PR.espera.intent; PR.espera = null; if (it === "simular" && PR.sim) PR.sim.monto = mm; return { intent: it, q: { texto: t, monto: mm, cat: "", per: null } }; }
    }
    // Seguimiento de un ¿y si…?: "¿y si fuera la mitad?", "¿y con el 30 %?"
    if (PR.ctx && PR.ctx.intent === "simular" && /^(y )?(si (fuera|fueran|fuese|es|son|recorto|bajo|quito)|con|mejor|y)( (el|la|un|una|solo))? (la mitad|todo|\d{1,3} ?(%|por ?ciento)|\$? ?\d[\d.]*( mil| millones?| lucas)?)( menos| al mes)?$/.test(t)) {
      PR.espera = null; var mt = prMonto(nrm(texto)), pc = /(\d{1,3})\s?(%|por ?ciento)/.exec(t);
      PR.sim = { que: PR.ctx.que, cat: PR.ctx.cat, pct: /mitad/.test(t) ? 0.5 : /todo/.test(t) ? 1 : pc ? +pc[1] / 100 : 0, monto: !pc && !/mitad|todo/.test(t) ? 0 : PR.ctx.gasta };
      return { intent: "simular", q: { texto: (PR.ctx.que ? "si recorto " + PR.ctx.que : "si recorto") + (mt && !pc ? " " + mt : ""), monto: pc ? 0 : mt, cat: PR.ctx.cat, per: null } };
    }
    var corto = t.split(" ").length <= 5;
    // Sobre la respuesta anterior: "explícame", "¿por qué?", "¿qué hago?"
    if (PR.ultima && corto && /^(y )?(explicame|explicamelo|explica|no entiendo|no entendi|como (lo|la) (calculaste|sacaste)|como (calculaste|sacaste) (eso|esa cifra)|de donde (sale|salio|sacaste) (eso|esa cifra)?|como asi)\b/.test(t)) { PR.espera = null; return { intent: "explicar", q: { texto: t } }; }
    if (PR.ultima && corto && /^(y )?(por que|porque|y eso por que|por que sera)$/.test(t)) { PR.espera = null; return { intent: "porque", q: { texto: t, per: null, cat: "", com: null, monto: 0 } }; }
    if (PR.ultima && corto && /^(y )?(entonces )?(que hago|que puedo hacer|que me recomiendas|como lo (arreglo|soluciono|mejoro)|como mejoro|como (bajo|reduzco) eso|y ahora que|ayudame|que hago entonces)$/.test(t)) { PR.espera = null; return { intent: "consejo", q: { texto: t, per: null, cat: "", com: null, monto: 0 } }; }
    // "Ya lo pagué", "pagué la luz": un pago pendiente
    if (!prEsPregunta(texto, t) && PR_YA_PAGUE.test(t) && state.porPagar.length) {
      var vistos = (PR.pagosVistos || []).map(function (id) { return state.porPagar.filter(function (b) { return b.id === id; })[0]; }).filter(Boolean), todos = prPendientesB();
      var cand = prPagoNombrado(t, vistos.length ? vistos : todos);
      if (cand.length !== 1 && vistos.length) { var c2 = prPagoNombrado(t, todos); if (c2.length === 1) cand = c2; }
      var nombra = t.replace(PR_YA_PAGUE, "").trim().length > 0;
      if (cand.length === 1 && (vistos.length || nombra)) { PR.espera = null; return { intent: "pagarUno", q: { pago: cand[0], texto: t } }; }
      if (cand.length > 1 && !nombra && vistos.length) { PR.espera = null; return { intent: "cualPago", q: { lista: cand, texto: t } }; }
    }
    if (PR.compra && /^(mejor )?no (lo|la|los|las|me lo|me la|me los|me las) (compro|voy a comprar|compre)|^mejor (no|espero|lo dejo|la dejo|los dejo)\b|^(lo|la|los) (dejo|pienso) (para despues|mejor)?/.test(t)) { PR.espera = null; return { intent: "noCompro", q: { texto: t } }; }
    // "Los compré", "anótalo": la compra de la que veníamos hablando
    if (PR.compra && PR.compra.monto && !prEsPregunta(texto, t)) {
      if (PR_YA_COMPRE.test(t)) {
        var resto = t.replace(PR_YA_COMPRE, "").replace(/^\s*(ya|hoy|ayer)\b/, "").trim(), cq = PR.compra, que = cq.que && !/^(un|una) (cosa|algo)$/.test(cq.que) ? cq.que : "";
        PR.espera = null;
        return { intent: "anotar", q: { dicho: (que ? "compré " + que + " de " : "gasté ") + prMontoTxt(cq.monto) + (resto && !/\d/.test(resto) ? " " + resto : ""), texto: t } };
      }
      if (PR_VOY_A_COMPRAR.test(t)) { PR.espera = null; return { intent: "luegoCompro", q: { texto: t } }; }
    }
    // Un gasto o un ingreso contado: se anota con Cuéntame un gasto
    if (!prEsPregunta(texto, t) && PR_CUENTO.test(t)) {
      var it = (window.FinCharla && window.FinCharla.todo(texto)) || [];
      if (it.length && it[0].m > 0 || /\b(arriendo|quincena|sueldo|salario|servicios|la luz|el agua|el gas|internet|la cuota|la tarjeta)\b/.test(t)) { PR.espera = null; return { intent: "anotar", q: { dicho: String(texto).trim(), texto: t } }; }
    }
    if (!PR.espera || PR.espera.tipo !== "si" || !/^(si|sii|claro|dale|de una|hagale|ok|bueno|por favor|calculalo|no|nop|nel|despues|ahora no)\b/.test(t)) {
      for (var i = 0; i < PR_FORMAS.length; i++) {
        var f = PR_FORMAS[i], r = typeof f[1] === "function" ? f[1](t) : (f[1].test(t) ? true : null);
        if (!r) continue;
        PR.espera = null; PR.sim = null;
        var q = { texto: t, per: prPeriodo(t), cat: "", com: prComercio(t), monto: prMonto(nrm(texto).replace(/[¿?¡!]/g, " ")) };
        q.cat = q.com ? "" : prCat(t);
        if (f[0] === "glosario") { if (r.calc) return PR_R[r.calc] ? { intent: r.calc, q: q } : _prEntender1(texto); q.glosa = r; }
        if (f[0] === "compararCats") q.cats = r;
        return { intent: f[0], q: q };
      }
    }
    return _prEntender1(texto);
  };
  PR_EJ.push("¿Cuánto me ahorro si dejo de pedir domicilios?", "¿En cuánto tiempo pago mis deudas?", "¿Me conviene diferir a cuotas?", "¿Qué es un CDT?", "¿Debería invertir?", "¿Tengo fondo de emergencia?", "Resúmeme el mes", "¿Por qué gasté tanto?", "¿Qué categoría subió más?", "Compara comida y transporte");

  // ---------- 12. Al entrar: El panorama de tus números ----------
  // Pregúntale ya no espera a que preguntes: Saluda según la hora, dice lo pendiente, muestra cómo va el mes (con cifras,
  // al estilo de una pantalla de finanzas) y pregunta en qué te ayuda. Tono de amigo adulto: Suave, pero claro.
  function prSaludoHora() {
    var hr = new Date().getHours(), n = "";
    try { n = cuenta && cuenta.usuario ? primerNombre(cuenta.usuario) : ""; } catch (e) {}
    var s = hr < 5 ? "Buena madrugada" : hr < 12 ? "Buenos días" : hr < 18 ? "Buenas tardes" : "Buenas noches";
    return { hola: s + (n ? ", " + esc(n) : ""), madrugada: hr < 5 };
  }
  function prMovsHasta(k, dia) {   // gastos del mes k hasta el día dado (para comparar "a esta altura")
    var lim = k + "-" + ("0" + dia).slice(-2);
    return state.movs.reduce(function (a, x) { return x.t === "g" && (x.f || "") >= k + "-01" && x.f <= lim ? a + x.m : a; }, 0);
  }
  var PR_FICHAS = { "¿Cuánto puedo gastar hoy?": ["cafe", "#2E5BFF"], "¿En qué gasto más?": ["compras", "#8a5cf6"], "¿Qué tengo que pagar?": ["servicios", "#e08a00"],
    "¿Cuánta plata tengo?": ["ahorro", "#1f9d6a"], "¿Cómo cierro el mes?": ["ahorro", "#2E5BFF"], "¿Por qué gasté tanto?": ["compras", "#d9534f"],
    "¿Qué me recomiendas?": ["trabajo", "#1f9d6a"], "¿Tengo fondo de emergencia?": ["seguros", "#0f8b8d"], "¿En cuánto tiempo pago mis deudas?": ["deudas", "#c2410c"], "¿Hay algo raro en mis gastos?": ["otros", "#e08a00"] };
  function prPanorama() {
    var sal = prSaludoHora(), m = cur(), t = totalsOf(m), ing = t.ingReal || t.ingPlan, hoy = new Date(), k = prHoyK(), actual = state.mes === k;
    var sinDatos = !state.ejemplo && !t.ingPlan && !t.ingReal && !t.gasPlan && !t.gasReal && !state.movs.length;
    if (sinDatos) return { html: "<p>" + sal.hola + ". Soy Finti.</p><p>Todavía no tengo tus números. Cuéntame cuánto te entra al mes y en qué se te va la plata, y desde ahí te digo cómo vas, qué tienes pendiente y qué te conviene.</p><p>¿En qué te puedo ayudar hoy?</p>",
      chips: ["¿Cuánto puedo gastar hoy?", "¿En qué gasto más?", "¿Qué tengo que pagar?", "¿Cuánta plata tengo?"] };
    PR.ctx = { intent: "resumen", per: prPeriodoBase() };
    var p = puntaje(t), u = actual ? prCierreUno() : { actual: false, centro: t.saldo }, dv = prDesvios(t), c = prColchon(), colMeses = c.nec ? c.tiene / c.nec : 0;
    var pend = [], bien = [], ojo = [], calc = [], chips = [];
    // 1. Lo pendiente: Lo que pide hacer algo hoy
    var pagos = actual ? prPagosPendientes(7) : [];
    pagos.slice(0, 3).forEach(function (x) {
      pend.push(x.dias < 0 ? "<b>" + esc(x.nombre) + "</b> (" + money(x.monto) + ") venció hace " + prDiasTxt(-x.dias) + ". Págalo hoy para no sumar intereses ni recargos."
        : x.dias === 0 ? "<b>" + esc(x.nombre) + "</b> (" + money(x.monto) + ") vence hoy."
        : "<b>" + esc(x.nombre) + "</b> (" + money(x.monto) + ") vence " + (x.dias === 1 ? "mañana" : "en " + x.dias + " días") + ".");
    });
    if (pagos.length > 3) pend.push("Y " + (pagos.length - 3) + " pago" + (pagos.length - 3 === 1 ? "" : "s") + " más esta semana.");
    var nb = 0; try { nb = visibles().length; } catch (e) {}
    if (nb) pend.push("Tienes <b>" + nb + (nb === 1 ? " movimiento" : " movimientos") + " por confirmar</b> de tus bancos. Revísalos para que tus cifras cuadren.");
    var al = []; try { al = calcularAlertas(); } catch (e) {}
    al.slice(0, 2).forEach(function (x) { pend.push(x.t); });
    // 2. Cómo vas: Lo que va bien y lo que hay que vigilar, sin rodeos
    var tasa = ing > 0 ? t.ahorro / ing : 0;
    if (ing > 0) {
      if (tasa >= 0.2) bien.push("Ahorras el <b>" + prPct(tasa) + "</b> de lo que entra. Estás por encima del 20 % que se recomienda.");
      else if (tasa >= 0.1) bien.push("Ahorras el <b>" + prPct(tasa) + "</b> de lo que entra. Vas bien; el siguiente escalón es el 20 %.");
      else if (tasa >= 0) ojo.push("Estás ahorrando el <b>" + prPct(Math.max(0, tasa)) + "</b> de lo que entra. Lo sano es al menos el 10 %: Empecemos por ahí.");
    }
    if (u.actual && u.centro < 0) {
      var quedan = Math.max(1, dim(hoy.getFullYear(), hoy.getMonth() + 1) - hoy.getDate());
      ojo.unshift("A este ritmo te faltarían unos <b>" + prMil(u.centro) + "</b> al cierre del mes. Todavía estás a tiempo, pero hay que ajustar desde hoy: Unos " + money(Math.ceil(-u.centro / quedan / 1000) * 1000) + " menos al día.");
    } else if (u.actual) {
      (u.rojo >= 0.15 ? ojo : bien).push(u.rojo >= 0.15 ? "Cierras con unos " + prMil(u.centro) + " a favor, pero hay un " + Math.round(u.rojo * 100) + " % de riesgo de terminar en rojo. Un ajuste pequeño en gustos lo evita."
        : "Si sigues así, cierras el mes con unos <b>" + prMil(u.centro) + "</b> a favor.");
    }
    dv.slice(0, 2).forEach(function (x) { ojo.push("<b>" + esc(cap(prCatNombre(x.id))) + "</b> va " + money(x.ex) + " por encima de lo planeado. Vale la pena frenar ahí este mes."); });
    if (!dv.length && Object.keys(t.byCat).some(function (id) { return t.byCat[id].plan > 0; })) bien.push("Todas tus categorías van dentro de lo planeado.");
    if (actual && hoy.getDate() >= 5) {
      var ya = prMovsHasta(k, hoy.getDate()), antes = prMovsHasta(addMonths(k, -1), hoy.getDate());
      if (antes > 0 && ya > 0) {
        var dif = ya / antes - 1;
        if (dif <= -0.05) bien.push("Llevas " + money(antes - ya) + " menos en gastos que el mes pasado a esta altura.");
        else if (dif >= 0.15) ojo.push("Llevas " + money(ya - antes) + " más en gastos que el mes pasado a esta altura (" + prPct(dif) + ").");
      }
    }
    if (c.nec > 0) {
      if (colMeses >= 3) bien.push("Tu colchón para imprevistos cubre unos " + (Math.round(colMeses * 10) / 10 + "").replace(".", ",") + " meses de gastos necesarios.");
      else if (colMeses < 1) ojo.push("Tu colchón para imprevistos no alcanza a cubrir un mes de gastos necesarios. Es lo primero que conviene armar.");
    }
    var caras = state.deudas.filter(function (d) { return d.saldo > 0 && d.tasa >= 25; }).sort(function (a, b) { return b.tasa - a.tasa; });
    if (caras.length) ojo.push("<b>" + esc(caras[0].nombre || "Una deuda") + "</b> te cobra " + String(caras[0].tasa).replace(".", ",") + " % E. A. Abonarle es la inversión que más te rinde.");
    var cuotas = t.byCat.deudas ? t.byCat.deudas.real : 0;
    if (ing > 0 && cuotas > 0) (cuotas / ing <= 0.2 ? bien : ojo).push("Tus cuotas de deudas son el " + prPct(cuotas / ing) + " de lo que entra" + (cuotas / ing <= 0.2 ? ", un nivel sano." : ". Lo sano es no pasar del 20 %."));
    // 3. Un solo consejo, el que más mueve la aguja
    var consejo = u.actual && u.centro < 0 ? "Esta semana deja los gustos en pausa y revisa " + (dv.length ? esc(prCatNombre(dv[0].id)) : "los gastos pequeños") + ". Con eso cierras sin deudas nuevas."
      : pagos.some(function (x) { return x.dias < 0; }) ? "Antes que cualquier otra cosa, ponte al día con lo vencido. Lo demás puede esperar."
      : dv.length ? "Lo que más mueve la aguja es " + esc(prCatNombre(dv[0].id)) + ". Si es algo que valoras, súbele el plan; si no, ahí está el ajuste."
      : caras.length ? "Cada peso extra que tengas, abónalo a " + esc(caras[0].nombre || "esa deuda") + ". Ninguna inversión segura te rinde tanto."
      : c.nec > 0 && colMeses < 3 ? "Aparta " + money(Math.max(10000, redondeoMil(Math.max(0, c.nec * 3 - c.tiene) / 6))) + " al mes para tu colchón y en seis meses tienes tres meses cubiertos."
      : tasa >= 0.2 ? "Vas muy bien. El siguiente paso es poner a rendir lo que ahorras; pregúntame si te conviene invertir."
      : "Sigue anotando lo que gastas. Entre más anotes, mejor te puedo orientar.";
    // Las cifras de arriba, como en una pantalla de finanzas
    var dato = function (nom, val, sub, tono) { return '<div class="pr-dato' + (tono ? " " + tono : "") + '"><small>' + nom + "</small><b>" + val + "</b>" + (sub ? "<span>" + sub + "</span>" : "") + "</div>"; };
    var datos = dato("Entró", money(t.ingReal), t.ingPlan > t.ingReal ? "de " + money(t.ingPlan) : "") + dato("Gastaste", money(t.gasReal), t.gasPlan ? "de " + money(t.gasPlan) : "")
      + (u.actual ? dato("Cierre estimado", (u.centro < 0 ? "−" : "+") + prMil(u.centro), u.centro < 0 ? "Por debajo" : "A favor", u.centro < 0 ? "baja" : "sube") : dato("Saldo del mes", money(t.saldo), "", t.saldo < 0 ? "baja" : "sube"))
      + dato("Ahorro", ing > 0 ? prPct(Math.max(0, tasa)) : "Sin datos", ing > 0 ? money(Math.max(0, t.ahorro)) : "", tasa >= 0.1 ? "sube" : ing > 0 ? "baja" : "");
    var lista = function (tit, cls, l) { return l.length ? '<p class="pr-pano-t">' + tit + '</p><ul class="pr-lista pr-pano-l ' + cls + '">' + l.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" : ""; };
    var apertura = sal.madrugada ? " Es tarde, así que voy al grano." : "";
    var mes = state.mes === nowKey() ? "este mes" : "en " + esc(monthLabel(state.mes).toLowerCase()), estado = u.actual && u.centro < 0 ? "por ahora, pero el cierre del mes pide atención" : "(" + esc(p.label.toLowerCase()) + ")";
    var h = "<p>" + sal.hola + "." + apertura + " Así va tu plata " + mes + ": Salud financiera de <b>" + p.score + " de 100</b> " + estado + ".</p>"
      + lista("Lo pendiente", "pend", pend)
      + '<div class="pr-pano" role="group" aria-label="Tus cifras del mes">' + datos + "</div>"
      + lista("Va bien", "bien", bien.slice(0, 3)) + lista("Ojo con esto", "ojo", ojo.slice(0, 3))
      + '<p class="pr-consejo"><b>Mi consejo:</b> ' + consejo + "</p>";
    calc.push("Salud financiera: Hasta 35 puntos por tu tasa de ahorro (el máximo, desde el 20 %), 30 por las categorías que van dentro del plan, 15 si el mes va con saldo a favor y 20 si tus cuotas de deudas no pasan del 20 % de lo que entra.");
    if (u.actual) calc.push("El cierre estimado proyecta tu ritmo de gasto a los días que faltan, más los pagos fijos y el ahorro que aún no salen. Es la misma cifra de Análisis.");
    calc.push("Lo pendiente sale de tus cuentas por pagar de los próximos 7 días, lo que llegó de tus bancos sin confirmar y las alertas de gastos raros. Todo se calcula en tu teléfono.");
    h += prCalc(calc) + prAviso() + '<p class="pr-ayuda">¿En qué te puedo ayudar hoy?</p>';
    if (u.actual && u.centro < 0) chips.push("¿Cómo cierro el mes?");
    if (dv.length) chips.push("¿Por qué gasté tanto?");
    if (pagos.length) chips.push("¿Qué tengo que pagar?");
    if (al.length) chips.push("¿Hay algo raro en mis gastos?");
    if (caras.length) chips.push("¿En cuánto tiempo pago mis deudas?");
    if (c.nec > 0 && colMeses < 3) chips.push("¿Tengo fondo de emergencia?");
    ["¿Cuánto puedo gastar hoy?", "¿Qué me recomiendas?", "¿En qué gasto más?", "¿Cuánta plata tengo?"].forEach(function (x) { if (chips.indexOf(x) < 0) chips.push(x); });
    return { html: h, chips: chips.slice(0, 4) };
  }
  function prDiasTxt(n) { return n === 1 ? "1 día" : n + " días"; }

  // Para medir la batería de frases (pruebas/navegador/preguntale-frases.js): La respuesta completa, sin pasar por la
  // pantalla, y una conversación nueva. No envía nada.
  window.FinPreguntas.responder = function (t) { var r = prResponder(String(t || "").slice(0, 400)); return { html: r.html || "", chips: r.chips || [], intent: PR.ultIntent || "", noEntendi: !!r.noEntendi }; };
  window.FinPreguntas.reiniciar = function () { PR.ctx = null; PR.espera = null; PR.ultima = null; PR.compra = null; PR.pagosVistos = null; };
