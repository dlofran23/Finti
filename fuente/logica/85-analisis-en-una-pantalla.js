  // ===================== Análisis en una sola pantalla (26 de diciembre de 2026) =====================
  // Responde tres preguntas en orden: cómo cierra el mes (la cifra y su gráfica, que se dibuja en logica/50), en qué se va la
  // plata (un mapa: el tamaño es cuánto, el color es si va dentro del plan) y cómo se reparte lo que entra. Salud y rachas,
  // notas, historial y asesor tienen su propia página (PESTANAS, en logica/84) y se abren desde "Mira más a fondo".
  function mesDeAnalisis(k) { return monthLabel(k).split(" ")[0].toLowerCase(); }
  function renderAnalisis(t) {
    var hoy = new Date(), actual = state.mes === keyOf(hoy), p = parseKey(state.mes), dias = dim(p.y, p.m), d = hoy.getDate();
    // En el mes que corre cuenta también lo que falta por entrar; en uno que ya pasó, solo lo que entró
    var entra = t.ingReal > 0 && !actual ? t.ingReal : Math.max(t.ingReal, t.ingPlan), gasto = t.gasReal, P = actual ? pronostico(t) : null;
    // La misma cuenta de la gráfica, para que las dos digan lo mismo; en los primeros días manda el plan
    var cierre = redondeoMil(P && P.d >= 3 ? P.cierre : entra - Math.max(gasto, actual ? t.gasPlan : gasto)), falta = -cierre, estado, frase;
    if (!(entra > 0) && !(gasto > 0)) { estado = "Empecemos"; frase = "Cuéntame cuánto te entra y en qué gastas, y aquí te digo cómo vas."; }
    else if (cierre >= Math.max(1000, entra * 0.05)) { estado = "Vas bien"; frase = actual ? "Si sigues así, esa plata te sobra el día " + dias + "." : "Esa plata te sobró."; }
    else if (cierre >= 0) { estado = "Vas justo"; frase = actual ? "Llegas al final del mes, pero con poco margen." : "Lo que entró alcanzó justo."; }
    else {
      estado = "Ojo";
      // Solo propone un recorte diario si cabe en lo que falta del día a día
      var porDia = d < dias ? Math.ceil(falta / (dias - d) / 1000) * 1000 : 0;
      frase = !actual ? "Ese mes salió más de lo que entró." : "A este ritmo te faltaría esa plata el día " + dias + ". " +
        (P && P.d >= 3 && porDia && P.flex >= falta ? "Con " + money(porDia) + " menos al día, llegas en cero." : "Miremos juntos qué se puede mover.");
    }
    var vacio = estado === "Empecemos";
    $("an-estado").dataset.estado = estado === "Ojo" ? "ojo" : estado === "Vas justo" ? "justo" : vacio ? "nada" : "bien";
    $("an-k").textContent = vacio ? "Tu mes" : (actual ? "Así cerrarías " : "Así cerraste ") + mesDeAnalisis(state.mes);
    $("an-cierre").textContent = vacio ? "Empecemos" : signed(cierre); $("an-cierre").classList.toggle("cifra", !vacio);
    $("an-v").textContent = actual ? estado : estado === "Ojo" ? "Faltó" : estado === "Vas justo" ? "Justo" : "Bien"; $("an-v").hidden = vacio;
    $("an-frase").textContent = frase;
    $("an-dia").textContent = actual ? "Día " + d + " de " + dias : "";
    var porEntrar = t.ingPlan - t.ingReal, quedan = dias - d + 1;
    $("an-entra").textContent = money(t.ingReal); $("an-falta").textContent = !(entra > 0) ? "Sin ingresos" : porEntrar > 0 ? (actual ? "Faltan " : "Faltaron ") + money(porEntrar) : "Llegó todo";
    $("an-gasto-k").textContent = actual ? "Has gastado" : "Gastaste"; $("an-gasto").textContent = money(gasto); $("an-plan").textContent = t.gasPlan > 0 ? "Plan: " + money(t.gasPlan) : "Sin plan";
    $("an-queda-k").textContent = actual ? "Te queda" : "Quedó";
    $("an-queda").textContent = money(t.saldo); $("an-dias").textContent = actual ? (quedan === 1 ? "Para hoy" : "Para " + plural(quedan, "día")) : "Al cierre";
    $("an-cifras").hidden = vacio; $("pron-ysi").hidden = !actual || vacio;
    renderMapa(t); renderReparto(t); renderMasAnalisis(t);
  }

  // --- El mapa de tu plata: cada cuadro es una categoría y su tamaño es lo que se lleva ---
  var mapaModo = (function () { try { return localStorage.getItem("fintelligente-donut") === "semana" ? "semana" : "mes"; } catch (e) { return "mes"; } })();
  var anListaAbierta = false;
  function byCatSemana() {
    var ini = lunesDe(new Date()), r = {};
    state.movs.forEach(function (x) { if (x.t !== "g") return; var f = parseD(x.f); if (!f || f < ini) return; (r[x.cat] = r[x.cat] || { real: 0, plan: 0 }).real += x.m; });
    return r;
  }
  // Reparte un rectángulo de ancho W y alto H en cuadros proporcionales a los valores (de mayor a menor), lo menos alargados posible
  function cuadros(vals, W, H) {
    var total = vals.reduce(function (s, v) { return s + v; }, 0), esc2 = W * H / total, a = vals.map(function (v) { return v * esc2; });
    var res = [], x = 0, y = 0, w = W, h = H, i = 0;
    var peor = function (fila, lado) { var s = fila.reduce(function (q, v) { return q + v; }, 0); return Math.max.apply(null, fila.map(function (v) { return Math.max(lado * lado * v / (s * s), s * s / (lado * lado * v)); })); };
    while (i < a.length) {
      var lado = Math.min(w, h), fila = [a[i++]];
      while (i < a.length && peor(fila.concat(a[i]), lado) <= peor(fila, lado)) fila.push(a[i++]);
      var grueso = fila.reduce(function (q, v) { return q + v; }, 0) / lado, pos = 0, alto = w >= h;
      fila.forEach(function (v) { var l = v / grueso; res.push(alto ? { x: x, y: y + pos, w: grueso, h: l } : { x: x + pos, y: y, w: l, h: grueso }); pos += l; });
      if (alto) { x += grueso; w -= grueso; } else { y += grueso; h -= grueso; }
    }
    return res;
  }
  // Cómo va una categoría frente a su plan: clase para el color y una frase corta
  function vaCategoria(x) {
    var r = x.plan > 0 ? x.real / x.plan : 0;
    if (x.c.group === "aho") return { c: "aho", t: x.plan > x.real ? "Te faltan " + money(x.plan - x.real) : "¡Ya guardaste lo de este mes!" };
    if (!(x.plan > 0)) return { c: "nada", t: "Sin plan" };
    if (r > 1.0005) return { c: "mal", t: "Te pasaste " + money(x.real - x.plan), mas: x.real - x.plan };
    return { c: "bien", t: r >= 0.999 ? "Completo" : "Te quedan " + money(x.plan - x.real) };
  }
  // En los cuadros angostos la cifra va corta: "$ 329 mil", "$ 1,2 M"
  function corta(v) { return "$\u00a0" + (v >= 1e6 ? (Math.round(v / 1e5) / 10).toString().replace(".", ",") + "\u00a0M" : Math.max(1, Math.round(v / 1000)) + "\u00a0mil"); }
  function renderMapa(t) {
    var actual = state.mes === keyOf(new Date()), semana = actual && mapaModo === "semana", fuente = semana ? byCatSemana() : t.byCat;
    $("mapa-modo").hidden = !actual;
    [].forEach.call($("mapa-modo").querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.dm === (semana ? "semana" : "mes"))); });
    var todas = Object.keys(fuente).map(function (id) { return { c: catById(id) || { id: id, name: "Otros", group: "gus" }, plan: fuente[id].plan, real: fuente[id].real }; })
      .filter(function (x) { return x.real > 0 || x.plan > 0; }).sort(function (a, b) { return b.real - a.real || b.plan - a.plan; });
    var con = todas.filter(function (x) { return x.real > 0; }), total = con.reduce(function (s, x) { return s + x.real; }, 0), ver = con;
    // Un cuadro muy pequeño no se lee ni se toca bien: a partir del séptimo, o por debajo del 4 %, van juntos en "Otras"
    var corte = Math.min(6, con.filter(function (x) { return x.real >= total * 0.04; }).length);
    if (con.length > corte + 1) ver = con.slice(0, corte).concat([{ otras: con.length - corte, real: con.slice(corte).reduce(function (s, x) { return s + x.real; }, 0) }]);
    ver = ver.slice().sort(function (a, b) { return b.real - a.real; });
    $("mapa-v").textContent = money(total); $("mapa-k").textContent = semana ? "esta semana" : actual ? "este mes" : "en " + mesDeAnalisis(state.mes);
    var W = 360, H = 300, q = total > 0 ? cuadros(ver.map(function (x) { return Math.max(x.real, total * 0.045); }), W, H) : [], hay = {};
    $("mapa").classList.toggle("vacio", !ver.length);
    $("mapa").innerHTML = ver.length ? ver.map(function (x, i) {
      var r = q[i], v = x.otras ? { c: "nada", t: "" } : semana ? { c: x.c.group === "aho" ? "aho" : "bien", t: "" } : vaCategoria(x), pc = pctf(x.real / total), nom = x.otras ? "Otras " + x.otras : x.c.name;
      hay[v.c] = 1;
      return '<button type="button" class="mp ' + v.c + '" data-id="' + (x.otras ? "__otras" : esc(x.c.id)) + '" style="left:' + (r.x / W * 100).toFixed(2) + "%;top:" + (r.y / H * 100).toFixed(2) + "%;width:" + (r.w / W * 100).toFixed(2) + "%;height:" + (r.h / H * 100).toFixed(2) + '%;--i:' + i + '"' +
        ' aria-label="' + esc(nom) + ": " + money(x.real) + ", " + pc + " del total." + (v.t ? " " + v.t + "." : "") + '"><span class="mp-in"><svg class="ic" aria-hidden="true"><use href="#c-' + (x.otras ? "otros" : iconoDeCat(x.c.id)) + '"/></svg>' +
        '<span class="mp-n">' + esc(nom) + '</span><b class="cifra mp-v">' + money(x.real) + '</b><b class="cifra mp-corta">' + corta(x.real) + '</b><span class="mp-p">' + (v.mas ? '<i class="cifra">+' + money(v.mas) + "</i>" : pc) + "</span></span></button>";
    }).join("") : "<p>" + (semana ? "Esta semana aún no anotas gastos." : "Cuando anotes tus gastos, aquí verás en qué se va tu plata.") + "</p>";
    // Los colores hablan del plan del mes; en la semana no hay plan que comparar
    $("mapa-ley").hidden = semana || !ver.length;
    [].forEach.call($("mapa-ley").children, function (s) { s.hidden = !hay[s.className]; });
    var lista = semana ? con : todas;
    $("an-todas").hidden = !lista.length; $("an-todas").textContent = anListaAbierta ? "Ocultar la lista" : lista.length === 1 ? "Ver en lista" : "Ver las " + lista.length + " en lista"; $("an-todas").setAttribute("aria-expanded", String(anListaAbierta));
    $("an-lista").hidden = !anListaAbierta || !lista.length;
    $("an-lista").innerHTML = lista.map(function (x) {
      var v = semana ? { c: "bien", t: pctf(x.real / total) + " de la semana" } : vaCategoria(x);
      return '<li><button type="button" class="an-fila" data-cat="' + esc(x.c.id) + '" data-est="' + v.c + '">' + catIcon(x.c.id) + '<span class="an-txt"><b>' + esc(x.c.name) + "</b><small>" + v.t + '</small></span><span class="an-m"><b class="cifra">' + money(x.real) + "</b><small>" +
        (semana ? "" : x.plan > 0 ? "de " + money(x.plan) : pctf(total ? x.real / total : 0)) + "</small></span></button></li>";
    }).join("");
  }
  function abrirListaAnalisis(si) { anListaAbierta = si; vibrar(8); renderMapa(totalsOf(cur())); }
  $("mapa").addEventListener("click", function (e) {
    var b = e.target.closest(".mp"); if (!b) return;
    // Cada categoría tiene su nota (escala pentatónica, siempre suena bien junta)
    sonar("nota", [].indexOf.call($("mapa").children, b));
    if (b.dataset.id !== "__otras") { abrirCategoria(b.dataset.id, b); return; }
    abrirListaAnalisis(true); $("an-todas").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); $("an-todas").focus({ preventScroll: true });
  });
  $("mapa-modo").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-dm]"); if (!b || b.getAttribute("aria-pressed") === "true") return;
    mapaModo = b.dataset.dm; vibrar(8);
    try { localStorage.setItem("fintelligente-donut", mapaModo); } catch (er) {}
    renderMapa(totalsOf(cur()));
  });
  $("an-todas").addEventListener("click", function () { abrirListaAnalisis(!anListaAbierta); });
  $("an-lista").addEventListener("click", function (e) { var b = e.target.closest("[data-cat]"); if (b) { vibrar(8); abrirCategoria(b.dataset.cat, b); } });

  // --- Regla 50/30/20 en una sola barra, con la guía debajo de cada parte ---
  function renderReparto(t) {
    var base = t.ingReal || t.ingPlan, g = [["Necesidades", t.byGroup.nec, 0.5, "nec"], ["Gustos", t.byGroup.gus, 0.3, "gus"], ["Ahorro", Math.max(0, t.ahorro), 0.2, "aho"]]
      .map(function (x) { var s = base > 0 ? x[1] / base : 0; return { n: x[0], v: x[1], g: x[2], c: x[3], s: s, ok: x[3] === "aho" ? s >= x[2] - 0.0005 : s <= x[2] + 0.0005 }; });
    var suma = Math.max(1, g.reduce(function (q, x) { return q + x.s; }, 0));
    $("rule").innerHTML = !(base > 0) ? '<p class="hint">Agrega lo que te entra y te digo cómo se reparte.</p>' :
      '<div class="rep-barra" aria-hidden="true">' + g.map(function (x) { return x.s > 0 ? '<i class="' + x.c + '" style="width:' + (x.s / suma * 100).toFixed(1) + '%"></i>' : ""; }).join("") + "</div>" +
      '<ul class="rep-ley">' + g.map(function (x) {
        return '<li class="' + x.c + '"><span class="rep-n">' + x.n + "</span><b>" + pctf(x.s) + "</b><small>" + (x.c === "aho" ? "Guía: " : "Guía: Hasta ") + pctf(x.g) + (x.c === "aho" ? " o más" : "") + '</small><small class="rep-e' + (x.ok ? " ok" : "") + '">' +
          (x.ok ? "Bien" : plural(Math.max(1, Math.round(Math.abs(x.s - x.g) * 100)), "punto") + (x.c === "aho" ? " de menos" : " de más")) + "</small></li>";
      }).join("") + "</ul>";
    var seen = {}, n = { nec: [], gus: [], aho: [] };
    cats().concat(state.categorias).forEach(function (c) { if (!seen[c.id]) { seen[c.id] = 1; n[c.group].push(c.name.toLowerCase()); } });
    $("rule-legend").textContent = "Necesidades: " + cap(n.nec.join(", ")) + ". Gustos: " + cap(n.gus.join(", ")) + ". Ahorro: " + cap(n.aho.join(", ")) + ", más el saldo que quede libre. Es una guía, no una obligación.";
  }

  // --- "Mira más a fondo": cada fila adelanta lo que hay adentro ---
  function renderMasAnalisis(t) {
    var s = puntaje(t), notas = leerNotas(cur().notas).length, meses = monthKeys().length;
    $("an-mas-salud").textContent = "Puntaje: " + s.score + " de 100, " + s.label.toLowerCase();
    $("an-mas-notas").textContent = notas ? plural(notas, "nota") + " este mes" : "Anota lo que quieras recordar";
    $("an-mas-hist").textContent = meses > 1 ? "Compara tus " + meses + " meses" : "Compara un mes con otro";
    $("an-mas-ase").textContent = "Cuánto puedes disfrutar y cómo cierras el mes";
    $("an-ir-asesor").hidden = !IA_ON;
  }
  // Las páginas de Análisis entran en el historial del navegador, así "atrás" vuelve a la pantalla principal
  var anVolverA = null;
  document.querySelector('[data-view="analisis"]').addEventListener("click", function (e) {
    var b = e.target.closest("[data-an-ir]"); if (!b) return;
    var ir = b.dataset.anIr; vibrar(8);
    if (ir !== "analisis") { anVolverA = b; location.hash = ir; setTimeout(function () { $(PESTANAS[ir][1] + "-tt").focus({ preventScroll: true }); }, 60); return; }
    location.hash = "analisis"; var f = anVolverA; anVolverA = null;
    if (f) setTimeout(function () { f.focus({ preventScroll: true }); f.scrollIntoView({ block: "center" }); }, 60);
  });
