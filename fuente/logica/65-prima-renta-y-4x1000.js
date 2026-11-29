  // ===================== Prima, renta y 4x1000 (29 de noviembre de 2026) =====================
  // Tres cuentas que todo el mundo en Colombia se hace y casi nadie sabe hacer:
  // 1. Prima y cesantías: cuánto te pagan, cuándo, y una forma de repartir la prima (con la cuesta de enero).
  // 2. ¿Declaro renta?: los topes en UVT del año gravable, con lo que tienes anotado.
  // 3. 4x1000: cuánto te cuesta al mes y cuánto ahorras con una cuenta exenta.
  // Todo se calcula en el teléfono; lo que escribes aquí no se guarda. Cada año: UVT (resolución de la DIAN, en
  // noviembre o diciembre) y auxilio de transporte (decreto de enero), junto con SMMLV de fuente/logica/54-….
  var COL_UVT = { 2025: 49799, 2026: 52374 }, AUX_TRANSPORTE = 249095;
  function colUvt(ano) { var a = Object.keys(COL_UVT).map(Number).sort(); return COL_UVT[ano] || COL_UVT[a[a.length - 1]]; }
  // Días con meses de 30 (como se liquida en Colombia), contando el primero y el último
  function dias360(a, b) { return (b.getFullYear() - a.getFullYear()) * 360 + (b.getMonth() - a.getMonth()) * 30 + (Math.min(b.getDate(), 30) - Math.min(a.getDate(), 30)) + 1; }
  function colSemestre(hoy) {
    var y = hoy.getFullYear(), primero = hoy.getMonth() < 6;
    return { ini: new Date(y, primero ? 0 : 6, 1), fin: new Date(y, primero ? 5 : 11, 30), paga: primero ? "30 de junio" : "20 de diciembre", nombre: primero ? "de junio" : "de diciembre", id: y + "-" + (primero ? 1 : 2) };
  }
  function calcPrima(salario, ingreso, hoy) {
    hoy = hoy || new Date();
    var y = hoy.getFullYear(), s = colSemestre(hoy), integral = salario >= 13 * SMMLV;
    var aux = salario > 0 && salario <= 2 * SMMLV ? AUX_TRANSPORTE : 0, base = salario + aux;
    var desde = function (ini) { return ingreso && ingreso > ini ? ingreso : ini; };
    var dSem = Math.max(0, Math.min(180, dias360(desde(s.ini), s.fin))), dAno = Math.max(0, Math.min(360, dias360(desde(new Date(y, 0, 1)), new Date(y, 11, 30))));
    if (ingreso && ingreso > s.fin) dSem = 0;
    if (ingreso && ingreso > new Date(y, 11, 30)) dAno = 0;
    var ces = Math.round(base * dAno / 360);
    return { integral: integral, aux: aux, base: base, sem: s, diasSem: dSem, diasAno: dAno, prima: integral ? 0 : Math.round(base * dSem / 360),
      cesantias: integral ? 0 : ces, intereses: integral ? 0 : Math.round(ces * 0.12 * dAno / 360), ano: y };
  }
  // Una forma de repartir la prima: si hay deudas, primero un abono; siempre algo para enero y algo para disfrutar
  function planPrima(p) {
    var deudas = (state.deudas || []).filter(function (d) { return d.saldo > 0; }).sort(function (a, b) { return (b.tasa || 0) - (a.tasa || 0); });
    var mil = function (x) { return Math.round(x / 1000) * 1000; }, l = [];
    if (deudas.length) {
      l.push(["Abona a " + esc(deudas[0].nombre || "tu deuda"), mil(p * 0.4), "cada peso que abonas deja de cobrarte intereses"]);
      l.push(["Aparta para enero", mil(p * 0.3), "matrículas, útiles, SOAT y predial llegan juntos"]);
    } else {
      l.push(["Ahorra o súmalo a una meta", mil(p * 0.4), "es la plata más fácil de ahorrar: No la tenías contada"]);
      l.push(["Aparta para enero", mil(p * 0.3), "matrículas, útiles, SOAT y predial llegan juntos"]);
    }
    l.push(["Disfruta diciembre", p - l[0][1] - l[1][1], "regalos, paseo o lo que quieras, sin culpa"]);
    return l;
  }
  function colFecha(v) { if (!v) return null; var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function pintarPrima() {
    var sal = parseMonto($("col-sal").value), ing = colFecha($("col-ing").value), el = $("col-prima-res");
    if (!sal) { el.innerHTML = '<p class="pr-nota">Escribe tu salario y te digo cuánto te llega.</p>'; return; }
    var r = calcPrima(sal, ing);
    if (r.integral) { el.innerHTML = "<p>Con un salario de " + money(sal) + " lo normal es el salario integral: La prima y las cesantías ya vienen incluidas en tu pago de cada mes.</p>"; return; }
    var h = '<div class="ind-cifra col-prima"><span>Tu prima ' + r.sem.nombre + "</span><b>" + money(r.prima) + "</b><small>Te la deben pagar a más tardar el " + r.sem.paga + (r.diasSem < 180 ? " (por " + r.diasSem + " días trabajados)" : "") + ".</small></div>" +
      '<table class="ind-tabla"><tr><td>Cesantías de ' + r.ano + " (van a tu fondo antes del 14 de febrero)</td><td>" + money(r.cesantias) + "</td></tr>" +
      "<tr><td>Intereses de cesantías (a tu bolsillo antes del 31 de enero)</td><td>" + money(r.intereses) + "</td></tr></table>";
    if (r.prima > 0) {
      h += '<h3 class="col-sub">¿Qué hacer con la prima?</h3><p class="hint">Una idea para repartirla:</p><ul class="col-plan">' +
        planPrima(r.prima).map(function (x) { return "<li><b>" + money(x[1]) + "</b><span>" + x[0] + ": " + cap(x[2]) + ".</span></li>"; }).join("") + "</ul>";
    }
    h += '<p class="pr-nota">Cálculo de referencia con el salario mínimo de ' + SMMLV_ANO + " (" + money(SMMLV) + ")" + (r.aux ? " y el auxilio de transporte (" + money(r.aux) + "), que cuenta porque ganas hasta dos salarios mínimos" : "") + ". Si tu sueldo cambia mes a mes, se usa el promedio.</p>";
    el.innerHTML = h;
  }
  // ¿Declaro renta? Año gravable: de julio en adelante, el que va corriendo; antes, el anterior (el que se declara ese año)
  function colAnoRenta(hoy) { hoy = hoy || new Date(); return hoy.getMonth() >= 6 ? hoy.getFullYear() : hoy.getFullYear() - 1; }
  function topesRenta(ano) {
    var u = colUvt(ano);
    return { uvt: u, ingresos: 1400 * u, patrimonio: 4500 * u, tarjeta: 1400 * u, compras: 1400 * u, consignaciones: 1400 * u };
  }
  function calcRenta(d, ano) {
    var t = topesRenta(ano), l = [
      ["ingresos", "Lo que te entró", d.ingresos >= t.ingresos, t.ingresos, d.ingresos],
      ["patrimonio", "Lo que tienes", d.patrimonio > t.patrimonio, t.patrimonio, d.patrimonio],
      ["tarjeta", "Compras con tarjeta de crédito", d.tarjeta > t.tarjeta, t.tarjeta, d.tarjeta],
      ["compras", "Todas tus compras", d.compras > t.compras, t.compras, d.compras],
      ["consignaciones", "Consignaciones y depósitos", d.consignaciones > t.consignaciones, t.consignaciones, d.consignaciones]];
    return { topes: t, lista: l, debe: l.some(function (x) { return x[2]; }) };
  }
  function colIngresosAno(ano) {
    return monthKeys().filter(function (k) { return k.indexOf(ano + "-") === 0; }).reduce(function (a, k) { return a + totalsOf(state.meses[k]).ingReal; }, 0);
  }
  function colGastosAno(ano) {
    return monthKeys().filter(function (k) { return k.indexOf(ano + "-") === 0; }).reduce(function (a, k) { return a + totalsOf(state.meses[k]).gasReal; }, 0);
  }
  function pintarRenta() {
    var ano = colAnoRenta(), v = function (id) { return parseMonto($(id).value); };
    var r = calcRenta({ ingresos: v("col-r-ing"), patrimonio: v("col-r-pat"), tarjeta: v("col-r-tc"), compras: v("col-r-com"), consignaciones: v("col-r-con") }, ano);
    var h = '<div class="ind-cifra"><span>Por lo de ' + ano + "</span><b>" + (r.debe ? "Sí te toca declarar" : "Por ahora no te toca") + "</b><small>" +
      (r.debe ? "Basta con pasar uno de los topes. Se declara entre agosto y octubre de " + (ano + 1) + ", según los dos últimos números de tu cédula." : "Ninguna de tus cifras pasa los topes. Si algo cambia antes del 31 de diciembre, vuelve a mirar.") + "</small></div>" +
      '<table class="ind-tabla col-topes">' + r.lista.map(function (x) {
        return '<tr class="' + (x[2] ? "pasa" : "") + '"><td>' + x[1] + "<small>Tope: " + money(x[3]) + "</small></td><td>" + (x[2] ? "Pasa el tope" : x[4] ? "Faltan " + money(Math.max(0, x[3] - x[4])) : "") + "</td></tr>";
      }).join("") + "</table>" +
      '<p class="pr-nota">Topes de la DIAN para el año ' + ano + ": 1.400 y 4.500 UVT, con la UVT en " + money(r.topes.uvt) + ". Declarar no siempre significa pagar: Muchas personas declaran y les sale en cero. Si tienes dudas, consulta a un contador o en dian.gov.co.</p>";
    $("col-renta-res").innerHTML = h;
  }
  function calcGmf(mov, exenta, ano) {
    var tope = 350 * colUvt(ano), sin = Math.round(mov * 0.004), con = Math.round(Math.max(0, mov - tope) * 0.004);
    return { tope: tope, sinExencion: sin, conExencion: con, ahorroAno: (sin - con) * 12, pagas: exenta ? con : sin };
  }
  function pintarGmf() {
    var mov = parseMonto($("col-g-mov").value), ex = $("col-g-ex").checked, el = $("col-gmf-res");
    if (!mov) { el.innerHTML = '<p class="pr-nota">Escribe cuánto sale de tus cuentas al mes (pagos, transferencias, retiros).</p>'; return; }
    var r = calcGmf(mov, ex, new Date().getFullYear());
    var h = '<div class="ind-cifra"><span>Pagas de 4x1000</span><b>' + money(r.pagas) + " al mes</b><small>" + money(r.pagas * 12) + " al año.</small></div>";
    if (!ex && r.ahorroAno > 0) h += "<p>Puedes marcar <b>una</b> cuenta de ahorros como exenta: No pagas 4x1000 por lo que muevas en ella hasta " + money(r.tope) + " al mes. Te ahorrarías <b>" + money(r.ahorroAno) + "</b> al año. Se pide en tu banco o en la app del banco, y es gratis.</p>";
    else if (ex && r.conExencion > 0) h += "<p>Tu cuenta exenta te cubre hasta " + money(r.tope) + " al mes; pagas solo por lo que pasa de ahí.</p>";
    else if (ex) h += "<p>¡Bien! Con tu cuenta exenta no pagas 4x1000 por lo que mueves al mes.</p>";
    h += '<p class="pr-nota">Las billeteras como Nequi y Daviplata no cobran 4x1000 en sus depósitos de bajo monto. Una sola cuenta exenta por persona en todo el sistema.</p>';
    el.innerHTML = h;
  }
  function colMonto(id, v) { $(id).value = v > 0 ? "$ " + fmtMiles(Math.round(v / 1000) * 1000) : ""; }
  function abrirCol(tab) {
    $("menu-mas").hidden = true;
    var t = totalsOf(cur()), ano = colAnoRenta();
    if (!$("col-sal").value) colMonto("col-sal", t.ingPlan || t.ingReal);
    if (!$("col-r-ing").value) colMonto("col-r-ing", colIngresosAno(ano));
    if (!$("col-r-com").value) colMonto("col-r-com", colGastosAno(ano));
    if (!$("col-g-mov").value) colMonto("col-g-mov", t.gasReal || t.gasPlan);
    $("col-renta-hint").textContent = "Para lo que ganaste en " + ano + " (se declara en " + (ano + 1) + "). Te llené lo que tengo anotado de ese año; corrígelo si te falta algo.";
    pintarPrima(); pintarRenta(); pintarGmf(); colTab(tab || "prima");
    openDlg("dlg-col", "#col-tabs [aria-selected=true]");
  }
  function colTab(t) {
    [].forEach.call(document.querySelectorAll("#col-tabs [data-tab]"), function (b) { b.setAttribute("aria-selected", b.dataset.tab === t ? "true" : "false"); });
    [].forEach.call(document.querySelectorAll("#dlg-col [data-panel]"), function (p) { p.hidden = p.dataset.panel !== t; });
  }
  $("col-tabs").addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (b) colTab(b.dataset.tab); });
  [["col-sal", pintarPrima], ["col-r-ing", pintarRenta], ["col-r-pat", pintarRenta], ["col-r-tc", pintarRenta], ["col-r-com", pintarRenta], ["col-r-con", pintarRenta], ["col-g-mov", pintarGmf]].forEach(function (x) {
    $(x[0]).addEventListener("input", function () { var v = parseMonto(this.value); this.value = v ? "$ " + fmtMiles(v) : ""; x[1](); });
  });
  $("col-ing").addEventListener("change", pintarPrima);
  $("col-g-ex").addEventListener("change", pintarGmf);
  $("btn-col-menu").addEventListener("click", function () { abrirCol(); });

  // Aviso en Inicio en temporada de prima (del 15 de noviembre al 20 de diciembre y en junio). Se cierra para esa temporada.
  var PRIMA_AVISO_KEY = "finti-aviso-prima";
  function temporadaPrima(hoy) { var m = hoy.getMonth(), d = hoy.getDate(); return (m === 10 && d >= 15) || (m === 11 && d <= 20) || m === 5; }
  function pintarAvisoPrima() {
    var el = $("nudge-prima"), hoy = new Date(), s = colSemestre(hoy), visto = "";
    try { visto = localStorage.getItem(PRIMA_AVISO_KEY) || ""; } catch (e) {}
    el.hidden = !(temporadaPrima(hoy) && visto !== s.id && totalsOf(cur()).ingPlan > 0);
    if (!el.hidden) { $("nudge-prima-t").textContent = "Se viene la prima " + s.nombre; }
  }
  $("nudge-prima-si").addEventListener("click", function () { abrirCol("prima"); });
  $("nudge-prima-x").addEventListener("click", function () { try { localStorage.setItem(PRIMA_AVISO_KEY, colSemestre(new Date()).id); } catch (e) {} $("nudge-prima").hidden = true; });
  var _renderAllCol = renderAll;
  renderAll = function () { _renderAllCol.apply(this, arguments); pintarAvisoPrima(); };
  pintarAvisoPrima();

  // Pregúntale: "¿cuánto me dan de prima?", "¿debo declarar renta?", "¿cuánto pago de 4x1000?"
  function colBoton(tab, txt) { return '<p><button type="button" class="pr-chip" data-pr-col="' + tab + '">' + txt + "</button></p>"; }
  PR_R.prima = function (q) {
    PR.ctx = null;
    var sal = q.monto >= 100000 ? q.monto : totalsOf(cur()).ingPlan;
    if (!(sal > 0)) { PR.espera = { tipo: "monto", intent: "prima" }; return { html: "<p>Te la calculo. ¿Cuánto es tu salario al mes?</p>", chips: [] }; }
    var r = calcPrima(sal, null);
    if (r.integral) return { html: "<p>Con un salario de " + money(sal) + " lo normal es el salario integral, que ya incluye la prima y las cesantías en tu pago de cada mes.</p>", chips: [] };
    var p = planPrima(r.prima);
    return { html: "<p>Con un salario de " + money(sal) + ", tu prima " + r.sem.nombre + " es de unos <b>" + money(r.prima) + "</b> y te la deben pagar a más tardar el " + r.sem.paga + ".</p>" +
      "<p>Tus cesantías del año van en " + money(r.cesantias) + " (a tu fondo antes del 14 de febrero) y los intereses, " + money(r.intereses) + " (a tu bolsillo antes del 31 de enero).</p>" +
      "<p>Una idea: " + cap(p.map(function (x) { return x[0].toLowerCase() + " " + money(x[1]); }).join(", ").replace(/, ([^,]*)$/, " y $1")) + ".</p>" + colBoton("prima", "Ver el cálculo completo"),
      chips: ["¿Debo declarar renta?", "¿Cuánto pago de 4x1000?"] };
  };
  PR_R.renta = function () {
    PR.ctx = null;
    var ano = colAnoRenta(), t = topesRenta(ano), ing = colIngresosAno(ano);
    return { html: "<p>Por lo de " + ano + " te toca declarar renta si pasas <b>uno</b> de estos topes: Te entraron " + money(t.ingresos) + " o más en el año, tienes más de " + money(t.patrimonio) +
      " en bienes, o compraste, consignaste o pagaste con tarjeta de crédito más de " + money(t.compras) + ".</p>" +
      (ing > 0 ? "<p>En lo que tengo anotado de " + ano + " te han entrado " + money(ing) + (ing >= t.ingresos ? ": Ya pasaste el tope de ingresos." : ": Te faltan " + money(t.ingresos - ing) + " para el tope de ingresos.") + "</p>" : "") +
      colBoton("renta", "Revisar mis cifras"), chips: ["¿Cuánto me dan de prima?", "¿Cuánto pago de 4x1000?"] };
  };
  PR_R.gmf = function (q) {
    PR.ctx = null;
    var mov = q.monto >= 10000 ? q.monto : totalsOf(cur()).gasReal, r = calcGmf(mov, false, new Date().getFullYear());
    if (!(mov > 0)) return { html: "<p>El 4x1000 es $ 4 por cada $ 1.000 que sacas o transfieres. Con una cuenta exenta no lo pagas hasta " + money(r.tope) + " al mes.</p>" + colBoton("gmf", "Calcular el mío"), chips: [] };
    return { html: "<p>Por " + money(mov) + " que salen de tus cuentas pagas unos <b>" + money(r.sinExencion) + "</b> de 4x1000 al mes (" + money(r.sinExencion * 12) + " al año).</p>" +
      (r.ahorroAno > 0 ? "<p>Si marcas una cuenta de ahorros como exenta, te ahorras " + money(r.ahorroAno) + " al año. Se pide gratis en tu banco.</p>" : "") + colBoton("gmf", "Ver el cálculo"), chips: ["¿Debo declarar renta?"] };
  };
  PR_INT.splice(1, 0,
    ["prima", /(?:cuanto|cuando|que hago con|en que gasto|como gasto|calcula|calcular|calculame|como calculo) (?:me (?:dan|pagan|toca|llega|sale) (?:de )?|es |sale |pagan |llega |liquidan )?(?:la |mi )?(?:prima|cesantias)\b|\b(?:prima de (?:servicios|diciembre|junio|navidad|mitad de ano)|intereses (?:de|a las) cesantias|liquidar? (?:la |mi )?prima)\b/],
    ["renta", /(?:debo|tengo que|me toca|necesito|estoy obligad[oa] a|deberia) declarar(?: la)? renta|declaro renta|declaracion de renta|topes? (?:de|para) (?:la )?(?:renta|declarar)|quien(?:es)? declara/],
    ["gmf", /\b4 ?x ?1000\b|\b4 ?por ?mil\b|cuatro por mil|gravamen a los movimientos|cuenta exenta/]
  );
  PR_EJ.push("¿Cuánto me dan de prima?", "¿Debo declarar renta?");
  $("pr-log").addEventListener("click", function (e) { var b = e.target.closest("[data-pr-col]"); if (b) abrirCol(b.dataset.prCol); });
