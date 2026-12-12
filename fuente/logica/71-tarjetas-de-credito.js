  // ===================== Tarjetas de crédito: corte, pago y lo que cuesta diferir (12 de diciembre de 2026) =====================
  // Cada cuenta de tipo "tarjeta" puede guardar su día de corte (corte), el día límite de pago (pagoDia) y su tasa
  // efectiva anual (tasa, en %). Todo vive en el dispositivo y en la copia cifrada, sin IA ni red. Con eso la cuenta dice
  // a qué corte entra una compra de hoy, hasta cuándo se paga, cuál es el mejor día para comprar, y "¿A cuántas cuotas?"
  // muestra lo que cuesta de verdad pasar una compra a 2, 3, 6, 12, 24 o 36 cuotas (cuota fija, sistema francés).
  var TJ_CUOTAS = [1, 2, 3, 6, 12, 24, 36];
  function tjFecha(y, m, dia) { return new Date(y, m, Math.min(dia, dim(y, m + 1))); }
  // El corte que le toca a una compra hecha el día "compra" (el mismo día del corte entra en ese corte) y el pago de ese corte
  function tjCiclo(c, compra) {
    if (!c || !(c.corte > 0)) return null;
    compra = d0(compra);
    var y = compra.getFullYear(), m = compra.getMonth(), corte = tjFecha(y, m, c.corte);
    if (corte < compra) corte = tjFecha(y, m + 1, c.corte);
    var pago = null;
    if (c.pagoDia > 0) {
      pago = tjFecha(corte.getFullYear(), corte.getMonth(), c.pagoDia);
      if (pago <= corte) pago = tjFecha(corte.getFullYear(), corte.getMonth() + 1, c.pagoDia);
    }
    return { corte: corte, pago: pago };
  }
  // El mejor día para comprar es el siguiente al corte: Esa compra es la que más tiempo tiene hasta el pago
  function tjMejorDia(c) {
    var ci = tjCiclo(c, d0()); if (!ci) return null;
    var d = new Date(ci.corte.getTime()); d.setDate(d.getDate() + 1);
    var c2 = tjCiclo(c, d);
    return { dia: d, pago: c2.pago, dias: c2.pago ? diasEntre(d, c2.pago) : null };
  }
  // Cuota fija (sistema francés) con la tasa mensual equivalente a la efectiva anual. A una cuota no hay intereses.
  function tjCuotas(P, ea) {
    var r = Math.pow(1 + ea, 1 / 12) - 1;
    return TJ_CUOTAS.map(function (n) {
      var cuota = n === 1 || !(r > 0) ? P / n : P * r / (1 - Math.pow(1 + r, -n));
      return { n: n, cuota: cuota, total: cuota * n, interes: n === 1 ? 0 : Math.max(0, cuota * n - P) };
    });
  }
  function tjPct(x) { return String(Math.round(x * 100) / 100).replace(".", ","); }
  function tjEnDias(n) { return n === 0 ? "hoy" : n === 1 ? "mañana" : "en " + n + " días"; }
  function tjTextoCiclo(c) {
    if (!(c.corte > 0)) return '<p class="tj-ciclo">Pon el día de corte y el de pago (están en tu extracto) y te digo hasta cuándo pagas lo que compres.</p>';
    var ci = tjCiclo(c, d0()), h = "Lo que compres hoy entra al corte del <b>" + fechaLarga(ci.corte) + "</b>";
    h += ci.pago ? " y lo pagas hasta el <b>" + fechaLarga(ci.pago) + "</b> (" + tjEnDias(diasEntre(d0(), ci.pago)) + ")." : ".";
    var out = '<p class="tj-ciclo">' + h + "</p>", mj = tjMejorDia(c);
    if (mj && mj.pago) out += '<p class="tj-mejor">Mejor día para comprar: El ' + fechaLarga(mj.dia) + ", justo después del corte. Esa compra la pagas hasta el " + fechaLarga(mj.pago) + ": " + mj.dias + " días después.</p>";
    return out;
  }
  function tjBloque(c) {
    var v = function (x) { return x > 0 ? String(x) : ""; };
    return '<div class="tj-datos" data-tj-id="' + esc(c.id) + '">' +
      '<div class="tj-tres">' +
      '<label>Día de corte<input class="field" data-tj="corte" type="number" inputmode="numeric" min="1" max="31" step="1" placeholder="Ej.: 15" value="' + v(c.corte) + '"></label>' +
      '<label>Pagas hasta el día<input class="field" data-tj="pagoDia" type="number" inputmode="numeric" min="1" max="31" step="1" placeholder="Ej.: 2" value="' + v(c.pagoDia) + '"></label>' +
      '<label>Tasa E. A. %<input class="field" data-tj="tasa" type="text" inputmode="decimal" maxlength="6" placeholder="Ej.: 26,5" value="' + (c.tasa > 0 ? tjPct(c.tasa) : "") + '"></label>' +
      "</div>" + tjTextoCiclo(c) +
      '<div class="tj-acc"><button class="btn sm" type="button" data-tj-cuotas="' + esc(c.id) + '">¿A cuántas cuotas?</button></div>' +
      "</div>";
  }
  var _renderCuentasTj0 = renderCuentas;
  renderCuentas = function () {
    _renderCuentasTj0.apply(this, arguments);
    var body = $("cuentas-body"); if (!body) return;
    state.cuentas.forEach(function (c) {
      if (c.tipo !== "tarjeta") return;
      var card = body.querySelector('.acct[data-id="' + c.id + '"]'); if (card) card.insertAdjacentHTML("beforeend", tjBloque(c));
    });
  };
  function tjNumero(s) { var x = parseFloat(String(s || "").replace(/\s|%/g, "").replace(",", ".")); return isFinite(x) ? x : 0; }
  $("cuentas-body").addEventListener("change", function (e) {
    var t = e.target, f = t.dataset && t.dataset.tj, box = t.closest && t.closest("[data-tj-id]"); if (!f || !box) return;
    var c = cuentaById(box.dataset.tjId); if (!c) return;
    if (f === "tasa") { var ta = clamp(Math.round(tjNumero(t.value) * 100) / 100, 0, 200); if (ta > 0) c.tasa = ta; else delete c.tasa; }
    else { var d = clamp(Math.round(tjNumero(t.value)), 0, 31); if (d > 0) c[f] = d; else delete c[f]; }
    changed(); renderCuentas();
    var again = $("cuentas-body").querySelector('[data-tj-id="' + c.id + '"] [data-tj="' + f + '"]'); if (again) again.focus();
  });
  $("cuentas-body").addEventListener("click", function (e) { var b = e.target.closest("[data-tj-cuotas]"); if (b) abrirCuotas(b.dataset.tjCuotas); });

  // --- ¿A cuántas cuotas? ---
  var cuTasaSupuesta = false;
  function cuMonto() { var raw = $("cu-monto").value; return prMonto(nrm(raw)) || +String(raw).replace(/\D/g, "") || 0; }
  function abrirCuotas(id) {
    var c = id ? cuentaById(id) : null;
    if (!c || !(c.tasa > 0)) c = state.cuentas.filter(function (x) { return x.tipo === "tarjeta" && x.tasa > 0; })[0] || c;
    cuTasaSupuesta = !(c && c.tasa > 0);
    $("cu-tasa").value = tjPct(cuTasaSupuesta ? SUPUESTOS.usura * 100 : c.tasa);
    $("cu-tasa-nota").textContent = cuTasaSupuesta ? "Puse la " + SUPUESTOS.usuraFuente + ", el máximo que la ley deja cobrar. La de tu tarjeta está en el extracto." :
      "Es la tasa que guardaste en " + c.nombre + ".";
    cuVista(); openDlg("dlg-cuotas", "#cu-monto");
  }
  function cuVista() {
    var P = Math.round(cuMonto()), ea = tjNumero($("cu-tasa").value) / 100, box = $("cu-res");
    if (!(P > 0)) { box.innerHTML = '<p class="hint">Escribe el valor de la compra y te muestro lo que pagas en cada plazo.</p>'; return; }
    if (!(ea > 0)) { box.innerHTML = '<p class="hint">Escribe la tasa efectiva anual de tu tarjeta (está en el extracto).</p>'; return; }
    var filas = tjCuotas(P, ea), ult = filas[filas.length - 1], r = Math.pow(1 + ea, 1 / 12) - 1;
    var h = "<p>A <b>una cuota</b> pagas " + money(P) + " y en la mayoría de tarjetas no hay intereses. A <b>36 cuotas</b> pagas " + money(Math.round(ult.total)) +
      ": " + money(Math.round(ult.interes)) + " más, " + pctf(ult.interes / P) + " de la compra.</p>";
    h += '<table class="cu-tabla"><thead><tr><th scope="col">Cuotas</th><th scope="col">Cada mes</th><th scope="col">En total</th><th scope="col">Intereses</th></tr></thead><tbody>' +
      filas.map(function (f) {
        return '<tr' + (f.n === 1 ? ' class="sin-int"' : "") + '><td>' + f.n + '</td><td class="cifra">' + money(Math.round(f.cuota)) + '</td><td class="cifra">' + money(Math.round(f.total)) +
          '</td><td class="cifra' + (f.interes > 0 ? " int" : "") + '">' + (f.interes > 0 ? money(Math.round(f.interes)) : "Sin intereses") + "</td></tr>";
      }).join("") + "</tbody></table>";
    h += "<p>Si te cabe en el mes, el plazo más corto es el que menos te cuesta. Una tasa de " + tjPct(ea * 100) + " % E. A. es " + tjPct(r * 100) + " % al mes.</p>" +
      '<p class="hint">Cuota fija sobre el saldo (sistema francés). Algunas tarjetas suman cuota de manejo o seguros.</p>';
    box.innerHTML = h;
  }
  ["cu-monto", "cu-tasa"].forEach(function (id) { $(id).addEventListener("input", function () { if (id === "cu-tasa") { cuTasaSupuesta = false; $("cu-tasa-nota").textContent = ""; } cuVista(); }); });
  $("cu-form").addEventListener("submit", function (e) { e.preventDefault(); cuVista(); });
  window.__tarjetas = { ciclo: tjCiclo, mejor: tjMejorDia, cuotas: tjCuotas };
