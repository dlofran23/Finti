  // ===================== Tablas de ingresos y gastos =====================
  function catOptions(sel) {
    var list = cats();
    if (!list.some(function (c) { return c.id === sel; })) { var c0 = catById(sel); if (c0) list = list.concat([c0]); }
    return list.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === sel ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("");
  }
  function diffHtml(d) { var cls = d > 0 ? "pos" : d < 0 ? "neg" : "zero"; return '<span class="' + cls + '">' + signed(d) + "</span>"; }
  // Diferencia y, si hay plan, una barra con lo que va de lo planeado (en el color de la categoría).
  function diffUso(r, gasto) {
    var h = diffHtml(gasto ? r.plan - r.real : r.real - r.plan);
    if (!(r.plan > 0)) return h;
    var x = r.real / r.plan;
    return h + '<span class="uso" aria-hidden="true"><i class="' + (gasto && x > 1 ? "pasado" : "") + '" style="width:' + Math.min(100, x * 100).toFixed(1) + '%"></i></span>';
  }
  function moneyInput(id, f, v, label) {
    // Texto con puntos de miles (3.200.000) para que se lea igual que los totales; se escribe con o sin puntos.
    return '<input class="money" id="' + id + '" data-f="' + f + '" type="text" inputmode="numeric" autocomplete="off" value="' + miles(v) + '" aria-label="' + label + '">';
  }
  function miles(v) { v = Math.max(0, Math.round(+v || 0)); return v ? new Intl.NumberFormat("es-CO").format(v) : "0";
  }
  // El saldo de una cuenta puede estar en rojo: con data-signo el campo acepta y conserva el menos (-500.000).
  function milesSigno(v) { return (Math.round(+v || 0) < 0 ? "-" : "") + miles(Math.abs(+v || 0)); }
  function montoSigno(v) { return (/^\s*-/.test(v) ? -1 : 1) * parseMonto(String(v).replace(/-/g, "")); }
  // Mientras se escribe un monto, los puntos de miles aparecen solos (1.000.000) y el cursor se queda después del mismo
  // dígito, así se puede corregir en la mitad. Vale para todo input.money (ingresos, gastos, deudas, pagos, cuentas).
  function montoEnVivo(t) {
    var v = t.value, pos = t.selectionStart == null ? v.length : t.selectionStart;
    var antes = v.slice(0, pos).replace(/\D/g, "").replace(/^0+(?=\d)/, "").length;
    var dig = v.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 13);
    var menos = t.dataset.signo && /^\s*-/.test(v) ? "-" : "";
    var nuevo = menos + (dig ? new Intl.NumberFormat("es-CO").format(+dig) : "");
    if (nuevo === v) return;
    t.value = nuevo;
    var i = menos && pos > 0 ? 1 : 0, vistos = 0;
    while (i < nuevo.length && vistos < antes) { if (/\d/.test(nuevo[i])) vistos++; i++; }
    try { if (document.activeElement === t) t.setSelectionRange(i, i); } catch (e) {}
  }
  document.addEventListener("input", function (e) { var t = e.target; if (t.classList && t.classList.contains("money")) montoEnVivo(t); }, true);
  function delBtn(name) { return '<button class="icon-btn" type="button" data-del="1" aria-label="Eliminar ' + esc(name) + '" title="Eliminar">×</button>'; }

  function renderIngresos() {
    $("tb-ing").innerHTML = cur().ingresos.map(function (r) {
      return '<tr data-id="' + esc(r.id) + '" style="--c:#2fbf71">' +
        '<td class="c-concept" data-label="Concepto"><input class="concept" id="ing-c-' + esc(r.id) + '" data-f="concepto" value="' + esc(r.concepto) + '" aria-label="Concepto"></td>' +
        '<td class="num" data-label="Planeado">' + moneyInput("ing-p-" + esc(r.id), "plan", r.plan, "Planeado") + "</td>" +
        '<td class="num" data-label="Real">' + moneyInput("ing-r-" + esc(r.id), "real", r.real, "Real") + "</td>" +
        '<td class="num diff" data-label="Diferencia">' + diffUso(r, false) + '</td><td class="c-del">' + delBtn(r.concepto) + "</td></tr>";
    }).join("");
  }
  function renderGastos() {
    $("tb-gas").innerHTML = cur().gastos.map(function (r) {
      return '<tr data-id="' + esc(r.id) + '" style="--c:' + catColor(r.cat) + '">' +
        '<td class="c-concept" data-label="Concepto"><input class="concept" id="gas-c-' + esc(r.id) + '" data-f="concepto" value="' + esc(r.concepto) + '" aria-label="Concepto"></td>' +
        '<td class="c-cat" data-label="Categoría"><select id="gas-k-' + esc(r.id) + '" data-f="cat" aria-label="Categoría">' + catOptions(r.cat) + "</select></td>" +
        '<td class="num c-day" data-label="Día"><span class="dia-auto"><input class="day-input" id="gas-d-' + esc(r.id) + '" data-f="dia" type="number" inputmode="numeric" min="1" max="31" value="' + (r.dia || "") + '" placeholder="–" aria-label="Día de pago">' +
          '<button class="auto-btn" type="button" data-auto="1" aria-pressed="' + !!r.auto + '" title="' + esc(autoTitulo(r)) + '" aria-label="' + esc(autoTitulo(r)) + '">Auto</button></span></td>' +
        '<td class="num" data-label="Planeado">' + moneyInput("gas-p-" + esc(r.id), "plan", r.plan, "Planeado") + "</td>" +
        '<td class="num" data-label="Real">' + moneyInput("gas-r-" + esc(r.id), "real", r.real, "Real") + "</td>" +
        '<td class="num diff" data-label="Diferencia">' + diffUso(r, true) + '</td><td class="c-del">' + delBtn(r.concepto) + "</td></tr>";
    }).join("");
  }
  function wireTable(tbodyId, listName) {
    var tb = $(tbodyId), isGasto = listName === "gastos";
    function rowOf(tr) { return cur()[listName].find(function (r) { return r.id === tr.dataset.id; }); }
    tb.addEventListener("input", function (e) {
      var t = e.target, tr = t.closest("tr"); if (!tr || !t.dataset.f) return;
      var row = rowOf(tr); if (!row) return;
      var f = t.dataset.f;
      if (f === "plan" || f === "real") row[f] = parseMonto(t.value);
      else if (f === "dia") {
        row.dia = clamp(Math.round(num(t.value)), 0, 31);
        var ab = tr.querySelector("[data-auto]"); if (ab) { ab.title = autoTitulo(row); ab.setAttribute("aria-label", ab.title); }
      }
      else if (f === "concepto") row.concepto = t.value.slice(0, 80);
      if (f === "plan" || f === "real") tr.querySelector(".diff").innerHTML = diffUso(row, isGasto);
      changed(); recompute();
    });
    tb.addEventListener("focusout", function (e) {
      var t = e.target; if (!t.classList || !t.classList.contains("money")) return;
      var row = rowOf(t.closest("tr")); if (row) t.value = miles(row[t.dataset.f]);
    });
    tb.addEventListener("change", function (e) {
      if (e.target.tagName !== "SELECT") return;
      var row = rowOf(e.target.closest("tr")); if (!row) return;
      row.cat = e.target.value; e.target.closest("tr").style.setProperty("--c", catColor(row.cat)); changed(); recompute();
    });
    tb.addEventListener("focusout", function (e) {
      // Al dejar el día de un pago automático que ya se cumplió, se aplica de una vez.
      if (!isGasto || e.target.dataset.f !== "dia") return;
      var row = rowOf(e.target.closest("tr")); if (row && row.auto) aplicarAutomaticos();
    });
    tb.addEventListener("click", function (e) {
      var au = isGasto && e.target.closest("[data-auto]");
      if (au) { alternarAuto(rowOf(au.closest("tr")), au); return; }
      var b = e.target.closest("[data-del]"); if (!b) return;
      var arr = cur()[listName], id = b.closest("tr").dataset.id;
      var i = arr.findIndex(function (r) { return r.id === id; });
      if (i > -1) arr.splice(i, 1);
      isGasto ? renderGastos() : renderIngresos();
      changed(); recompute();
    });
  }
  $("add-ing").addEventListener("click", function () {
    var r = { id: rid("i"), concepto: "Nuevo ingreso", plan: 0, real: 0 };
    cur().ingresos.push(r); renderIngresos(); recompute(); changed();
    var el = $("ing-c-" + r.id); if (el) { el.focus(); el.select(); }
  });
  $("add-gas").addEventListener("click", function () {
    var r = { id: rid("g"), concepto: "Nuevo gasto", cat: "otros", dia: 0, plan: 0, real: 0 };
    cur().gastos.push(r); renderGastos(); recompute(); changed();
    var el = $("gas-c-" + r.id); if (el) { el.focus(); el.select(); }
  });


  // ===================== Gastos fijos automáticos (12 de diciembre de 2026) =====================
  // Con "Auto" encendido en un gasto con día de pago, al llegar ese día Finti pasa lo planeado a Real y lo anota en los
  // movimientos con la fecha del pago, sin que la persona tenga que hacer nada: para lo que se paga igual cada mes
  // (seguridad social, arriendo, suscripciones). Se aplica una sola vez por mes (row.hecho guarda cuándo) y solo si Real
  // sigue en 0: si la persona ya anotó algo, Finti no lo toca. Se revisa en cada renderAll, que corre al abrir la app y al
  // cambiar el día (67-al-dia-y-diciembre.js), así que también funciona con la app abierta de un día para otro.
  function autoTitulo(r) {
    return r.dia > 0 ? "Pasar lo planeado a Real solo, el día " + r.dia : "Pasar lo planeado a Real solo, el día de pago";
  }
  function fechaDelPago(k, dia) {
    var y = +k.slice(0, 4), m = +k.slice(5, 7) - 1, ult = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(dia, ult));
  }
  // Los gastos automáticos que ya llegaron a su día y siguen sin aplicar, en todos los meses.
  function autosPendientes() {
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var out = [];
    Object.keys(state.meses || {}).forEach(function (k) {
      if (!validKey(k)) return;
      (state.meses[k].gastos || []).forEach(function (r) {
        if (!r.auto || r.hecho || !(r.dia > 0) || !(r.plan > 0)) return;
        var f = fechaDelPago(k, r.dia);
        if (f <= hoy) out.push({ k: k, r: r, f: f });
      });
    });
    return out;
  }
  var aplicandoAutos = false;
  function aplicarAutomaticos() {
    if (aplicandoAutos || state.ejemplo) return 0;
    var lista = autosPendientes(); if (!lista.length) return 0;
    aplicandoAutos = true;
    var hechos = [];
    lista.forEach(function (x) {
      x.r.hecho = hoyStr();
      if (x.r.real > 0) return;            // ya anotó algo este mes: no se toca
      x.r.real = x.r.plan;
      hechos.push({ r: x.r, mov: anotarMov({ t: "g", cat: x.r.cat, c: x.r.concepto, m: x.r.plan, f: hoyStr(x.f), o: "auto", mudo: true }) });
    });
    changed();
    if (hechos.length) {
      renderGastos(); recompute();
      var uno = hechos[0].r, total = hechos.reduce(function (a, h) { return a + h.r.plan; }, 0);
      toast(hechos.length === 1 ? "Llegó el día: <b>" + esc(uno.concepto) + "</b> pasó a Real con " + money(uno.plan) + "."
        : "Llegó el día de " + hechos.length + " gastos fijos: Pasaron a Real " + money(total) + ".", { action: "Deshacer", ms: 6500, onAction: function () {
        hechos.forEach(function (h) { h.r.real = 0; quitarMov(h.mov); });   // queda "hecho": no se vuelve a aplicar este mes
        changed(); renderGastos(); recompute();
      } });
    }
    aplicandoAutos = false;
    return hechos.length;
  }
  function alternarAuto(row, btn) {
    if (!row) return;
    row.auto = !row.auto;
    if (!row.auto) delete row.auto;
    btn.setAttribute("aria-pressed", String(!!row.auto));
    changed();
    if (!row.auto) return;
    if (!(row.dia > 0)) {
      toast("Ponle el día de pago: Ese día Finti pasa lo planeado a Real.");
      var d = btn.closest("tr").querySelector('[data-f="dia"]'); if (d) d.focus();
      return;
    }
    if (!aplicarAutomaticos()) toast("Listo: El " + row.dia + " de cada mes, " + esc(row.concepto) + " pasa solo a Real.");
  }
