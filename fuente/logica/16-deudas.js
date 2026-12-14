  // ===================== Deudas =====================
  // La simulación vive en 00-calculos-financieros.js (FinCalc.simularDeudas), probada en pruebas/calculos.test.mjs.
  function simulate(debts, extra, method, rollover) { return FinCalc.simularDeudas(debts, extra, method, rollover); }

  function renderDeudas() {
    var body = $("deudas-body");
    if (!hasPremium()) { body.innerHTML = lockCard("Anota tus tarjetas y créditos, y te mostramos en qué orden pagarlos, cuántos intereses te ahorras y en qué mes quedas libre de deudas."); return; }
    var rows = state.deudas.map(function (d) {
      return '<tr data-id="' + esc(d.id) + '"><td class="c-concept" data-label="Deuda"><input class="concept" data-f="nombre" value="' + esc(d.nombre) + '" aria-label="Deuda"></td>' +
        '<td class="num" data-label="Saldo">' + moneyInput("deu-s-" + esc(d.id), "saldo", d.saldo, "Saldo") + "</td>" +
 '<td class="num" data-label="Tasa E. A. %"><input class="day-input" data-f="tasa" type="number" inputmode="decimal" step="0.1" min="0" value="' + d.tasa + '" aria-label="Tasa efectiva anual" style="width:70px"></td>' +
        '<td class="num" data-label="Cuota mínima">' + moneyInput("deu-c-" + esc(d.id), "cuota", d.cuota, "Cuota mínima") + '</td><td class="c-del">' + delBtn(d.nombre) + "</td></tr>";
    }).join("");
    body.innerHTML =
      '<div class="table-scroll"><table class="rows"><thead><tr><th>Deuda</th><th class="num">Saldo</th><th class="num">Tasa E. A. %</th><th class="num">Cuota mínima</th><th aria-label="Eliminar"></th></tr></thead><tbody id="tb-deu">' +
      (rows || '<tr><td colspan="5" class="empty">Agrega tus tarjetas de crédito y préstamos.</td></tr>') + "</tbody></table></div>" +
      '<button class="add-btn" type="button" id="add-deuda">+ Agregar deuda</button>' +
      '<div class="debt-extra"><label>Pago extra al mes<input class="field" id="f-extra" type="number" inputmode="numeric" step="10000" min="0" value="' + state.deudaExtra + '"></label>' +
      '<div class="seg" role="group" aria-label="Método"><button type="button" data-metodo="avalancha" aria-pressed="' + (state.deudaMetodo === "avalancha") + '">Avalancha</button><button type="button" data-metodo="bola" aria-pressed="' + (state.deudaMetodo === "bola") + '">Bola de nieve</button></div></div>' +
      '<p class="hint">' + (state.deudaMetodo === "avalancha" ? "Avalancha: Primero la deuda con la tasa más alta. Es la que menos intereses te cobra en total." : "Bola de nieve: Primero la deuda más pequeña. Te da victorias rápidas que motivan a seguir.") +
      " Cuando terminas una deuda, su cuota pasa a la siguiente.</p>" +
      '<div id="deu-res"></div>' +
      '<details class="deu-conv"><summary>Convertir una tasa</summary>' +
      '<p class="hint">Los bancos dan la tasa de distintas formas. Escríbela como te la dieron y mira las tres equivalentes; en el plan va la efectiva anual (E. A.).</p>' +
      '<div class="debt-extra"><label>Tasa %<input class="field" id="conv-v" type="number" inputmode="decimal" step="0.01" min="0" placeholder="2,1"></label>' +
      '<label>Como te la dieron<select class="field" id="conv-t"><option value="mv">Mensual (M. V.)</option><option value="nmv">Nominal anual (N. M. V.)</option><option value="ea">Efectiva anual (E. A.)</option></select></label></div>' +
      '<div id="conv-res" aria-live="polite"></div></details>';
    renderDebtResults();
  }
  function renderDebtResults() {
    var box = $("deu-res"); if (!box) return;
    var valid = state.deudas.filter(function (d) { return d.saldo > 0; });
    if (!valid.length) { box.innerHTML = ""; return; }
    var plan = simulate(valid, state.deudaExtra, state.deudaMetodo, true);
    var minOnly = simulate(valid, 0, state.deudaMetodo, false);
    var warn = valid.filter(function (d) { return d.cuota <= d.saldo * FinCalc.mensualDeEA(d.tasa); });
    var html = warn.length ? '<p class="warn-box">La cuota de ' + warn.map(function (d) { return "<b>" + esc(d.nombre) + "</b>"; }).join(", ") + " no alcanza a cubrir los intereses del mes: Así la deuda no baja. Revisa la cuota o súmale un pago extra.</p>" : "";
    if (!plan.ok) { box.innerHTML = html + '<p class="warn-box">Con estos pagos, las deudas no terminan de pagarse en 50 años. Aumenta el pago extra o las cuotas.</p>'; return; }
    var fin = addMonths(nowKey(), plan.months);
    var ahorroInt = minOnly.ok ? minOnly.interest - plan.interest : null;
    html += '<div class="results">' +
      '<div class="result"><span class="label">Libre de deudas en</span><span class="value">' + plan.months + (plan.months === 1 ? " mes" : " meses") + '</span><span class="sub">' + esc(monthLabel(fin)) + "</span></div>" +
      '<div class="result"><span class="label">Intereses totales</span><span class="value">' + money(plan.interest) + '</span><span class="sub">con este plan</span></div>' +
      '<div class="result"><span class="label">Frente a pagar solo mínimos</span><span class="value">' + (minOnly.ok ? money(Math.max(ahorroInt, 0)) : "—") + '</span><span class="sub">' +
      (minOnly.ok ? "menos intereses y " + Math.max(minOnly.months - plan.months, 0) + " meses antes" : "solo con mínimos no terminarías") + "</span></div></div>" +
      '<ol class="order">' + plan.order.map(function (d) { return "<li>" + esc(d.nombre || "Deuda") + " <span>· pagada en " + esc(monthLabel(addMonths(nowKey(), d.paid)).toLowerCase()) + "</span></li>"; }).join("") + "</ol>";
    var abiertos = {}; [].forEach.call(box.querySelectorAll("details[data-mes][open]"), function (x) { abiertos[x.dataset.mes] = 1; });
    html += valid.map(function (d) { return mesAMes(d, abiertos[d.id]); }).join("");
    box.innerHTML = html;
  }
  // Mes a mes de una deuda pagando solo su cuota (sin el extra ni el plan): Cuánto va a intereses y cuánto baja el saldo.
  function mesAMes(d, abierto) {
    var t = FinCalc.tablaPorCuota(d.saldo, d.tasa, d.cuota, 600), nombre = esc(d.nombre || "Deuda");
    var h = '<details class="deu-mes" data-mes="' + esc(d.id) + '"' + (abierto ? " open" : "") + "><summary>Mes a mes de " + nombre + " con su cuota</summary>";
    if (t.nunca) return h + '<p class="hint">Con una cuota de ' + money(d.cuota) + " la deuda no baja: Los intereses del mes son de " + money(d.saldo * FinCalc.mensualDeEA(d.tasa)) + ".</p></details>";
    if (!t.meses) return h + '<p class="hint">Con una cuota de ' + money(d.cuota) + " la deuda tardaría más de 50 años.</p></details>";
    var filas = t.filas.length > 13 ? t.filas.slice(0, 12).concat([null, t.filas[t.filas.length - 1]]) : t.filas;
    h += '<p class="hint">Con ' + money(d.cuota) + " al mes terminas en " + t.meses + (t.meses === 1 ? " mes" : " meses") + " y pagas " + money(t.interes) + " de intereses (" + money(t.pagado) + " en total).</p>" +
      '<div class="table-scroll"><table class="ind-tabla deu-tabla"><thead><tr><th>Mes</th><th>Cuota</th><th>Intereses</th><th>Abono</th><th>Queda</th></tr></thead><tbody>' +
      filas.map(function (f) {
        if (!f) return '<tr><td colspan="5" class="deu-salto">…</td></tr>';
        return "<tr><td>" + f.mes + "</td><td>" + money(f.cuota) + "</td><td>" + money(f.interes) + "</td><td>" + money(f.abono) + "</td><td>" + money(f.saldo) + "</td></tr>";
      }).join("") + "</tbody></table></div></details>";
    return h;
  }
  function pintarConversor() {
    var v = $("conv-v"), out = $("conv-res"); if (!v || !out) return;
    if (v.value === "" || !(+v.value >= 0)) { out.innerHTML = ""; return; }
    var r = FinCalc.convertirTasa(+v.value, $("conv-t").value), f = function (x) { return x.toLocaleString("es-CO", { maximumFractionDigits: 2 }) + "\u00a0%"; };
    out.innerHTML = '<table class="ind-tabla"><tr><td>Efectiva anual (E. A.)</td><td>' + f(r.ea) + "</td></tr><tr><td>Nominal anual mes vencido (N. M. V.)</td><td>" + f(r.nmv) + "</td></tr><tr><td>Mensual</td><td>" + f(r.mv) + "</td></tr></table>";
  }
  $("deudas-body").addEventListener("input", function (e) {
    if (e.target.id === "conv-v" || e.target.id === "conv-t") { pintarConversor(); return; }
    var t = e.target;
    if (t.id === "f-extra") { state.deudaExtra = Math.max(0, num(t.value)); changed(); renderDebtResults(); return; }
    var tr = t.closest("tr[data-id]"); if (!tr || !t.dataset.f) return;
    var d = state.deudas.find(function (x) { return x.id === tr.dataset.id; }); if (!d) return;
    var f = t.dataset.f;
    if (f === "nombre") d.nombre = t.value.slice(0, 60);
    else if (f === "tasa") d.tasa = clamp(num(t.value), 0, 400);
    else d[f] = parseMonto(t.value);   // saldo y cuota se ven con puntos (3.200.000): num() los leería como 3,2
    changed(); renderDebtResults();
  });
  $("deudas-body").addEventListener("focusout", function (e) {
    var t = e.target; if (!t.classList || !t.classList.contains("money")) return;
    var tr = t.closest("tr[data-id]"), d = tr && state.deudas.find(function (x) { return x.id === tr.dataset.id; });
    if (d) t.value = miles(d[t.dataset.f]);
  });
  $("deudas-body").addEventListener("click", function (e) {
    var m = e.target.closest("[data-metodo]");
    if (m) { state.deudaMetodo = m.dataset.metodo; changed(); renderDeudas(); return; }
    if (e.target.closest("#add-deuda")) {
      var d = { id: rid("d"), nombre: "Nueva deuda", saldo: 0, tasa: 0, cuota: 0 };
      state.deudas.push(d); changed(); renderDeudas();
      var el = $("deudas-body").querySelector('tr[data-id="' + d.id + '"] [data-f="nombre"]'); if (el) { el.focus(); el.select(); }
      return;
    }
    var b = e.target.closest("[data-del]"); if (!b) return;
    var id = b.closest("tr").dataset.id;
    state.deudas = state.deudas.filter(function (x) { return x.id !== id; }); changed(); renderDeudas();
  });

