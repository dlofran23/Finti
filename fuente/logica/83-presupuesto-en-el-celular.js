  // ===================== Tu presupuesto en el celular: una fila por concepto (24 de diciembre de 2026) =====================
  // En el computador siguen las tablas. En el celular esas tablas eran 5,7 pantallas de formularios abiertos: ahora cada
  // concepto es una fila (ícono, nombre, cuánto queda, real y planeado) agrupada en Necesidades, Gustos y Ahorro, y al
  // tocarla se abre una hoja para editarla. Nada se guarda hasta tocar "Guardar". El estilo decide cuál de las dos se ve.
  function pfEstado(r, gasto) {
    var q = r.plan - r.real, dia = gasto && r.dia > 0 ? " · Día " + r.dia : "";
    if (!(r.plan > 0) && !(r.real > 0)) return { t: "Ponle un monto" + dia, c: "nada" };
    if (!gasto) return q > 0 ? { t: r.real > 0 ? "Faltan " + money(q) : "Por llegar", c: "" } : q < 0 ? { t: r.plan > 0 ? "Entraron " + money(-q) + " más" : "Sin plan", c: "bien" } : { t: "Ya llegó", c: "bien" };
    if (!(r.plan > 0)) return { t: "Sin plan" + dia, c: "nada" };
    var ahorro = (catById(r.cat) || {}).group === "aho";
    if (q < 0) return ahorro ? { t: "Guardaste " + money(-q) + " más" + dia, c: "bien" } : { t: "Te pasaste " + money(-q) + dia, c: "mal" };
    if (q === 0) return { t: "Completo" + dia, c: "bien" };
    return { t: (r.real > 0 ? (ahorro ? "Faltan " : "Quedan ") + money(q) : "Sin empezar") + dia, c: "" };
  }
  function pfFila(r, gasto) {
    var e = pfEstado(r, gasto), uso = r.plan > 0 ? Math.min(1, r.real / r.plan) : 0, color = gasto ? catColor(r.cat) : "#2fbf71";
    var de = r.plan > 0 ? "de " + money(r.plan) : "sin plan";
    return '<button type="button" class="pf-fila" data-pf="' + esc(r.id) + '" data-lista="' + (gasto ? "gastos" : "ingresos") + '" style="--c:' + color + '" aria-label="Editar ' + esc(r.concepto || "Sin nombre") + ": " + money(r.real) + " " + de + ". " + esc(e.t) + '">' +
      (gasto ? catIcon(r.cat) : ingIcon()) +
      '<span class="pf-txt"><b>' + esc(r.concepto || "Sin nombre") + '</b><small class="' + e.c + '">' + esc(e.t) + (gasto && r.auto ? ' <svg class="ic pf-auto" aria-hidden="true"><use href="#i-zap"/></svg>' : "") + "</small></span>" +
      '<span class="pf-num"><b class="cifra">' + money(r.real) + "</b><small>" + de + "</small></span>" +
      '<span class="pf-uso" aria-hidden="true"><i class="' + (e.c === "mal" ? "pasado" : "") + '" style="width:' + (uso * 100).toFixed(1) + '%"></i></span></button>';
  }
  function pfGrupo(titulo, filas, gasto) {
    if (!filas.length) return "";
    var real = 0, plan = 0; filas.forEach(function (r) { real += r.real; plan += r.plan; });
    return '<div class="pf-grupo"><div class="pf-cab"><h3>' + titulo + "</h3><span>" + money(real) + " de " + money(plan) + '</span></div><div class="pf-lista">' +
      filas.map(function (r) { return pfFila(r, gasto); }).join("") + "</div></div>";
  }
  function renderPresupuestoCel() {
    var g = $("pf-gastos"), i = $("pf-ingresos"); if (!g || !i) return;
    var m = cur();
    g.innerHTML = PP_GRUPOS.map(function (x) {
      return pfGrupo(x[1], m.gastos.filter(function (r) { return (catById(r.cat) || { group: "gus" }).group === x[0]; }), true);
    }).join("") || '<p class="empty">Agrega lo que gastas cada mes: El arriendo, el mercado, el transporte.</p>';
    i.innerHTML = pfGrupo("Ingresos", m.ingresos, false) || '<p class="empty">Agrega lo que te entra: El salario, los honorarios, un arriendo.</p>';
  }
  var _recomputePf0 = recompute;
  recompute = function () { _recomputePf0.apply(this, arguments); renderPresupuestoCel(); };

  // --- La hoja para editar o agregar un concepto ---
  var pfAct = null;   // { lista: "gastos" | "ingresos", id: "" si es nuevo }
  function pfAbrir(lista, id) {
    var r = id ? cur()[lista].find(function (x) { return x.id === id; }) : null, gasto = lista === "gastos";
    if (id && !r) return;
    pfAct = { lista: lista, id: id || "" };
    r = r || { concepto: "", plan: 0, real: 0, cat: "otros", dia: 0 };
    $("pf-t").textContent = (id ? "Editar " : "Agregar ") + (gasto ? "gasto" : "ingreso");
    $("pf-nombre").value = r.concepto; $("pf-nombre").placeholder = gasto ? "Ej.: Gimnasio" : "Ej.: Salario";
    $("pf-plan").value = r.plan ? miles(r.plan) : ""; $("pf-real").value = r.real ? miles(r.real) : "";
    $("pf-solo-gasto").hidden = !gasto;
    if (gasto) { $("pf-cat").innerHTML = catOptions(r.cat); $("pf-dia").value = r.dia || ""; $("pf-auto").checked = !!r.auto; }
    $("pf-borrar").hidden = !id; $("pf-err").textContent = "";
    openDlg("dlg-fila", id ? "#pf-t" : "#pf-nombre");
  }
  function pfListo() { renderGastos(); renderIngresos(); changed(); recompute(); }
  $("pf-form").addEventListener("submit", function (e) {
    e.preventDefault(); if (!pfAct) return;
    var gasto = pfAct.lista === "gastos", arr = cur()[pfAct.lista], nombre = $("pf-nombre").value.trim().slice(0, 80);
    if (!nombre) { $("pf-err").textContent = "Ponle un nombre para reconocerlo."; $("pf-nombre").focus(); return; }
    var dia = gasto ? clamp(Math.round(num($("pf-dia").value)), 0, 31) : 0, auto = gasto && $("pf-auto").checked;
    if (auto && !dia) { $("pf-err").textContent = "Pon el día de pago: Ese día se anota solo."; $("pf-dia").focus(); return; }
    var r = pfAct.id ? arr.find(function (x) { return x.id === pfAct.id; }) : null, nuevo = !r;
    if (nuevo) { r = { id: rid(gasto ? "g" : "i") }; arr.push(r); }
    r.concepto = nombre; r.plan = parseMonto($("pf-plan").value); r.real = parseMonto($("pf-real").value);
    if (gasto) { r.cat = $("pf-cat").value; r.dia = dia; if (auto) r.auto = true; else delete r.auto; }
    pfListo(); closeDlg("dlg-fila"); vibrar(8); pfEnfocar(r.id);
    if (!auto || !aplicarAutomaticos()) toast(nuevo ? "<b>" + esc(nombre) + "</b> quedó en tu presupuesto." : "<b>" + esc(nombre) + "</b> quedó guardado.");
  });
  $("pf-borrar").addEventListener("click", function () {
    if (!pfAct || !pfAct.id) return;
    var mes = state.mes, lista = pfAct.lista, arr = cur()[lista], i = arr.findIndex(function (x) { return x.id === pfAct.id; }); if (i < 0) return;
    var r = arr.splice(i, 1)[0];
    pfListo(); closeDlg("dlg-fila"); pfEnfocar("");
    toast("<b>" + esc(r.concepto || "El concepto") + "</b> salió de tu presupuesto.", { action: "Deshacer", ms: 6500, onAction: function () {
      if (!state.meses[mes]) return;
      state.meses[mes][lista].splice(i, 0, r); pfListo();
    } });
  });
  // La lista se vuelve a pintar al guardar: el foco queda en la fila editada (o en "Agregar gasto" si se eliminó)
  function pfEnfocar(id) {
    var el = id && document.querySelector('.pf-fila[data-pf="' + id + '"]') || $("pf-add-gas");
    if (el && el.offsetParent) try { el.focus({ preventScroll: true }); } catch (e) {}
  }
  $("pf-cel").addEventListener("click", function (e) { var b = e.target.closest("[data-pf]"); if (b) pfAbrir(b.dataset.lista, b.dataset.pf); });
  $("pf-add-gas").addEventListener("click", function () { pfAbrir("gastos", ""); });
  $("pf-add-ing").addEventListener("click", function () { pfAbrir("ingresos", ""); });
