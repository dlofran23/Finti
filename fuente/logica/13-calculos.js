  // ===================== Cálculos =====================
  function totalsOf(m) {
    var t = { ingPlan: 0, ingReal: 0, gasPlan: 0, gasReal: 0, byCat: {}, byGroup: { nec: 0, gus: 0, aho: 0 } };
    m.ingresos.forEach(function (r) { t.ingPlan += r.plan; t.ingReal += r.real; });
    m.gastos.forEach(function (r) {
      t.gasPlan += r.plan; t.gasReal += r.real;
      var c = t.byCat[r.cat] || (t.byCat[r.cat] = { plan: 0, real: 0 });
      c.plan += r.plan; c.real += r.real;
      t.byGroup[(catById(r.cat) || { group: "gus" }).group] += r.real;
    });
    t.saldo = t.ingReal - t.gasReal;
    t.ahorro = t.byGroup.aho + Math.max(t.saldo, 0);
    return t;
  }
  function prevKey() {
    var ks = monthKeys(), i = ks.indexOf(state.mes);
    return i > 0 ? ks[i - 1] : null;
  }

  // Tu presupuesto: cuánto de lo que entra ya tiene destino y cómo se reparte (necesidades, gustos, ahorro y sin asignar).
  var PP_GRUPOS = [["nec", "Necesidades", "#7c5cff"], ["gus", "Gustos", "#ff5c9a"], ["aho", "Ahorro", "#ffc53d"]];
  function renderPpResumen(t) {
    if (!$("pp-resumen")) return;
    var libre = t.ingPlan - t.gasPlan, k, v, frase, est;
    if (!(t.ingPlan > 0) && !(t.gasPlan > 0)) { k = "Tu plan del mes"; v = "Empecemos"; est = "nada"; frase = "Anota lo que te entra y lo que planeas gastar, y aquí ves cómo se reparte."; }
    else if (libre >= 1000) { k = "Sin asignar"; v = money(libre); est = "libre"; frase = "Es plata que entra y todavía no tiene destino. Puedes mandarla al ahorro, a una meta o a abonar una deuda."; }
    else if (libre > -1000) { k = "Tu plan del mes"; v = "Todo tiene destino"; est = "justo"; frase = "Cada peso que entra ya tiene un plan."; }
    else { k = "Falta por cubrir"; v = money(-libre); est = "falta"; frase = "Planeas gastar más de lo que entra. Bajemos algún gasto o sumemos un ingreso."; }
    $("pp-k").textContent = k; $("pp-v").textContent = v; $("pp-frase").textContent = frase; $("pp-resumen").dataset.estado = est;
    $("pp-entra").textContent = money(t.ingPlan); $("pp-plan").textContent = money(t.gasPlan); $("pp-real").textContent = money(t.gasReal);
    var plan = { nec: 0, gus: 0, aho: 0 };
    cur().gastos.forEach(function (r) { plan[(catById(r.cat) || { group: "gus" }).group] += r.plan; });
    var base = Math.max(t.ingPlan, t.gasPlan), partes = PP_GRUPOS.map(function (g) { return [g[1], plan[g[0]], g[2]]; });
    if (libre >= 1000) partes.push(["Sin asignar", libre, ""]);
    partes = partes.filter(function (x) { return x[1] > 0; });
    $("pp-reparto").hidden = $("pp-ley").hidden = !(base > 0);
    if (!(base > 0)) return;
    var pc = function (x) { return Math.round(x / base * 100) + " %"; };
    $("pp-reparto").innerHTML = partes.map(function (x) { return '<i' + (x[2] ? ' style="--c:' + x[2] + ";width:" : ' class="libre" style="width:') + (x[1] / base * 100).toFixed(2) + '%"></i>'; }).join("");
    $("pp-reparto").setAttribute("aria-label", partes.map(function (x) { return x[0] + ": " + pc(x[1]); }).join(", ") + (t.ingPlan > 0 ? " de lo que entra" : ""));
    $("pp-ley").innerHTML = partes.map(function (x) { return '<li' + (x[2] ? ' style="--c:' + x[2] + '"' : ' class="libre"') + "><i></i>" + x[0] + " <b>" + pc(x[1]) + "</b></li>"; }).join("");
  }

  function recompute() {
    var t = totalsOf(cur());
    $("ft-ing-plan").textContent = money(t.ingPlan);
    $("ft-ing-real").textContent = money(t.ingReal);
    $("ft-ing-diff").innerHTML = diffHtml(t.ingReal - t.ingPlan);
    $("ft-gas-plan").textContent = money(t.gasPlan);
    $("ft-gas-real").textContent = money(t.gasReal);
    $("ft-gas-diff").innerHTML = diffHtml(t.gasPlan - t.gasReal);
    renderPpResumen(t);

    renderPagos();
    renderHist();
    renderInicio(t);
  }

