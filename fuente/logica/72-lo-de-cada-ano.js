  // ===================== Lo de cada año: apartar mes a mes lo que se paga una vez al año (12 de diciembre de 2026) =====================
  // Las cuentas por pagar "Cada año" (SOAT, predial, impuesto del carro, matrícula, regalos de diciembre…) se reparten en
  // los meses que faltan hasta su fecha. Lo de este mes sale primero de lo que el presupuesto deja libre (ingresos
  // planeados menos gastos planeados) y el resto, del día a día: "Hoy puedes gastar" ya lo descuenta, repartido en el mes.
  // "Ya lo aparté" guarda cuánto lleva cada una en state.cadaAno[id] = { a: apartado, v: fecha del pago, m: mes, c: cuota }.
  // Todo en el dispositivo y en la copia cifrada, sin IA ni red.
  var CA_SUGERIDAS = [
    { n: "SOAT", cat: "transporte" }, { n: "Impuesto del carro", cat: "transporte" }, { n: "Predial", cat: "vivienda" },
    { n: "Matrícula", cat: "educacion", mes: 1 }, { n: "Útiles escolares", cat: "educacion", mes: 1 }, { n: "Seguro", cat: "salud" },
    { n: "Regalos de diciembre", cat: "compras", mes: 12, dia: 1 }
  ];
  function caReg() { return state.cadaAno || (state.cadaAno = {}); }
  function caMesNum(d) { return d.getFullYear() * 12 + d.getMonth(); }
  function caProximo(b) {
    var f = subsProximo(b); if (!f) return null;
    if (b.pagos && b.pagos[String(f.getFullYear())]) f.setFullYear(f.getFullYear() + 1);   // la de este año ya se pagó
    return f;
  }
  // Cuánto apartar este mes para cada cuenta de cada año, y el total
  function caPlan() {
    var hoy = d0(), nk = hoyStr(hoy).slice(0, 7), items = [], total = 0;
    state.porPagar.forEach(function (b) {
      if (b.f !== "anual" || !(b.monto > 0)) return;
      var due = caProximo(b); if (!due) return;
      var r = caReg()[b.id], v = hoyStr(due), a = r && r.v === v ? r.a : 0, meses = caMesNum(due) - caMesNum(hoy);
      var listo = !!(r && r.v === v && r.m === nk), falta = Math.max(0, b.monto - a), cuota = 0;
      if (meses > 0) cuota = listo ? r.c : Math.min(falta, Math.ceil(falta / meses / 1000) * 1000);
      items.push({ b: b, due: due, v: v, a: a, meses: meses, cuota: cuota, listo: listo, falta: falta });
      total += cuota;
    });
    items.sort(function (x, y) { return x.due - y.due; });
    return { items: items, total: total };
  }
  // Lo de este mes que no cabe en lo libre del presupuesto sale del día a día
  function caDelDiaADia(t) {
    var p = caPlan(); if (!p.total) return { total: 0, libre: 0, flex: 0 };
    t = t || totalsOf(cur());
    var libre = Math.max(0, (t.ingPlan || 0) - (t.gasPlan || 0));
    return { total: p.total, libre: Math.min(libre, p.total), flex: Math.max(0, p.total - libre) };
  }
  var _hoyPuedesCa0 = hoyPuedes;
  hoyPuedes = function (t) {
    var h = _hoyPuedesCa0.apply(this, arguments);
    if (!h || !h.plan) return h;
    var ca = caDelDiaADia(t); if (!(ca.flex > 0)) return h;
    var hoy = new Date(), dias = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), pend = ca.flex * h.quedan / dias;   // lo que falta del mes
    h.base = Math.max(0, h.base - pend / h.quedan); h.puede = h.base - h.hoyGasto; h.resto -= pend; h.anual = pend;
    return h;
  };
  var _renderHoyCa0 = renderHoy;
  renderHoy = function (t) {
    var h = _renderHoyCa0.apply(this, arguments);
    if (h && h.plan && h.anual > 0) $("hoy-s").textContent += " Ya aparté " + money(Math.round(h.anual / 1000) * 1000) + " para lo de cada año.";
    return h;
  };

  function renderCadaAno() {
    var body = $("cadaano-body"); if (!body) return;
    var p = caPlan(), ca = caDelDiaADia(), html = "";
    $("cadaano-chip").hidden = !p.total; $("cadaano-chip").textContent = money(p.total) + " este mes";
    if (p.items.length) {
      html += p.total ? '<p class="ca-lead">Este mes aparta <b class="cifra">' + money(p.total) + "</b> para lo de cada año." +
        (ca.flex > 0 ? (ca.libre > 0 ? " Sale " + money(ca.libre) + " de lo que tu presupuesto deja libre y " + money(ca.flex) + " del día a día: " : " Tu presupuesto no deja plata libre, así que sale del día a día: ") + "\"Hoy puedes gastar\" ya lo descuenta." :
          " Cabe en lo que tu presupuesto deja libre, así que no toca tu día a día.") + "</p>" : "";
      html += '<div class="ca-lista">' + p.items.map(function (x) {
        var b = x.b, pct = b.monto > 0 ? Math.min(1, x.a / b.monto) : 0;
        var estado = x.meses <= 0 ? "Se paga este mes" + (x.a > 0 ? ": Ya tienes " + money(x.a) + " apartado." : ".") :
          x.listo ? "Listo este mes: Apartaste " + money(x.cuota) + "." : "Aparta " + money(x.cuota) + " este mes" + (x.meses > 1 ? " (" + x.meses + " meses hasta el pago)" : "") + ".";
        return '<div class="ca-fila" data-ca="' + esc(b.id) + '" style="--c:' + catColor(b.cat || "otros") + '">' +
          '<div class="ca-top"><span class="ca-txt"><b>' + esc(b.nombre || "Sin nombre") + "</b><small>" + fechaLarga(x.due, true) + " · " + money(b.monto) + "</small></span>" +
          '<button class="icon-btn" type="button" data-ca-editar="' + esc(b.id) + '" aria-label="Editar ' + esc(b.nombre) + '" title="Editar"><svg class="ic" style="width:16px;height:16px"><use href="#i-edit"/></svg></button></div>' +
          '<div class="ca-barra" role="img" aria-label="Llevas ' + money(x.a) + " de " + money(b.monto) + '"><i style="width:' + (pct * 100).toFixed(1) + '%"></i></div>' +
          '<div class="ca-pie"><span>' + estado + (x.a > 0 && x.meses > 0 ? " Llevas " + money(x.a) + "." : "") + "</span>" +
          (x.meses > 0 && x.cuota > 0 ? (x.listo ? '<button class="link-btn" type="button" data-ca-deshacer="' + esc(b.id) + '">Deshacer</button>' : '<button class="btn sm" type="button" data-ca-listo="' + esc(b.id) + '">Ya lo aparté</button>') : "") +
          "</div></div>";
      }).join("") + "</div>";
    } else {
      html += '<p class="empty">Agrega lo que pagas una vez al año y te digo cuánto apartar cada mes para que no te coja de sorpresa.</p>';
    }
    var nombres = state.porPagar.map(function (b) { return nrm(b.nombre || ""); });
    html += '<div class="sub-agregar" role="group" aria-label="Agregar algo de cada año"><span>Agregar:</span>' + CA_SUGERIDAS.filter(function (s) { return nombres.indexOf(nrm(s.n)) < 0; }).map(function (s) {
      return '<button type="button" class="chip-btn" data-ca-nueva="' + esc(s.n) + '">' + esc(s.n) + "</button>";
    }).join("") + '<button type="button" class="chip-btn" data-ca-nueva="">Otro</button></div>';
    body.innerHTML = html;
  }
  function caFechaSugerida(s) {
    var hoy = d0(), f;
    if (s && s.mes) { f = new Date(hoy.getFullYear(), s.mes - 1, s.dia || 15); if (f <= hoy) f.setFullYear(f.getFullYear() + 1); }
    else { f = new Date(hoy.getFullYear() + 1, hoy.getMonth(), Math.min(hoy.getDate(), 28)); }
    return hoyStr(f);
  }
  document.addEventListener("click", function (e) {
    var n = e.target.closest("[data-ca-nueva]"), ed = e.target.closest("[data-ca-editar]"), li = e.target.closest("[data-ca-listo]"), de = e.target.closest("[data-ca-deshacer]");
    if (n) {
      var s = CA_SUGERIDAS.filter(function (x) { return x.n === n.dataset.caNueva; })[0];
      var b = { id: rid("p"), nombre: s ? s.n : "Nuevo pago de cada año", monto: 0, f: "anual", dia: 1, fecha: caFechaSugerida(s), cat: s ? s.cat : "otros", cuenta: "", aviso: 7, creado: hoyStr(), pagos: {} };
      state.porPagar.push(b); changed(); renderCadaAno(); subsEditar(b, s ? "monto" : "nombre");
      toast("Pon el valor y la fecha en que se paga " + esc(b.nombre) + ".");
      return;
    }
    if (ed) { var be = state.porPagar.find(function (x) { return x.id === ed.dataset.caEditar; }); if (be) subsEditar(be, "monto"); return; }
    if (li || de) {
      var id = (li || de).dataset[li ? "caListo" : "caDeshacer"], x = caPlan().items.filter(function (y) { return y.b.id === id; })[0]; if (!x) return;
      var nk = hoyStr().slice(0, 7);
      if (li) { caReg()[id] = { a: x.a + x.cuota, v: x.v, m: nk, c: x.cuota }; celebrar(); toast("Listo: Apartaste " + money(x.cuota) + " para " + esc(x.b.nombre) + "."); }
      else { var r = caReg()[id]; if (r && r.m === nk) caReg()[id] = { a: Math.max(0, r.a - r.c), v: r.v, m: "", c: 0 }; }
      changed(); renderCadaAno(); recompute();
    }
  });
  var _renderPorPagarCa0 = renderPorPagar;
  renderPorPagar = function () { _renderPorPagarCa0.apply(this, arguments); renderCadaAno(); };
  window.__cadaAno = { plan: caPlan, delDiaADia: caDelDiaADia };
