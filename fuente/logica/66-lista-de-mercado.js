  // ===================== Lista de mercado (29 de noviembre de 2026) =====================
  // Escribes lo que vas a comprar ("2 kilos de papa, leche, pan") y te digo cuánto te va a costar: con lo que has
  // pagado tú (Tu canasta) y, si no lo has comprado, con el precio del DANE por kilo. En el súper vas marcando; al
  // final, "Ya compré" abre el registro con el total. Se guarda solo en este teléfono (localStorage).
  var LISTA_KEY = "finti-lista-mercado";
  function listaLeer() { try { var l = JSON.parse(localStorage.getItem(LISTA_KEY) || "[]"); return Array.isArray(l) ? l.filter(function (x) { return x && typeof x.n === "string"; }).slice(0, 80) : []; } catch (e) { return []; } }
  function listaGuardar(l) { try { localStorage.setItem(LISTA_KEY, JSON.stringify(l.slice(0, 80))); } catch (e) {} }
  var LM_NUM = { un: 1, una: 1, uno: 1, medio: .5, media: .5, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, diez: 10, doce: 12 };
  // "2 kilos de papa" → { n: "papa", q: 2, u: "kg" }; "una docena de huevos" → { n: "huevos", q: 12, u: "u" }; "leche" → { n: "leche", q: 1, u: "" }
  function lmEntender(t) {
    t = String(t || "").trim().replace(/\s+/g, " ").slice(0, 60);
    var m = /^(?:(\d+(?:[.,]\d+)?)\s*|(un|una|uno|medio|media|dos|tres|cuatro|cinco|seis|siete|ocho|diez|doce)\s+)?(?:(kilos?|kg|libras?|lb|litros?|lt|l|docenas?|unidades?|paquetes?|bolsas?|latas?|cajas?)\s+)?(?:de\s+)?(.+)$/i.exec(t);
    if (!m || !m[4]) return null;
    var nq = m[1] || m[2], q = nq ? (LM_NUM[nq.toLowerCase()] || parseFloat(nq.replace(",", "."))) : 1, u = (m[3] || "").toLowerCase(), n = m[4].trim();
    if (/^docena/.test(u)) { q = q * 12; u = "u"; }
    else u = /^(kilo|kg)/.test(u) ? "kg" : /^(libra|lb)/.test(u) ? "lb" : /^(litro|lt$|l$)/.test(u) ? "l" : u ? "u" : "";
    if (!(q > 0) || q > 999) q = 1;
    return { id: rid("lm"), n: n.charAt(0).toUpperCase() + n.slice(1), q: q, u: u, hecho: false };
  }
  function lmCant(x) {
    var q = String(x.q).replace(".", ",").replace(/^0,5$/, "medio");
    if (x.u === "kg") return (q === "medio" ? "medio kilo" : q + (x.q === 1 ? " kilo" : " kilos"));
    if (x.u === "lb") return (q === "medio" ? "media libra" : q + (x.q === 1 ? " libra" : " libras"));
    if (x.u === "l") return (q === "medio" ? "medio litro" : q + (x.q === 1 ? " litro" : " litros"));
    return x.q !== 1 ? q + " unidades" : "";
  }
  // Cuánto cuesta un producto de la lista: { v, de: "tuyo"|"dane", lugar }
  function lmPrecio(x, propios, ciudad) {
    var k = canClave(x.n), o = propios.filter(function (p) { return p.k === k || p.k.split(" ")[0] === k.split(" ")[0]; })[0];
    if (o && o.ult && o.ult.pu > 0) {
      var ou = o.ult.unidad, pu = o.ult.pu, peso = ou === "kg" || ou === "lb", v = null;
      var kilo = ou === "lb" ? pu * 2 : pu;
      if ((x.u === "kg" || x.u === "lb") && peso) v = x.q * (x.u === "kg" ? kilo : kilo / 2);
      else if (x.u === "l" && ou === "l") v = x.q * pu;
      else if ((x.u === "u" || !x.u) && !peso && ou !== "l") v = x.q * pu;
      else if (!x.u) v = x.q * pu;
      if (v != null) return { v: Math.round(v / 50) * 50, de: "tuyo", lugar: o.lugares && o.lugares[0] ? o.lugares[0].lugar : (o.ult.lugar || "") };
    }
    var d = sipsaBuscar(x.n)[0];
    if (d && (x.u === "kg" || x.u === "lb" || !x.u)) {
      var g = (ciudad && d.c && d.c[ciudad] && d.c[ciudad][0]) || d.g;
      if (g > 0) return { v: Math.round((x.u ? x.q : 1) * (x.u === "lb" ? g / 2 : g) / 50) * 50, de: "dane", porKilo: !x.u };   // sin unidad: un kilo
    }
    return null;
  }
  // Lo que queda este mes para el mercado: la fila que se llama "Mercado" o, si no, la categoría de alimentación
  function lmPresupuesto() {
    var g = cur().gastos, f = g.filter(function (r) { return /mercado/i.test(r.concepto); });
    if (!f.length) f = g.filter(function (r) { return r.cat === "alimentacion"; });
    if (!f.length) return null;
    var plan = f.reduce(function (a, r) { return a + (r.plan || 0); }, 0), real = f.reduce(function (a, r) { return a + (r.real || 0); }, 0);
    return plan > 0 ? { queda: plan - real, nombre: f.length === 1 ? f[0].concepto : "Alimentación" } : null;
  }
  function pintarLista() {
    var l = listaLeer(), propios = canResumen(400), ciudad = state.prefs.ciudad || "";
    var total = 0, carrito = 0, conPrecio = 0, lugares = {};
    var filas = l.map(function (x, i) { return { x: x, i: i, p: lmPrecio(x, propios, ciudad) }; });
    filas.sort(function (a, b) { return (a.x.hecho ? 1 : 0) - (b.x.hecho ? 1 : 0) || a.i - b.i; });
    filas.forEach(function (f) { if (f.p) { total += f.p.v; conPrecio++; if (f.x.hecho) carrito += f.p.v; if (f.p.lugar) lugares[f.p.lugar] = (lugares[f.p.lugar] || 0) + 1; } });
    var hechos = l.filter(function (x) { return x.hecho; }).length;
    $("lm-lista").innerHTML = filas.map(function (f) {
      var x = f.x, c = lmCant(x), p = f.p;
      return '<li class="lm-item' + (x.hecho ? " hecho" : "") + '" data-id="' + esc(x.id) + '">' +
        '<label class="lm-chk"><input type="checkbox" data-lm-hecho' + (x.hecho ? " checked" : "") + ' aria-label="' + esc(x.n) + ' en el carrito"><i aria-hidden="true"></i></label>' +
        '<span class="lm-n"><b>' + esc(x.n) + "</b>" + (c ? "<small>" + esc(c) + "</small>" : "") + "</span>" +
        '<span class="lm-p">' + (p ? "<b>" + money(p.v) + "</b><small>" + (p.de === "tuyo" ? "lo que pagaste" : p.porKilo ? "DANE, 1 kilo" : "DANE") + "</small>" : "<small>sin precio</small>") + "</span>" +
        '<button type="button" class="icon-btn lm-x" data-lm-quitar aria-label="Quitar ' + esc(x.n) + '"><svg class="ic"><use href="#i-x"/></svg></button></li>';
    }).join("");
    var pr = lmPresupuesto(), h;
    if (!l.length) h = '<div class="lm-vacia"><b>Tu lista está vacía</b><span>Escribe lo que necesitas, separado por comas, o toca lo que más compras.</span></div>';
    else {
      h = (conPrecio ? '<span class="lm-k">Te va a costar unos</span><b class="lm-v">' + money(total) + "</b>" +
        '<span class="lm-s">' + (conPrecio < l.length ? "Con precio " + conPrecio + " de " + l.length + " productos." : plural(l.length, "producto") + ".") + "</span>"
        : '<span class="lm-k">' + plural(l.length, "producto") + '</span><b class="lm-v lm-v-sin">Aún sin precios</b><span class="lm-s">Cuando anotes lo que pagas en el mercado, aprendo cuánto te cuesta cada cosa.</span>') +
        '<div class="lm-barra" role="progressbar" aria-label="En el carrito" aria-valuemin="0" aria-valuemax="' + l.length + '" aria-valuenow="' + hechos + '"><i style="--w:' + (l.length ? Math.round(hechos / l.length * 100) : 0) + '%"></i></div>' +
        '<span class="lm-s">' + (hechos ? "En el carrito: " + hechos + " de " + l.length + (carrito ? " (" + money(carrito) + ")" : "") + "." : "Ve marcando lo que echas al carrito.") + "</span>";
      if (pr && total > 0) h += '<span class="lm-pres ' + (pr.queda >= total ? "ok" : "no") + '">' + (pr.queda >= total ? "Te alcanza: en " + esc(pr.nombre) + " te quedan " + money(pr.queda) + "." : pr.queda > 0 ? "En " + esc(pr.nombre) + " te quedan " + money(pr.queda) + ": Empieza por lo que más necesitas." : "Este mes ya usaste lo de " + esc(pr.nombre) + "; esta compra va por encima.") + "</span>";
      var mejor = Object.keys(lugares).sort(function (a, b) { return lugares[b] - lugares[a]; })[0];
      if (mejor && lugares[mejor] >= 2) h += '<span class="lm-s">Donde más te rinde: <b>' + esc(mejor) + "</b>.</span>";
    }
    $("lm-total").innerHTML = h;
    $("lm-acc").hidden = !l.length;
    var ya = l.map(function (x) { return canClave(x.n); });
    $("lm-sugeridos").innerHTML = propios.sort(function (a, b) { return b.veces - a.veces; }).filter(function (o) { return ya.indexOf(o.k) < 0; }).slice(0, 6)
      .map(function (o) { return '<button type="button" class="chip-btn" data-lm-sug="' + esc(canNombre(o.n)) + '">+ ' + esc(canNombre(o.n)) + "</button>"; }).join("");
    return { total: total, carrito: carrito, n: l.length, hechos: hechos };
  }
  function listaAgregar(texto) {
    var l = listaLeer(), ya = l.map(function (x) { return canClave(x.n); }), n = 0;
    String(texto || "").split(/,|\n|\by\b/).forEach(function (t) { var x = lmEntender(t); if (x && ya.indexOf(canClave(x.n)) < 0) { l.push(x); ya.push(canClave(x.n)); n++; } });
    listaGuardar(l); return n;
  }
  function abrirLista() {
    $("menu-mas").hidden = true;
    openDlg("dlg-lista", "#lm-nuevo");
    pintarLista();
    if (!SIPSA.d) sipsaCargar().then(pintarLista, function () {});
  }
  $("lm-form").addEventListener("submit", function (e) {
    e.preventDefault(); var v = $("lm-nuevo").value; if (!v.trim()) return;
    listaAgregar(v); $("lm-nuevo").value = ""; pintarLista(); sonar && sonar("soplo");
  });
  $("lm-sugeridos").addEventListener("click", function (e) { var b = e.target.closest("[data-lm-sug]"); if (b) { listaAgregar(b.dataset.lmSug); pintarLista(); } });
  $("lm-lista").addEventListener("change", function (e) {
    var li = e.target.closest(".lm-item"); if (!li || !e.target.matches("[data-lm-hecho]")) return;
    var l = listaLeer(), x = l.filter(function (y) { return y.id === li.dataset.id; })[0]; if (!x) return;
    x.hecho = e.target.checked; listaGuardar(l);
    if (x.hecho && navigator.vibrate && state.prefs.sonidos) try { navigator.vibrate(8); } catch (er) {}
    var r = pintarLista(); if (r.n && r.hechos === r.n) toast("¡Listo, ya tienes todo!");
  });
  $("lm-lista").addEventListener("click", function (e) {
    if (!e.target.closest("[data-lm-quitar]")) return;
    var id = e.target.closest(".lm-item").dataset.id; listaGuardar(listaLeer().filter(function (x) { return x.id !== id; })); pintarLista();
  });
  $("lm-limpiar").addEventListener("click", function () { listaGuardar(listaLeer().filter(function (x) { return !x.hecho; })); pintarLista(); });
  $("lm-donde").addEventListener("click", function () {
    var t = listaLeer().filter(function (x) { return !x.hecho; }).map(function (x) { return x.n; }).slice(0, 12).join(", ");
    closeDlg("dlg-lista"); abrirDonde(t); if (t) pintarDonde();
  });
  $("lm-compre").addEventListener("click", function () {
    var r = pintarLista(), m = r.carrito || r.total;
    closeDlg("dlg-lista"); abrirRegistro("gasto");
    $("add-texto").value = "mercado" + (m ? " " + m : ""); addEntender();
    toast(m ? "Ajusta el monto si en la caja fue distinto." : "Escribe cuánto pagaste.");
  });
  $("btn-lista-menu").addEventListener("click", abrirLista);
  $("dc-a-lista").addEventListener("click", function () {
    var t = $("dc-lista").value; if (t.trim()) listaAgregar(t);
    closeDlg("dlg-donde"); abrirLista();
  });

  // Pregúntale: "agrega leche y pan a la lista", "¿qué hay en mi lista?", "¿cuánto me cuesta la lista?"
  PR_R.listaAgregar = function (q) {
    PR.ctx = null;
    var m = /(?:agrega|agregame|anota|anotame|pon|ponme|apunta|anade|mete|incluye) (.+?) (?:a|en) (?:la|mi) lista/.exec(q.texto || "");
    var n = m ? listaAgregar(m[1]) : 0, r = pintarLista();
    return { html: (n ? "<p>Listo, agregué " + plural(n, "producto") + " a tu lista de mercado." : "<p>Eso ya estaba en tu lista.") + (r.total ? " Va en unos <b>" + money(r.total) + "</b>." : "") + "</p>" +
      '<p><button type="button" class="pr-chip" data-pr-lista>Ver mi lista</button></p>', chips: ["¿Qué hay en mi lista?"] };
  };
  PR_R.listaVer = function () {
    PR.ctx = null;
    var l = listaLeer(), r = pintarLista();
    if (!l.length) return { html: "<p>Tu lista de mercado está vacía. Dime, por ejemplo, \"agrega papa, leche y pan a la lista\".</p>", chips: [] };
    var falta = l.filter(function (x) { return !x.hecho; });
    return { html: "<p>En tu lista tienes " + plural(l.length, "producto") + (r.total ? " y te va a costar unos <b>" + money(r.total) + "</b>" : "") + ".</p>" +
      (falta.length ? "<p>Te falta: " + cap(falta.slice(0, 10).map(function (x) { return esc(x.n.toLowerCase()); }).join(", ")) + (falta.length > 10 ? "…" : "") + ".</p>" : "<p>¡Ya tienes todo en el carrito!</p>") +
      '<p><button type="button" class="pr-chip" data-pr-lista>Abrir la lista</button></p>', chips: [] };
  };
  PR_INT.splice(1, 0,
    ["listaAgregar", /(?:agrega|agregame|anota|anotame|pon|ponme|apunta|anade|mete|incluye) .+ (?:a|en) (?:la|mi) lista\b/],
    ["listaVer", /(?:que (?:hay|tengo|llevo|me falta) (?:en|de) (?:la|mi) lista|(?:mi|la) lista de (?:mercado|compras)|cuanto (?:me )?(?:cuesta|vale|va a costar|sale) (?:la|mi) lista)/]
  );
  PR_EJ.push("¿Qué hay en mi lista de mercado?");
  $("pr-log").addEventListener("click", function (e) { if (e.target.closest("[data-pr-lista]")) abrirLista(); });
  window.__lista = { entender: lmEntender, precio: lmPrecio, clave: canClave }; // usado en pruebas
