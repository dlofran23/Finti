  // ===================== Inicio con ánimo, Tu día, pronóstico, ¿Y si…?, carta del domingo y temporada =====================
  function horaTxt(h) { if (!(h >= 0)) return ""; if (h === 12) return "12:00 m."; var x = h % 12 || 12; return x + ":00 " + (h < 12 ? "a. m." : "p. m."); }
  // La moneda de la mascota crece con el ahorro del mes (de 0 al 30 %)
  function renderMascota(t, animo) {
    var p = t.ingReal > 0 ? Math.max(0, t.ahorro / t.ingReal) : 0, k = Math.min(1, p / 0.3), r = 0.55 + k * 0.75;
    $("ms-moneda").setAttribute("transform", "translate(" + (32 + k * 2).toFixed(1) + " " + (31 - k * 2).toFixed(1) + ") scale(" + r.toFixed(2) + ")");
    $("saludo").dataset.animo = animo;
    $("saludo").classList.toggle("ahorro-meta", p >= 0.2);
    $("saludo-mascota").setAttribute("aria-label", t.ingReal > 0 ? "Tu moneda crece con tu ahorro: Va en " + pctf(p) + " de lo que entró." : "Tu moneda crece cuando ahorras.");
  }
  function esTemporada(d) { d = d || new Date(); return (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 6); }
  function aplicarTemporada() { root.classList.toggle("navidad", state.prefs.temporada !== false && esTemporada()); }
  $("f-temporada").addEventListener("change", function () { state.prefs.temporada = this.checked; aplicarTemporada(); changed(); });

  // --- Tu día: lo anotado hoy en orden y los pagos que vencen hoy ---
  function renderTuDia() {
    var box = $("tu-dia"), act = keyOf(new Date());
    box.hidden = state.mes !== act; if (box.hidden) return;
    var hs = hoyStr(), items = [], total = 0;
    state.movs.forEach(function (x) { if (x.f === hs) { items.push({ h: x.h, x: x }); if (x.t === "g") total += x.m; } });
    items.sort(function (a, b) { return (a.h >= 0 ? a.h : 99) - (b.h >= 0 ? b.h : 99); });
    var pagos = state.porPagar.filter(function (b) { var e = estadoPago(b); return !e.pagado && e.dias === 0; });
    var html = items.slice(-6).map(function (o) {
      var x = o.x, ing = x.t === "i", nom = x.c || (catById(x.cat) || { name: ing ? "Ingreso" : "Gasto" }).name;
      return '<li style="--c:' + (ing ? "var(--good)" : catColor(x.cat)) + '"><span class="td-h">' + (horaTxt(x.h) || "Hoy") + '</span><span class="td-n">' + esc(nom) +
        (x.com ? "<small>" + esc(x.com) + "</small>" : "") + '</span><b class="cifra' + (ing ? " pos" : "") + '">' + (ing ? "+" : "−") + money(x.m) + "</b></li>";
    }).join("");
    if (items.length > 6) html = '<li class="td-mas"><span class="td-h"></span><span class="td-n">Y ' + pl2(items.length - 6, "movimiento más", "movimientos más") + " antes</span></li>" + html;
    html += pagos.map(function (b) { return '<li class="td-pago" style="--c:var(--warn)"><span class="td-h">Vence hoy</span><span class="td-n">' + esc(b.nombre || "Pago") + '</span><b class="cifra">' + money(b.monto || 0) + "</b></li>"; }).join("");
    if (!items.length) html = '<li class="td-vacio" style="--c:var(--line)"><span class="td-h">' + horaTxt(new Date().getHours()) + '</span><span class="td-n">Aún no anotas nada hoy. <button class="link-btn" type="button" id="td-anotar">Cuéntame un gasto</button></span></li>' + html;
    $("td-linea").innerHTML = html;
    $("td-total").textContent = total ? "Gastaste " + money(total) : "";
  }
  $("td-linea").addEventListener("click", function (e) { if (e.target.closest("#td-anotar")) abrirCharla(); });

  // --- Pronóstico: a este ritmo, ¿cómo cierra el mes? ---
  function pronostico(t) {
    var hoy = new Date(), act = keyOf(hoy); if (state.mes !== act) return null;
    var dias = dim(hoy.getFullYear(), hoy.getMonth() + 1), d = hoy.getDate();
    var ing = Math.max(t.ingReal, t.ingPlan); if (!(ing > 0) || !(t.gasReal > 0)) return null;
    var flexR = 0, fijosPend = 0, flexMas = 0, frac = d / dias, w = Math.min(1, frac * 1.2);
    cur().gastos.forEach(function (r) {
      var g = (catById(r.cat) || { group: "gus" }).group;
      if (r.dia || g === "aho") { fijosPend += Math.max(0, r.plan - r.real); return; }
      flexR += r.real;
      // Lo que falta del día a día, categoría por categoría (igual que el asesor): Al principio pesa el plan y al final el
      // ritmo; lo que ya se pasó del plan de una vez (el mercado del mes) no se multiplica por los días que faltan.
      var base = r.plan > 0 ? r.plan : r.real / Math.max(frac, 0.25), est;
      if (r.real >= base) est = r.real + (1 - frac) * base * 0.3;
      else est = Math.max(r.real, Math.min(w * (r.real / Math.max(frac, 0.08)) + (1 - w) * base, base * 1.5));
      flexMas += est - r.real;
    });
    var ritmo = flexR / d, proy = t.gasReal + flexMas + fijosPend;
    // Gasto acumulado por día: lo anotado con fecha; lo que se escribió directo en la tabla cuenta desde el día 1
    var porDia = new Array(dias + 1).fill(0), conFecha = 0;
    state.movs.forEach(function (x) { if (x.t === "g" && (x.f || "").slice(0, 7) === act) { var dd = +x.f.slice(8, 10); if (dd <= d) { porDia[dd] += x.m; conFecha += x.m; } } });
    porDia[1] += Math.max(0, t.gasReal - conFecha);
    var acum = [0], a = 0; for (var i = 1; i <= d; i++) { a += porDia[i]; acum.push(a); }
    return { ing: ing, proy: proy, cierre: ing - proy, dias: dias, d: d, acum: acum, ritmo: ritmo, real: t.gasReal, flex: flexMas };
  }
  // La gráfica de Análisis: una columna por día con lo gastado hasta ese día. Las que faltan van pálidas, hasta donde
  // llegarías a este ritmo; lo que pasa de lo que entra va en coral. En un mes que ya pasó, todas son reales. Se dibuja al
  // ancho que tenga en pantalla para que las letras midan siempre lo mismo.
  var PRON = null;
  function mesCerrado(t) {
    var p = parseKey(state.mes), n = dim(p.y, p.m), porDia = new Array(n + 1).fill(0), con = 0, a = 0, acum = [0];
    if (!(t.gasReal > 0) || state.mes >= keyOf(new Date())) return null;
    state.movs.forEach(function (x) { if (x.t === "g" && (x.f || "").slice(0, 7) === state.mes) { porDia[+x.f.slice(8, 10)] += x.m; con += x.m; } });
    if (!con) return null;   // sin fechas no hay nada que contar por día
    porDia[1] += Math.max(0, t.gasReal - con);
    for (var i = 1; i <= n; i++) { a += porDia[i]; acum.push(a); }
    var ing = t.ingReal > 0 ? t.ingReal : t.ingPlan;
    return { ing: ing, proy: t.gasReal, cierre: ing - t.gasReal, dias: n, d: n, acum: acum, real: t.gasReal, cerrado: true };
  }
  function renderPron(t) {
    var P = pronostico(t) || mesCerrado(t), box = $("pron"); PRON = P;
    box.hidden = !P || P.d < 3; if (box.hidden) return;
    var W = Math.max(280, Math.round($("pron-svg").parentNode.clientWidth || 340)), H = W > 520 ? 250 : 196, T = 30, B = 24, max = Math.max(P.ing, P.proy, P.real);
    var paso = W / P.dias, an = Math.min(24, paso - (paso > 16 ? 5 : 2)), X = function (dd) { return (dd - 0.5) * paso; }, Y = function (v) { return T + (1 - v / max) * (H - T - B); }, n = function (v) { return v.toFixed(1); };
    var ojo = P.cierre < 0 ? " ojo" : "", mes = mesDeAnalisis(state.mes).slice(0, 3), yIng = Y(P.ing), yFin = Y(P.proy);
    var tx = function (x, y, a, c, s) { return '<text x="' + n(x) + '" y="' + n(y) + '" text-anchor="' + a + '" class="pr-tx ' + c + '">' + s + "</text>"; };
    var aca = function (dd) { return dd <= P.d ? P.acum[dd] : P.real + (P.proy - P.real) * (dd - P.d) / Math.max(1, P.dias - P.d); };
    // Una columna por día: redondeada arriba y recta abajo; lo que pasa de lo que entra va aparte, en coral
    var col = function (dd, de, a, c) {
      var x = X(dd) - an / 2, y = Y(a), h = Y(de) - y, r = Math.min(4, an / 2, h);
      return h < 0.5 ? "" : '<path class="pr-col ' + c + '" data-d="' + dd + '" d="M' + n(x) + " " + n(y + h) + "V" + n(y + r) + "q0 " + n(-r) + " " + n(r) + " " + n(-r) + "h" + n(an - 2 * r) + "q" + n(r) + " 0 " + n(r) + " " + n(r) + "V" + n(y + h) + 'Z"/>';
    };
    var svg = "";
    for (var dd = 1; dd <= P.dias; dd++) {
      var v = aca(dd), c = dd > P.d ? "pr-viene" : "";
      svg += col(dd, 0, Math.min(v, P.ing), c); if (v > P.ing) svg += col(dd, P.ing + 2 / (H - T - B) * max, v, c + " mal");
    }
    svg += '<line x1="0" x2="' + W + '" y1="' + n(yIng) + '" y2="' + n(yIng) + '" class="pr-ing"/>' + tx(0, yIng - 8, "start", "pr-ti cifra", "Entra " + money(P.ing)) +
      tx(W, ojo || yFin - yIng > 28 ? yFin - 9 : yIng - 8, "end", "pr-tf cifra" + ojo, P.cerrado ? "Gastaste " + money(P.real) : "Gastas " + money(redondeoMil(P.proy)));
    svg += tx(0, H - 6, "start", "", "1 " + mes) + (P.d > 4 && P.dias - P.d > 5 ? tx(X(P.d), H - 6, "middle", "pr-th", "Hoy") : "") + tx(W, H - 6, "end", "", P.dias + " " + mes);
    $("pron-svg").setAttribute("viewBox", "0 0 " + W + " " + H); $("pron-svg").innerHTML = svg;
    $("pron-svg").setAttribute("aria-label", P.cerrado ? "Gastaste " + money(P.real) + " de " + money(P.ing) + " que entraron." : "Llevas " + money(P.real) + " gastado al día " + P.d + ". Si sigues así, al día " + P.dias + " serían " + money(redondeoMil(P.proy)) + " de " + money(P.ing) + " que entran.");
    PRON.paso = paso; PRON.W = W; PRON.aca = aca;
  }
  (function () {
    var svg = $("pron-svg"), tip = $("pron-tip"), ancho = 0;
    function marca(dd) { svg.querySelectorAll(".pr-col").forEach(function (c) { c.classList.toggle("ve", +c.dataset.d === dd); }); }
    function mover(e) {
      if (!PRON || !PRON.paso) return;
      var r = svg.getBoundingClientRect(), dd = Math.max(1, Math.min(PRON.dias, Math.ceil((e.clientX - r.left) / r.width * PRON.W / PRON.paso))), v = PRON.aca(dd);
      marca(dd);
      tip.hidden = false; tip.innerHTML = "<b>Día " + dd + '</b><span class="cifra">' + (dd <= PRON.d ? "Llevabas " : "Irías en ") + money(redondeoMil(v)) + "</span>";
      tip.style.left = Math.max(0, Math.min(r.width - 150, e.clientX - r.left - 75)) + "px";
    }
    svg.addEventListener("pointermove", mover); svg.addEventListener("pointerdown", mover);
    svg.addEventListener("pointerleave", function () { tip.hidden = true; marca(0); });
    // Al abrir Análisis o girar el celular cambia el ancho: se vuelve a dibujar
    if (window.ResizeObserver) new ResizeObserver(function (l) { var w = Math.round(l[0].contentRect.width); if (w && w !== ancho && state) { ancho = w; renderPron(totalsOf(cur())); } }).observe(svg.parentNode);
  })();

  // --- ¿Y si…?: recortar un gasto o hacer una compra, sin tocar los datos ---
  function abrirYsi(tab) {
    var t = totalsOf(cur()), op = [];
    Object.keys(t.byCat).forEach(function (id) { var c = catById(id); if (!c || c.group === "aho") return; var v = Math.max(t.byCat[id].plan, t.byCat[id].real); if (v > 0) op.push({ id: id, n: c.name, v: v }); });
    op.sort(function (a, b) { return b.v - a.v; });
    $("ysi-cat").innerHTML = op.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.n) + " (" + money(o.v) + " al mes)</option>"; }).join("");
    var pref = op.find(function (o) { return /salid|ocio|domic|restaur/.test(o.id); }) || op[0];
    if (pref) $("ysi-cat").value = pref.id;
    ysiTab(tab || "r"); ysiRango(true); ysiCompra();
    openDlg("dlg-ysi", tab === "c" ? "#ysi-monto" : "#ysi-cat");
    metrica("ysi", "una");
  }
  function ysiTab(k) {
    $("ysi-tab-r").setAttribute("aria-selected", k === "r"); $("ysi-tab-c").setAttribute("aria-selected", k === "c");
    $("ysi-r").hidden = k !== "r"; $("ysi-c").hidden = k !== "c";
  }
  $("ysi-tab-r").addEventListener("click", function () { ysiTab("r"); });
  $("ysi-tab-c").addEventListener("click", function () { ysiTab("c"); $("ysi-monto").focus(); });
  function ysiRango(reset) {
    var t = totalsOf(cur()), id = $("ysi-cat").value, x = t.byCat[id] || { plan: 0, real: 0 }, base = Math.max(x.plan, x.real), rg = $("ysi-rango");
    var paso = base > 2e6 ? 50000 : base > 400000 ? 10000 : 5000;
    rg.step = paso; rg.max = Math.max(paso, Math.floor(base / paso) * paso);
    if (reset) rg.value = Math.max(paso, Math.round(base * 0.2 / paso) * paso);
    var v = +rg.value; $("ysi-rango-v").textContent = money(v);
    rg.setAttribute("aria-valuetext", money(v) + " al mes");
    var tiles = [[3, "En 3 meses"], [6, "En 6 meses"], [12, "En un año"]].map(function (q) { return '<div><b class="cifra">' + money(v * q[0]) + "</b><span>" + q[1] + "</span></div>"; }).join("");
    var extra = "", pAho = t.ingReal > 0 ? (t.ahorro + v) / t.ingReal : 0;
    if (t.ingReal > 0) extra += "<p>Tu ahorro pasaría de <b>" + pctf(Math.max(0, t.ahorro / t.ingReal)) + "</b> a <b>" + pctf(pAho) + "</b> de lo que entra.</p>";
    var meta = state.metas.find(function (g) { return g.objetivo > g.ahorrado; });
    if (meta && v > 0) { var falta = meta.objetivo - meta.ahorrado, n = Math.ceil(falta / v); extra += "<p>Con solo esto, completarías tu meta " + esc(meta.nombre || "") + " en <b>" + pl2(n, "mes", "meses") + "</b>.</p>"; }
    $("ysi-res-r").innerHTML = '<div class="ysi-tiles">' + tiles + "</div>" + extra;
  }
  $("ysi-cat").addEventListener("change", function () { ysiRango(true); });
  $("ysi-rango").addEventListener("input", function () { ysiRango(false); });
  function ysiCompra() {
    var raw = $("ysi-monto").value, v = prMonto(nrm(raw)) || +String(raw).replace(/\D/g, "") || 0, out = $("ysi-res-c");
    if (!(v > 0)) { out.innerHTML = '<p class="ysi-nota">Escribe el precio y te digo cómo queda tu mes.</p>'; return; }
    var t = totalsOf(cur()), h = hoyPuedes(t), html = "";
    if (h && h.plan) {
      var antes = Math.max(0, h.resto) / h.quedan, despues = Math.max(0, h.resto - v) / h.quedan;
      html += '<div class="ysi-tiles dos"><div><b class="cifra">' + money(redondeoMil(antes)) + '</b><span>Por día, hoy</span></div><div class="' + (despues < antes * 0.7 ? "ojo" : "") + '"><b class="cifra">' + money(redondeoMil(despues)) + "</b><span>Por día, si lo compras</span></div></div>";
    }
    var saldo = t.saldo - v;
    html += saldo >= 0 ? "<p>Te alcanza: El mes cerraría con <b>" + money(saldo) + "</b> disponibles.</p>" : "<p>Este mes no alcanza: Faltarían <b>" + money(-saldo) + "</b>.</p>";
    if (saldo < 0 || (h && h.plan && h.resto - v < 0)) {
      var meses = Math.max(2, Math.ceil(v / Math.max(50000, t.saldo > 0 ? t.saldo : 50000)));
      html += "<p>Una idea: Apartar <b>" + money(Math.ceil(v / meses / 1000) * 1000) + "</b> al mes y comprarlo en " + pl2(meses, "mes", "meses") + ", sin apretarte.</p>";
    }
    out.innerHTML = html;
  }
  $("ysi-monto").addEventListener("input", ysiCompra);
  $("pron-ysi").addEventListener("click", function () { abrirYsi("r"); });
  $("btn-ysi-menu").addEventListener("click", function () { cerrarMenu(); abrirYsi("r"); });

  // --- Carta del domingo: la semana contada como carta (domingo y lunes) ---
  function lunesDe(d) { d = d0(d); var w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d; }
  function semanaGasto(ini) {
    var fin = new Date(ini); fin.setDate(fin.getDate() + 7);
    var tot = 0, cats = {}, dias = {}, n = 0;
    state.movs.forEach(function (x) { var f = parseD(x.f); if (!f || f < ini || f >= fin) return; dias[x.f] = 1; if (x.t !== "g") return; tot += x.m; n++; cats[x.cat] = (cats[x.cat] || 0) + x.m; });
    state.registros.concat(state.sinGasto || []).forEach(function (s2) { var f = parseD(s2); if (f && f >= ini && f < fin) dias[s2] = 1; });
    var top = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; })[0];
    return { tot: tot, n: n, top: top, topV: top ? cats[top] : 0, dias: Object.keys(dias).length };
  }
  function cartaSemana(forzar) {
    var hoy = new Date(), dw = hoy.getDay();
    if (!forzar && dw !== 0 && dw !== 1) return null;
    var ini = lunesDe(hoy); if (dw === 1 || (forzar && dw !== 0 && dw !== 1)) ini.setDate(ini.getDate() - 7);
    var prev = new Date(ini); prev.setDate(prev.getDate() - 7);
    var S = semanaGasto(ini), A = semanaGasto(prev), id = hoyStr(ini);
    if (!forzar && (state.prefs.cartaVista === id || (!S.n && !S.dias))) return null;
    var p = [];
    if (S.n) {
      var dif = A.tot - S.tot;
      p.push("Esta semana gastaste <b>" + money(S.tot) + "</b>" + (A.n ? (dif > 0 ? ", <b>" + money(dif) + " menos</b> que la semana anterior. ¡Qué buen ritmo!" : dif < 0 ? ", " + money(-dif) + " más que la anterior. Pasa; la próxima la equilibramos." : ", igual que la anterior: Constancia pura.") : "."));
      if (S.top) p.push("Lo que más se llevó fue " + esc((catById(S.top) || { name: "Otros" }).name) + ", con " + money(S.topV) + ".");
    } else p.push("Esta semana no anotaste gastos. Si de verdad no gastaste, ¡felicitaciones!");
    p.push(S.dias >= 6 ? "Anotaste " + S.dias + " de 7 días: Tu constancia es admirable." : S.dias >= 3 ? "Anotaste " + S.dias + " de 7 días. Un minuto al día y llegas a los 7." : "Esta semana que viene, ¿probamos anotar algo cada día? Un minuto basta.");
    var t = totalsOf(cur()), h = hoyPuedes(t);
    if (h && h.plan && h.resto > 0) p.push("Para lo que queda del mes tienes " + money(redondeoMil(h.resto / Math.max(1, h.quedan))) + " por día para el día a día.");
    var f1 = new Date(ini), f2 = new Date(ini); f2.setDate(f2.getDate() + 6);
    return { id: id, k: "Semana del " + f1.getDate() + " al " + f2.getDate() + " de " + MESES[f2.getMonth()].toLowerCase(), html: p.map(function (x) { return "<p>" + x + "</p>"; }).join("") };
  }
  function renderCarta(forzar) {
    var c = cartaSemana(forzar), box = $("carta");
    box.hidden = !c; if (!c) return;
    box.dataset.forzada = forzar ? "1" : ""; $("carta-k").textContent = c.k; $("carta-cuerpo").innerHTML = c.html; box.dataset.id = c.id;
  }
  $("carta-ok").addEventListener("click", function () { state.prefs.cartaVista = $("carta").dataset.id; $("carta").hidden = true; $("carta").dataset.forzada = ""; changed(); toast("Nos vemos el próximo domingo."); });
  $("btn-carta-menu").addEventListener("click", function () { cerrarMenu(); irA("inicio"); renderCarta(true); setTimeout(function () { $("carta").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" }); $("carta-ok").focus({ preventScroll: true }); }, 80); });

