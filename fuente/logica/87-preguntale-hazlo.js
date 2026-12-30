  // ===================== Pregúntale propone y tú decides: "Sí, hazlo" (30 de diciembre de 2026) =====================
  // Pregúntale ya no solo explica cómo cambiar algo: Arma el cambio y lo muestra. Nada cambia hasta que la persona toca
  // "Sí, hazlo" (o escribe "sí", "dale"…). Después puede deshacerlo con un toque. Hace cuatro cosas:
  //   1. Subir o bajar el plan de una categoría del mes ("súbele a comida 50 mil", "pon el plan de transporte en 250 mil").
  //   2. Crear una meta ("crea una meta para un viaje de 3 millones").
  //   3. Agregar una cuenta a Por pagar ("recuérdame pagar el gimnasio de 90 mil el 10 de cada mes").
  //   4. Sumarle a una meta ("abona 100 mil a la meta del viaje").
  // Todo pasa en el dispositivo, como cualquier cambio que la persona hace a mano.
  var HZ = { n: 0, props: {}, hechos: {} };
  var HZ_SI = /^(si|sii+|dale|hazlo|si hazlo|si dale|si porfa|si por favor|si claro|claro|claro que si|de una|listo|ok|okey|okay|va|vale|hagale|hagamosle|perfecto|confirmo|asi esta bien|me parece|me sirve|si hagale|si de una|si eso)( porfa| por favor| hazlo| gracias| finti)*$/;
  var HZ_NO = /^(no|nop|nada|mejor no|no gracias|no por ahora|todavia no|aun no|dejalo|dejalo asi|asi dejalo|cancela|cancelalo|olvidalo|no lo hagas|no hagas nada)( gracias| finti| por ahora)*$/;
  var HZ_DESHAZ = /^(deshaz(lo)?|deshacer|devuelvelo|devuelve eso|vuelve a como estaba|dejalo como estaba|me equivoque|quita(lo)? eso|borra(lo)? eso|no era eso)$/;

  function hzMes(k) { var p = String(k).split("-"); return +p[0] === d0().getFullYear() ? MESES[+p[1] - 1] : monthLabel(k).toLowerCase(); }
  function hzCatNombre(id) { var c = catById(id); return c ? c.name : "Otros"; }
  function hzMetaDe(s) {   // la meta que nombra la frase; si solo hay una, esa
    // Si la frase nombra varias ("viaje" está en "Viaje" y en "Viaje de vacaciones"), gana la que tiene todas sus palabras.
    var gs = state.metas || [], pal = function (x) { return nrm(x.nombre || "").split(" ").filter(function (w) { return w.length > 3; }); };
    var l = gs.filter(function (x) { return pal(x).some(function (w) { return new RegExp("\\b" + w).test(s.r); }); });
    if (l.length > 1) l = l.filter(function (x) { return pal(x).every(function (w) { return new RegExp("\\b" + w).test(s.r); }); });
    return l.length === 1 ? l[0] : gs.length === 1 ? gs[0] : null;
  }
  function hzDia(t) {   // "el 5 de cada mes", "cada 15", "los 10": un día del mes, no un monto
    var m = /\b(?:el|los|cada|todos los) (\d{1,2})\b(?! mil)/.exec(t);
    return m && +m[1] >= 1 && +m[1] <= 31 ? +m[1] : 0;
  }
  var HZ_PAGOS = { arriendo: "vivienda", administracion: "vivienda", internet: "servicios", luz: "servicios", agua: "servicios", gas: "servicios", celular: "servicios", plan: "servicios",
    tarjeta: "deudas", cuota: "deudas", credito: "deudas", prestamo: "deudas", colegio: "educacion", universidad: "educacion", matricula: "educacion", gimnasio: "salud", seguro: "salud",
    netflix: "suscripciones", spotify: "suscripciones", moto: "transporte", carro: "transporte", soat: "transporte" };
  function hzPagoNombre(s) {
    var k = Object.keys(HZ_PAGOS).filter(function (w) { return new RegExp("\\b" + w + "\\b").test(s.r); })[0];
    if (k) return { nombre: k === "administracion" ? "Administración" : k === "credito" ? "Crédito" : k === "prestamo" ? "Préstamo" : k === "matricula" ? "Matrícula" : k === "soat" ? "SOAT" : cap(k), cat: HZ_PAGOS[k] };
    var m = /\b(?:pagar|pago de|pago del|pago)\s+(?:el |la |los |las |mi |un |una )?([a-z]{4,})/.exec(s.r);
    return m && !/^(cada|todos|mensual)$/.test(m[1]) ? { nombre: cap(m[1]), cat: prCats(s.t).filter(function (id) { return id !== "ahorro"; })[0] || "otros" } : null;
  }

  // ---------- Cada cambio: Cómo se cuenta, cómo se aplica y cómo se deshace ----------
  function hzPlanFilas(p) { var m = state.meses[p.mes]; return m ? m.gastos.filter(function (r) { return r.cat === p.cat; }) : []; }
  var HZ_TIPOS = {
    plan: {
      aplicar: function (p) {
        var m = state.meses[p.mes]; if (!m) return null;
        var filas = hzPlanFilas(p), antes = filas.map(function (r) { return [r, r.plan]; }), nueva = null;
        var dif = p.monto - filas.reduce(function (a, r) { return a + r.plan; }, 0);
        if (!filas.length) { nueva = { id: rid("g"), concepto: hzCatNombre(p.cat), cat: p.cat, dia: 0, plan: p.monto, real: 0 }; m.gastos.push(nueva); }
        else if (dif >= 0) filas.slice().sort(function (a, b) { return b.plan - a.plan; })[0].plan += dif;
        else filas.slice().sort(function (a, b) { return b.plan - a.plan; }).forEach(function (r) { var q = Math.min(r.plan, -dif); r.plan -= q; dif += q; });
        return function () { antes.forEach(function (x) { x[0].plan = x[1]; }); if (nueva) { var i = m.gastos.indexOf(nueva); if (i > -1) m.gastos.splice(i, 1); } };
      },
      hecho: function (p) { return "Listo: " + hzCatNombre(p.cat) + " queda con " + money(p.monto) + " en " + hzMes(p.mes) + ". Los meses que crees copiando este lo traen igual."; }
    },
    meta: {
      aplicar: function (p) {
        var g = { id: rid("m"), nombre: p.nombre, objetivo: p.objetivo, ahorrado: 0, fecha: p.fecha };
        state.metas.push(g);
        return function () { var i = state.metas.indexOf(g); if (i > -1) state.metas.splice(i, 1); };
      },
      hecho: function (p) { return "Listo: Creé la meta <b>" + esc(p.nombre) + "</b> de " + money(p.objetivo) + " para " + hzMes(p.fecha) + ". La ves en Metas."; }
    },
    pago: {
      aplicar: function (p) {
        var b = { id: rid("p"), nombre: p.nombre, monto: p.monto, f: "mensual", dia: p.dia, fecha: "", cat: catById(p.cat) ? p.cat : "otros", cuenta: "", aviso: 2, creado: hoyStr(), pagos: {} };
        state.porPagar.push(b);
        return function () { var i = state.porPagar.indexOf(b); if (i > -1) state.porPagar.splice(i, 1); };
      },
      hecho: function (p) { return "Listo: <b>" + esc(p.nombre) + "</b> quedó en Por pagar, " + money(p.monto) + " el " + p.dia + " de cada mes. Te aviso 2 días antes."; }
    },
    pagoCambia: {
      aplicar: function (p) {
        var b = state.porPagar.filter(function (x) { return x.id === p.id; })[0]; if (!b) return null;
        var antes = { monto: b.monto, dia: b.dia }; b.monto = p.monto; if (p.dia) b.dia = p.dia;
        return function () { b.monto = antes.monto; b.dia = antes.dia; };
      },
      hecho: function (p) { return "Listo: <b>" + esc(p.nombre) + "</b> queda en " + money(p.monto) + (p.dia ? ", el " + p.dia + " de cada mes" : "") + "."; }
    },
    abono: {
      aplicar: function (p) {
        var g = (state.metas || []).filter(function (x) { return x.id === p.meta; })[0]; if (!g) return null;
        var antes = g.ahorrado; g.ahorrado += p.monto;
        if (antes < g.objetivo && g.ahorrado >= g.objetivo && g.objetivo > 0) { try { celebrar(); } catch (e) {} }
        return function () { g.ahorrado = antes; };
      },
      hecho: function (p) {
        var g = (state.metas || []).filter(function (x) { return x.id === p.meta; })[0];
        return "Listo: " + esc(g ? g.nombre : "Tu meta") + " va en " + money(g ? g.ahorrado : p.monto) + (g && g.objetivo > g.ahorrado ? " de " + money(g.objetivo) + "." : g && g.objetivo ? ". ¡La completaste!" : ".");
      }
    }
  };
  function hzPintar() {   // lo que se ve en la app, después de cambiar algo
    try { changed(); } catch (e) {}
    try { renderAll(); } catch (e) {}
    try { renderMetas(); } catch (e) {}
    try { renderCuentas(); } catch (e) {}
  }

  // ---------- La propuesta: Qué va a cambiar, con "Sí, hazlo" ----------
  function hzProponer(p, html) {
    var id = "hz" + (++HZ.n); HZ.props[id] = p; PR.hazlo = id;
    return html + '<p class="pr-hazlo"><button type="button" class="btn primary" data-hazlo="' + id + '">Sí, hazlo</button><button type="button" class="btn" data-hazlo-no="' + id + '">No, déjalo así</button></p>';
  }
  function hzAplicar(id) {
    var p = HZ.props[id]; if (!p) return null;
    delete HZ.props[id]; if (PR.hazlo === id) PR.hazlo = null;
    var deshacer = null;
    try { deshacer = HZ_TIPOS[p.tipo].aplicar(p); } catch (e) { reportarError("hazlo " + p.tipo + ": " + (e && e.message), e && e.stack, "preguntas"); }
    if (!deshacer) return "<p>No pude hacer ese cambio: Algo cambió mientras tanto. Pregúntame de nuevo.</p>";
    HZ.hechos[id] = deshacer; PR.hazloHecho = id; hzPintar();
    return "<p>" + HZ_TIPOS[p.tipo].hecho(p) + '</p><p class="pr-hazlo"><button type="button" class="btn" data-hazlo-deshacer="' + id + '">Deshacer</button></p>';
  }
  function hzDeshacer(id) {
    var f = HZ.hechos[id]; if (!f) return null;
    delete HZ.hechos[id]; if (PR.hazloHecho === id) PR.hazloHecho = null;
    f(); hzPintar();
    return "<p>Listo, lo dejé como estaba.</p>";
  }
  function hzQuitarBotones(sel) { document.querySelectorAll(sel).forEach(function (b) { var p = b.closest(".pr-hazlo"); if (p) p.remove(); }); }

  // 1. El plan de una categoría
  function hzPlan(s, cat, m) {
    var b = puCatMes(cat), plan = b.plan, nuevo = m;
    var poner = /\b(a|hasta) \d/.test(s.t) || /\b(pon|ponle|ponme|deja|dejale|dejalo|cambia|cambiale|ajusta|ajustale|fija|fijale)\b/.test(s.r);
    if (!poner) nuevo = /\b(baja|bajale|bajar|reduce|reducele|recorta|recortale|quita|quitale|resta|restale)\b/.test(s.r) ? plan - m : plan + m;
    if (nuevo < 0) return { html: "<p>" + cap(prCatNombre(cat)) + " tiene " + money(plan) + " de plan: No le puedo bajar " + money(m) + ".</p>", chips: ["¿Qué categoría puedo recortar?"] };
    if (nuevo === plan) return { html: "<p>" + cap(prCatNombre(cat)) + " ya tiene " + money(plan) + " de plan en " + hzMes(state.mes) + ".</p>", chips: ["¿Cómo voy?"] };
    var dif = nuevo - plan, t = totalsOf(cur()), ing = t.ingPlan || t.ingReal;
    var h = "<p>¿Paso " + esc(prCatNombre(cat)) + " de " + money(plan) + " a <b>" + money(nuevo) + "</b> en " + hzMes(state.mes) + "? Son " + money(Math.abs(dif)) + (dif > 0 ? " más" : " menos") + " al mes.</p>";
    if (dif > 0 && ing > 0 && t.gasPlan + dif > ing) h += "<p>Ojo: Con ese cambio planeas gastar " + money(t.gasPlan + dif - ing) + " más de lo que te entra. Lo ideal es sacarlo de otra categoría.</p>";
    else if (dif < 0) h += "<p>Esos " + money(-dif) + " quedan libres para ahorro o para otra cosa.</p>";
    return { html: hzProponer({ tipo: "plan", cat: cat, mes: state.mes, monto: nuevo }, h), chips: [] };
  }
  // 2. Una meta nueva
  var HZ_METAS = { viaje: "Viaje", paseo: "Paseo", vacaciones: "Vacaciones", carro: "Carro", moto: "Moto", casa: "Casa", apartamento: "Apartamento", celular: "Celular", computador: "Computador",
    matricula: "Matrícula", estudio: "Estudio", boda: "Boda", fiesta: "Fiesta", regalo: "Regalo", emergencia: "Fondo de emergencia", navidad: "Navidad", prima: "Prima" };
  function hzMeta(s) {
    var m = s.montos[0], mes = prLMes(s.t), k = Object.keys(HZ_METAS).filter(function (w) { return new RegExp("\\b" + w + "\\b").test(s.r); })[0];
    if (!m) return null;
    var nombre = k ? HZ_METAS[k] : "Mi meta", n = mes ? mes.n : 12;
    var h = prLPlan(m, mes, false, k ? (k === "vacaciones" ? "las vacaciones" : k === "emergencia" ? "tu fondo de emergencia" : "el " + k) : "").replace(/<p>Créala como meta en Metas[^<]*<\/p>$/, "");
    if (!hasPremium() && (state.metas || []).length >= 1)
      return { html: h + "<p>Con Finti gratis tienes 1 meta y ya la estás usando. Con Premium tienes todas las que quieras.</p>", chips: ["¿Cómo voy con mis metas?"], guia: "premium" };
    var fecha = addMonths(nowKey(), n);
    return { html: hzProponer({ tipo: "meta", nombre: nombre, objetivo: m, fecha: fecha }, h + "<p>¿Creo la meta <b>" + esc(nombre) + "</b> de " + money(m) + " para " + hzMes(fecha) + "?</p>"), chips: [] };
  }
  // 3. Una cuenta nueva en Por pagar
  function hzPago(s) {
    var q = hzPagoNombre(s), m = s.montos[0], dia = hzDia(s.t);
    if (!q || !m || !dia) return null;
    var ya = state.porPagar.filter(function (b) { return nrm(b.nombre).split(" ")[0] === nrm(q.nombre).split(" ")[0]; })[0];
    if (ya) {
      if (ya.monto === m && (ya.dia === dia || ya.f !== "mensual")) return { html: "<p>Ya lo tengo: <b>" + esc(ya.nombre) + "</b>, " + money(ya.monto) + (ya.f === "mensual" ? ", el " + ya.dia + " de cada mes" : "") + ".</p>", chips: ["¿Qué tengo que pagar?"] };
      var nd = ya.f === "mensual" && ya.dia !== dia ? dia : 0;
      return { html: hzProponer({ tipo: "pagoCambia", id: ya.id, nombre: ya.nombre, monto: m, dia: nd }, "<p>Ya tienes <b>" + esc(ya.nombre) + "</b> en Por pagar: " + money(ya.monto) + (ya.f === "mensual" ? ", el " + ya.dia + " de cada mes" : "") + ". ¿Lo cambio a " + money(m) + (nd ? ", el " + nd : "") + "?</p>"), chips: [] };
    }
    return { html: hzProponer({ tipo: "pago", nombre: q.nombre, monto: m, dia: dia, cat: q.cat }, "<p>¿Agrego <b>" + esc(q.nombre) + "</b> a Por pagar: " + money(m) + " el " + dia + " de cada mes? Te aviso 2 días antes, en Inicio y, si activaste los avisos, en el celular.</p>"), chips: [] };
  }
  // 4. Sumarle a una meta
  function hzAbono(s) {
    var m = s.montos[0], gs = state.metas || [];
    if (!gs.length) return { html: "<p>Todavía no tienes metas. Dime para qué quieres ahorrar y cuánto, y la creamos.</p>", chips: ["Crea una meta para un viaje de 2 millones"], guia: "metas" };
    if (!m) return null;
    var g = hzMetaDe(s);
    if (!g) return { html: "<p>¿A cuál meta le sumo " + money(m) + "?</p>", chips: gs.slice(0, 3).map(function (x) { return "Suma " + money(m) + " a la meta " + x.nombre; }) };
    var nuevo = g.ahorrado + m;
    var h = "<p>¿Le sumo <b>" + money(m) + "</b> a " + esc(g.nombre) + "? Pasaría de " + money(g.ahorrado) + " a " + money(nuevo) + (g.objetivo ? " de " + money(g.objetivo) + (nuevo >= g.objetivo ? ": ¡La completas!" : ", el " + prPct(nuevo / g.objetivo) + ".") : ".") + "</p>"
      + "<p>Esto solo anota cuánto llevas; la plata la apartas tú en tu banco.</p>";
    return { html: hzProponer({ tipo: "abono", meta: g.id, monto: m }, h), chips: [] };
  }

  // ---------- Cuándo se propone ----------
  var HZ_VERBO_PLAN = /\b(sube|subele|subir|aumenta|aumentale|suma|sumale|agrega|agregale|baja|bajale|bajar|reduce|reducele|recorta|recortale|quita|quitale|pon|ponle|cambia|cambiale|ajusta|ajustale|deja|dejale|fija|fijale)\b/;
  var PU_CASOS4 = [
    ["hazloPlan", function (s) {
      return HZ_VERBO_PLAN.test(s.r) && s.montos.length > 0 && !!p3Cat(s) && !/\bmeta\b/.test(s.r)
        && (/\b(plan|presupuesto|tope|limite)\b/.test(s.r) || /\b(subele|bajale|ponle|aumentale|recortale|sumale|quitale|reducele|dejale|fijale|ajustale|cambiale)\b/.test(s.r));
    }, function (s) { return hzPlan(s, p3Cat(s), s.montos[0]); }],
    ["hazloPlanSin", function (s) {
      return !s.montos.length && !!p3Cat(s) && !/\bmeta\b/.test(s.r) && s.r.split(" ").length <= 7
        && /^(y )?(subele|bajale|ponle|aumentale|recortale|reducele|sube|baja) (el plan |el presupuesto |el tope )?(a |de |del |en )?(la |el |los |las )?\w+( un poco| mas| menos)?$/.test(s.r);
    }, function (s) { return hzPideMonto(s, p3Cat(s)); }],
    ["hazloAbono", function (s) {
      return /\bmetas?\b/.test(s.r) && /\b(abona|abonale|abonar|abone|abono|suma|sumale|sumar|agrega|agregale|mete|metele|meti|pon|ponle|puse|guarda|guardale|aparta|apartale|aparte|aporte|aporta|aportale|deposita|consigna)\b/.test(s.r)
        && !/\b(crea|creame|crear|nueva|abre|abreme|arma|armame|hazme)\b/.test(s.r);
    }, hzAbono],
    ["hazloMeta", function (s) { return /\b(crea|creame|crear|haz|hazme|abre|abreme|arma|armame|agrega|agregame|ponme) (una )?(nueva )?meta\b/.test(s.r) && s.montos.length > 0; }, hzMeta],
    ["hazloPago", function (s) {
      return s.montos.length > 0 && hzDia(s.t) > 0 && (/\b(recuerdame|recordarme|avisame|acuerdame|me recuerdas|me avisas)\b/.test(s.r) && /\b(pagar|pago|cuota|arriendo|factura|recibo|servicios|vence)\b/.test(s.r)
        || /\b(agrega|agregame|anota|anotame|pon|ponme|mete|crea|creame|registra)\b.*\b(por pagar|pago fijo|cuenta por pagar|recordatorio|cada mes)\b/.test(s.r));
    }, hzPago]
  ];
  PU_CASOS4.forEach(function (c) { var f = c[1], g = c[2]; c[1] = function (s) { return s.r.split(" ").length <= 16 && f(s); }; c[2] = function (s) { return g(s) || null; }; });
  PU_CASOS.unshift.apply(PU_CASOS, PU_CASOS4);
  // Sin el monto, "súbele a comida" pregunta cuánto (en vez de mandar a Movimientos)
  function hzPideMonto(s, cat) {
    var pl = { tipo: "hazloPlan", cat: cat, sube: !/\b(baja|bajale|reduce|reducele|recorta|recortale|quita|quitale)\b/.test(s.r), poner: /\b(pon|ponle|cambia|cambiale|ajusta|ajustale|deja|dejale|fija|fijale)\b/.test(s.r) };
    PR.pulido = pl;
    return { html: "<p>" + cap(prCatNombre(cat)) + " tiene " + money(puCatMes(cat).plan) + " de plan en " + hzMes(state.mes) + ". ¿" + (pl.poner ? "En cuánto lo dejo" : pl.sube ? "Cuánto le subo" : "Cuánto le bajo") + "? Escríbeme el valor, por ejemplo $ 50.000.</p>", chips: [] };
  }
  PU_CASOS.forEach(function (c) {
    if (c[0] !== "subePlan") return;
    var f = c[2];
    c[2] = function (s) { var cat = p3Cat(s); return cat && !s.montos.length ? hzPideMonto(s, cat) : f(s); };
  });
  var _hzContinuar = puContinuar;
  puContinuar = function (pl, texto) {
    if (pl && pl.tipo === "hazloPlan") {
      var mm = prLMontos(texto); if (!mm.length || puT(texto).split(" ").length > 8) return null;
      var r = pl.poner ? "pon " : pl.sube ? "subele " : "bajale ";
      return hzPlan({ t: r + mm[0], r: r }, pl.cat, mm[0]);
    }
    return _hzContinuar(pl, texto);
  };

  // ---------- "Sí", "no" y "deshazlo" escritos ----------
  var _hzResponder = prResponder;
  prResponder = function (texto) {
    var pend = PR.hazlo, hecho = PR.hazloHecho, r = prNorm(texto).replace(/[.,!¡?¿]/g, "").trim(); PR.hazlo = null; PR.hazloHecho = null;
    var h = null;
    if (pend && HZ.props[pend] && HZ_SI.test(r)) { hzQuitarBotones('[data-hazlo="' + pend + '"]'); h = hzAplicar(pend); }
    else if (pend && HZ.props[pend] && HZ_NO.test(r)) { delete HZ.props[pend]; hzQuitarBotones('[data-hazlo="' + pend + '"]'); h = "<p>Listo, no cambio nada.</p>"; }
    else if (hecho && HZ.hechos[hecho] && HZ_DESHAZ.test(r)) { hzQuitarBotones('[data-hazlo-deshacer="' + hecho + '"]'); h = hzDeshacer(hecho); }
    if (!h) return _hzResponder(texto);
    PR.ultIntent = "pulido:hazlo"; PR.ultima = { html: h, intent: "pulido:hazlo" };
    return { html: h, chips: ["¿Cómo voy?"] };
  };
  var _hzReiniciar = window.FinPreguntas.reiniciar;
  window.FinPreguntas.reiniciar = function () { PR.hazlo = null; PR.hazloHecho = null; HZ.props = {}; HZ.hechos = {}; return _hzReiniciar(); };

  // ---------- Los botones ----------
  $("pr-log").addEventListener("click", function (e) {
    var b = e.target.closest("[data-hazlo], [data-hazlo-no], [data-hazlo-deshacer]"); if (!b || PR.ocupado) return;
    var caja = b.closest(".pr-hazlo"), h;
    if (b.dataset.hazlo) h = hzAplicar(b.dataset.hazlo);
    else if (b.dataset.hazloNo) { delete HZ.props[b.dataset.hazloNo]; if (PR.hazlo === b.dataset.hazloNo) PR.hazlo = null; h = "<p>Listo, no cambio nada.</p>"; }
    else h = hzDeshacer(b.dataset.hazloDeshacer);
    if (caja) caja.remove();
    if (!h) return;
    prBurbuja(h, "app"); prChips(["¿Cómo voy?"]); prDesplazar();
  });
