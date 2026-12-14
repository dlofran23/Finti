  // ===================== Tu mes contado y Tu año contado: historias con música (14-dic-2026) =====================
  // Diseño propio de Finti: la noche, el sello que sale como un sol, constelaciones de semanas, velitas para la racha
  // y un frasco que se llena con el ahorro. Todo se calcula en el dispositivo y la música también se compone aquí, con
  // Web Audio: no hay archivos de audio, ni licencias de terceros, ni nada que salga del teléfono. La melodía nace de
  // los números de la persona (el ahorro de cada mes dibuja su contorno), así que cada canción es distinta.
  // Al compartir se arma una imagen sin montos: solo porcentajes, el estilo y los logros.

  var HI = null;
  var DIAS_SEM = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var LOGO_VIVO = '<svg class="logo-vivo lv-sello" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.7" fill="#F4F4F2"/><path d="M8 20.7 16 12l8 8.7" fill="none" stroke="#0B0D12" stroke-width="3.7" stroke-linecap="square"/><rect x="14.3" y="22.7" width="3.4" height="3.4" fill="#3562F5"/></svg>';   // el sello (10-dic-2026)

  // ---------- Los números de la historia ----------
  function hiNombreCat(id) { return (catById(id) || { name: "Otros" }).name; }
  function hiFechaCorta(d) { return d.getDate() + " de " + MESES[d.getMonth()]; }
  function hiDatos(keys, anio) {
    var R = resumenPeriodo(keys), hoy = new Date(), hoyS = hoyStr(hoy);
    var enPeriodo = function (f) { return keys.indexOf(String(f).slice(0, 7)) > -1; };
    var gs = state.movs.filter(function (x) { return x.t === "g" && x.cat !== "ahorro" && enPeriodo(x.f); });
    var totalMovs = gs.reduce(function (s, x) { return s + x.m; }, 0);
    // Semanas de lunes a domingo, completas y dentro del periodo
    var sem = {};
    gs.forEach(function (x) {
      var d = parseD(x.f), l = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7), k = hoyStr(l);
      var o = sem[k] || (sem[k] = { k: k, ini: l, m: 0, n: 0 }); o.m += x.m; o.n++;
    });
    var semanas = Object.keys(sem).sort().map(function (k) { return sem[k]; });
    var completas = semanas.filter(function (s) {
      var fin = new Date(s.ini.getFullYear(), s.ini.getMonth(), s.ini.getDate() + 6);
      return s.n >= 3 && enPeriodo(hoyStr(s.ini)) && enPeriodo(hoyStr(fin)) && hoyStr(fin) < hoyS;
    });
    var mejorSemana = null;
    if (completas.length >= 3) {
      var ord = completas.map(function (s) { return s.m; }).sort(function (a, b) { return a - b; }), med = ord[Math.floor(ord.length / 2)];
      var min = completas.reduce(function (a, s) { return !a || s.m < a.m ? s : a; }, null);
      if (med > 0 && min.m < med * 0.9) {
        var fin = new Date(min.ini.getFullYear(), min.ini.getMonth(), min.ini.getDate() + 6);
        mejorSemana = { ini: min.ini, fin: fin, menos: 1 - min.m / med, idx: semanas.indexOf(min),
          txt: min.ini.getMonth() === fin.getMonth() ? "del " + min.ini.getDate() + " al " + hiFechaCorta(fin) : "del " + hiFechaCorta(min.ini) + " al " + hiFechaCorta(fin) };
      }
    }
    // Días de la semana: dónde se va más la plata
    var dow = [0, 0, 0, 0, 0, 0, 0], franjas = { madrugada: 0, "mañana": 0, mediodía: 0, tarde: 0, noche: 0 }, conHora = 0, quincena = 0, finde = 0;
    gs.forEach(function (x) {
      var d = parseD(x.f), dd = d.getDate(), wd = d.getDay(); dow[wd] += x.m;
      if (wd === 0 || wd === 6) finde += x.m;
      if (dd <= 1 || (dd >= 14 && dd <= 16) || dd >= 29) quincena += x.m;
      if (x.h >= 0) { conHora++; franjas[x.h < 5 ? "madrugada" : x.h < 12 ? "mañana" : x.h < 15 ? "mediodía" : x.h < 19 ? "tarde" : "noche"] += x.m; }
    });
    var diaTop = dow.indexOf(Math.max.apply(null, dow));
    var franja = conHora >= 10 ? Object.keys(franjas).sort(function (a, b) { return franjas[b] - franjas[a]; })[0] : "";
    // Lo que cambió: en el año, primera mitad frente a la segunda; en el mes, frente al mes anterior
    var antes = [], despues = [];
    var conDatos = keys.filter(function (k) { var t = totalsOf(state.meses[k]); return t.gasReal > 0; });
    if (anio && conDatos.length >= 4) { var h = Math.floor(conDatos.length / 2); antes = conDatos.slice(0, h); despues = conDatos.slice(h); }
    else if (!anio) { var ks = monthKeys(), i0 = ks.indexOf(keys[0]); if (i0 > 0 && totalsOf(state.meses[ks[i0 - 1]]).gasReal > 0) { antes = [ks[i0 - 1]]; despues = keys; } }
    var crecio = null, bajo = null;
    if (antes.length) {
      var prom = function (lista, c) { return lista.reduce(function (s, k) { var b = totalsOf(state.meses[k]).byCat[c]; return s + (b ? b.real : 0); }, 0) / lista.length; };
      var base = antes.reduce(function (s, k) { return s + totalsOf(state.meses[k]).gasReal; }, 0) / antes.length;
      cats().forEach(function (c) {
        if (c.id === "ahorro") return;
        var a = prom(antes, c.id), b = prom(despues, c.id);
        if (a < base * 0.03 || a <= 0) return;
        var r = (b - a) / a, o = { id: c.id, a: a, b: b, r: r, d: b - a };
        if (r >= 0.15 && (!crecio || o.d > crecio.d)) crecio = o;
        if (r <= -0.1 && (!bajo || o.d < bajo.d)) bajo = o;
      });
    }
    // Metas
    var metas = state.metas.filter(function (g) { return g.objetivo > 0; }).map(function (g) { return { n: g.nombre || "Tu meta", p: Math.min(1, g.ahorrado / g.objetivo) }; })
      .sort(function (a, b) { return b.p - a.p; });
    // Contorno de la canción: el ahorro de cada mes (o el gasto de cada semana en un mes)
    var contorno = anio ? keys.map(function (k) { var t = totalsOf(state.meses[k]); return t.ingReal > 0 ? t.ahorro / t.ingReal : 0; })
      : semanas.map(function (s) { return -s.m; });
    var diasPeriodo = anio ? Math.max(1, Math.round((Math.min(hoy, new Date(+keys[0].slice(0, 4), 11, 31)) - new Date(+keys[0].slice(0, 4), 0, 1)) / 864e5) + 1)
      : (function () { var p = parseKey(keys[0]), dm = new Date(p.y, p.m, 0).getDate(); return keys[0] === keyOf(hoy) ? hoy.getDate() : dm; })();
    var D = { R: R, anio: !!anio, keys: keys, gs: gs.length, total: totalMovs, semanas: semanas, mejorSemana: mejorSemana, dow: dow, diaTop: diaTop,
      franja: franja, finde: totalMovs ? finde / totalMovs : 0, quincena: totalMovs ? quincena / totalMovs : 0, crecio: crecio, bajo: bajo,
      antesTxt: anio ? "la primera mitad del año" : antes.length ? MESES[parseKey(antes[0]).m - 1] : "", metas: metas, contorno: contorno, diasPeriodo: diasPeriodo };
    D.estilo = hiEstilo(D);
    return D;
  }
  // El estilo con la plata: un retrato amable, nunca un regaño
  var HI_ESTILOS = {
    hormiga: { n: "Espíritu hormiga", ic: "i-sprout", d: "Poquito a poco, sin afán y sin pausa. Tu constancia es tu superpoder." },
    brujula: { n: "Brújula del plan", ic: "i-target", d: "Haces un plan y lo sigues. Muy poca gente logra eso." },
    quincena: { n: "Ritmo de quincena", ic: "i-cal", d: "Tu plata baila al ritmo de la quincena y tú llevas el paso." },
    finde: { n: "Corazón de fin de semana", ic: "i-flame", d: "Entre semana, juicio; el fin de semana, vida. Y está bien si cabe en el plan." },
    sabor: { n: "Paladar explorador", ic: "i-store", d: "Lo tuyo es comer rico y salir. Que la plata te acompañe en eso." },
    chispa: { n: "Chispa que arranca", ic: "i-chispa", d: "Empezaste a mirar tu plata de frente. Ese es el paso que más cuesta." }
  };
  function hiEstilo(D) {
    var R = D.R, top = R.cats[0], pts = {};
    var constancia = R.dias / Math.max(1, D.diasPeriodo);
    if (R.pAho >= 0.12 && constancia >= 0.35) pts.hormiga = 1 + R.pAho + constancia;
    if (R.conPlan >= 3 && R.dentroN / R.conPlan >= 0.6) pts.brujula = 0.8 + R.dentroN / R.conPlan;
    if (D.quincena >= 0.38) pts.quincena = 0.6 + D.quincena * 2;
    if (D.finde >= 0.4) pts.finde = 0.6 + D.finde * 2;
    if (top && (top.id === "alimentacion" || top.id === "ocio") && R.total && top.real / R.total >= 0.3) pts.sabor = 0.7 + top.real / R.total;
    var id = Object.keys(pts).sort(function (a, b) { return pts[b] - pts[a]; })[0] || "chispa", E = HI_ESTILOS[id];
    var rasgos = [];
    if (D.gs >= 8) rasgos.push("Tu día fuerte: " + cap(DIAS_SEM[D.diaTop]));
    if (D.franja) rasgos.push("Gastas más " + (D.franja === "mediodía" ? "al mediodía" : D.franja === "madrugada" ? "de madrugada" : "en la " + D.franja));
    if (R.estrella) rasgos.push("Estrella: " + hiNombreCat(R.estrella.id));
    if (R.racha > 2) rasgos.push("Racha de " + R.racha + " días");
    if (R.pAho > 0) rasgos.push("Ahorraste " + pctf(R.pAho));
    return { id: id, n: E.n, ic: E.ic, d: E.d, rasgos: rasgos.slice(0, 3) };
  }

  // ---------- Piezas de cada escena ----------
  function hiLetras(txt) {   // cada letra entra a su tiempo
    return String(txt).split("").map(function (ch, i) { return ch === " " ? " " : '<span class="hi-l" style="--i:' + i + '">' + esc(ch) + "</span>"; }).join("");
  }
  function hiCuenta(n, txt) { return '<b class="hi-cuenta" data-cuenta="' + n + '">' + esc(txt == null ? String(n) : txt) + "</b>"; }
  function hiAnillos(R) {
    var top = R.cats.slice(0, 4), radios = [96, 76, 56, 36], svg = "";
    top.forEach(function (o, i) {
      var r = radios[i], C = 2 * Math.PI * r, p = R.total ? o.real / R.total : 0;
      svg += '<circle cx="120" cy="120" r="' + r + '" class="hi-orbita"/>' +
        '<circle cx="120" cy="120" r="' + r + '" fill="none" stroke="' + catColor(o.id) + '" stroke-width="12" stroke-linecap="round" transform="rotate(-90 120 120)" ' +
        'stroke-dasharray="0 ' + C.toFixed(1) + '" data-d="' + Math.max(2, p * C - 2).toFixed(1) + " " + C.toFixed(1) + '" style="transition-delay:' + (0.25 + i * 0.28) + 's"/>';
    });
    return '<svg class="hi-anillos" viewBox="0 0 240 240" aria-hidden="true">' + svg + '<g class="hi-anillos-sello" transform="translate(104 104)">' +
      '<circle cx="16" cy="16" r="14.7" fill="#F4F4F2"/><path d="M8 20.7 16 12l8 8.7" fill="none" stroke="#0B0D12" stroke-width="3.7"/><rect x="14.3" y="22.7" width="3.4" height="3.4" fill="#3562F5"/></g></svg>' +
      '<ul class="hi-lista">' + top.map(function (o, i) { return '<li style="--c:' + catColor(o.id) + ";--i:" + i + '"><i></i><span>' + esc(hiNombreCat(o.id)) + "</span><b>" + pctf(R.total ? o.real / R.total : 0) + "</b></li>"; }).join("") + "</ul>";
  }
  function hiConstelacion(D) {
    var s = D.semanas, max = Math.max.apply(null, s.map(function (x) { return x.m; }).concat([1])), cols = D.anio ? 13 : 7;
    return '<div class="hi-constelacion" style="--cols:' + cols + '" aria-hidden="true">' + s.map(function (x, i) {
      var mejor = D.mejorSemana && i === D.mejorSemana.idx;
      return '<i class="' + (mejor ? "hi-mejor" : "") + '" style="--s:' + (0.35 + 0.65 * x.m / max).toFixed(2) + ";--i:" + i + '"></i>';
    }).join("") + "</div>";
  }
  function hiDias(D) {
    var max = Math.max.apply(null, D.dow.concat([1])), orden = [1, 2, 3, 4, 5, 6, 0];
    return '<div class="hi-dias" aria-hidden="true">' + orden.map(function (d) {
      return '<span class="' + (d === D.diaTop ? "hi-top" : "") + '" data-dia="' + d + '"><i style="--h:' + (D.dow[d] / max).toFixed(3) + '"></i><small>' + DIAS_SEM[d].charAt(0).toUpperCase() + "</small></span>";
    }).join("") + "</div>";
  }
  function hiCambio(o, sube, D) {
    var max = Math.max(o.a, o.b) || 1;
    return '<div class="hi-cambio ' + (sube ? "sube" : "baja") + '" style="--c:' + catColor(o.id) + '">' + catIcon(o.id) +
      '<b class="hi-cambio-n">' + esc(hiNombreCat(o.id)) + '</b><div class="hi-par" aria-hidden="true"><i style="--h:' + (o.a / max).toFixed(3) + '"></i><i style="--h:' + (o.b / max).toFixed(3) + '"></i></div>' +
      '<span class="hi-cambio-p">' + (sube ? "+" : "−") + pctf(Math.abs(o.r)) + "</span><small>" + (sube ? "Creció" : "Bajó") + "</small></div>";
  }
  function hiVelitas(n) {
    var k = Math.max(1, Math.min(n, 31)), h = "";
    for (var i = 0; i < k; i++) h += '<i style="--i:' + i + '"><b></b></i>';
    return '<div class="hi-velitas" aria-hidden="true">' + h + "</div>";
  }
  function hiFrasco(p) {
    var nivel = Math.max(0.04, Math.min(1, p / 0.4)), y = 196 - 150 * nivel, y20 = 196 - 150 * 0.5;
    return '<svg class="hi-frasco" viewBox="0 0 160 220" aria-hidden="true"><defs><clipPath id="hi-fr-c"><path d="M38 46h84v6c10 8 16 20 16 34v96q0 18-18 18H40q-18 0-18-18V86c0-14 6-26 16-34z"/></clipPath></defs>' +
      '<g clip-path="url(#hi-fr-c)"><g class="hi-liquido" style="--y:' + y.toFixed(1) + 'px"><path class="hi-ola" d="M-160 0q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V240H-160z"/></g></g>' +
      '<path d="M38 46h84v6c10 8 16 20 16 34v96q0 18-18 18H40q-18 0-18-18V86c0-14 6-26 16-34z" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="4"/>' +
      '<rect x="34" y="30" width="92" height="16" rx="5" fill="rgba(255,255,255,.85)"/>' +
      '<line x1="22" x2="138" y1="' + y20 + '" y2="' + y20 + '" stroke="#fff" stroke-width="2" stroke-dasharray="5 5" opacity=".7"/><text x="140" y="' + (y20 - 6) + '" text-anchor="end" class="hi-fr-t">Meta 20 %</text></svg>';
  }
  function hiMetas(l) {
    return '<div class="hi-metas">' + l.slice(0, 3).map(function (g, i) {
      var C = 2 * Math.PI * 34;
      return '<div class="hi-meta" style="--i:' + i + '"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" class="hi-orbita"/><circle cx="40" cy="40" r="34" fill="none" stroke="' + (g.p >= 1 ? "#2ee6a8" : "#8fb0ff") +
        '" stroke-width="8" stroke-linecap="round" transform="rotate(-90 40 40)" stroke-dasharray="0 ' + C.toFixed(1) + '" data-d="' + Math.max(1, g.p * C).toFixed(1) + " " + C.toFixed(1) + '" style="transition-delay:' + (0.3 + i * 0.25) + 's"/></svg>' +
        "<b>" + (g.p >= 1 ? "¡Lista!" : pctf(g.p)) + "</b><small>" + esc(g.n) + "</small></div>";
    }).join("") + "</div>";
  }

  // ---------- Las escenas ----------
  function hiEscenas(D, titulo, sub) {
    var R = D.R, anio = D.anio, periodo = anio ? "este año" : "este mes", esc2 = [], top = R.cats[0];
    // 1. Portada: el sello sale como un sol sobre el horizonte
    esc2.push({ id: "portada", c: "#2e5bff", en: 0, ms: 6500, h: '<div class="hi-horizonte" aria-hidden="true"><div class="hi-rayos"></div><div class="hi-sol">' + LOGO_VIVO + "</div></div>" +
      '<p class="hi-k">' + sub + '</p><h2 id="hi-t" class="hi-titulo">' + hiLetras(titulo) + "</h2><p>" +
      (R.movsN ? "Anotaste " + hiCuenta(R.movsN, fmtMiles(R.movsN)) + " " + (R.movsN === 1 ? "movimiento" : "movimientos") + (anio ? " en " + pl2(D.keys.length, "mes", "meses") : "") + ". Ponte cómodo, que te lo cuento con música." : "Ponte cómodo, que te lo cuento con música.") + "</p>" });
    // 2. Un juego: ¿qué día se va más la plata?
    if (D.gs >= 8) {
      var ops = [D.diaTop], porPeso = [0, 1, 2, 3, 4, 5, 6].sort(function (a, b) { return D.dow[b] - D.dow[a]; });
      ops.push(porPeso[1]); ops.push(porPeso[6] === D.diaTop ? porPeso[5] : porPeso[6]);
      ops.sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); });
      esc2.push({ id: "juego", c: "#8a5cff", en: 1, ms: 11000, juego: true, h: '<p class="hi-k">Un juego rápido</p><h2 class="hi-pregunta">¿Qué día de la semana se te va más la plata?</h2>' +
        '<div class="hi-opciones" role="group" aria-label="Elige un día">' + ops.map(function (d) { return '<button type="button" class="hi-op" data-op="' + d + '">' + cap(DIAS_SEM[d]) + "</button>"; }).join("") + "</div>" +
        hiDias(D) + '<p class="hi-res" id="hi-res"></p>' });
    }
    // 3. En qué se fue: órbitas alrededor del sello
    if (R.cats.length) {
      var pTop = R.total ? top.real / R.total : 0, unoDe = pTop >= 0.2 ? Math.round(1 / pTop) : 0;
      esc2.push({ id: "orbitas", c: catColor(top.id), en: 2, ms: 7000, h: '<p class="hi-k">En qué se fue tu plata</p>' + hiAnillos(R) +
        "<p>" + esc(hiNombreCat(top.id)) + " fue lo que más se llevó " + periodo + (unoDe >= 2 ? ": Uno de cada " + unoDe + " pesos." : ".") + "</p>" });
    }
    // 4. La semana más liviana, como la estrella más brillante de una constelación
    if (D.mejorSemana) {
      esc2.push({ id: "semana", c: "#19c3a0", en: 2, ms: 7000, h: '<p class="hi-k">Tu semana más liviana</p>' + hiConstelacion(D) +
        '<h2 class="hi-big">' + hiCuenta(Math.round(D.mejorSemana.menos * 100), pctf(D.mejorSemana.menos)) + ' <span class="hi-big-s">menos</span></h2>' +
        "<p>Fue la semana " + esc(D.mejorSemana.txt) + ". Gastaste eso menos que en una semana normal.</p><p class=\"hi-peq\">¿Te acuerdas qué hiciste distinto? Vale la pena repetirlo.</p>" });
    }
    // 5. Lo que cambió
    if (D.crecio || D.bajo) {
      var frente = anio ? " en la segunda mitad del año" : " frente a " + D.antesTxt;
      var fr = D.crecio ? esc(hiNombreCat(D.crecio.id)) + " creció " + pctf(D.crecio.r) + frente + "." : "";
      if (D.bajo) fr += (fr ? " " : "") + esc(hiNombreCat(D.bajo.id)) + " bajó " + pctf(-D.bajo.r) + (D.crecio ? "" : frente) + ". ¡Eso es ganarle a la costumbre!";
      esc2.push({ id: "cambio", c: D.crecio ? catColor(D.crecio.id) : "#19c3a0", en: 3, ms: 7500, h: '<p class="hi-k">Lo que cambió</p><div class="hi-cambios">' +
        (D.crecio ? hiCambio(D.crecio, true, D) : "") + (D.bajo ? hiCambio(D.bajo, false, D) : "") + "</div><p>" + fr + "</p>" +
        (D.crecio ? '<p class="hi-peq">No es un regaño: Es la primera que miraríamos juntos ' + (anio ? "en " + (+D.keys[0].slice(0, 4) + 1) : "el próximo mes") + ".</p>" : "") });
    }
    // 6. La categoría estrella
    if (R.estrella) {
      var e = R.estrella, ne = hiNombreCat(e.id), menos = 1 - e.real / e.plan;
      esc2.push({ id: "estrella", c: catColor(e.id), en: 3, ms: 6500, h: '<p class="hi-k">Tu categoría estrella</p><div class="hi-estrella">' +
        '<svg class="hi-estrella-svg" viewBox="0 0 200 200" aria-hidden="true"><path d="M100 10l25 60 65 5-50 42 16 63-56-35-56 35 16-63-50-42 65-5z"/></svg>' + catIcon(e.id) + "</div>" +
        '<h2 class="hi-big' + (ne.length > 9 ? " hi-largo" : "") + '">' + esc(ne) + "</h2><p>" +
        (menos > 0.01 ? "Gastaste " + pctf(menos) + " menos de lo que planeaste. ¡Eso es tener control!" : "Cerraste justo en lo planeado. ¡Precisión total!") + "</p>" +
        (R.dentroN > 1 ? '<p class="hi-peq">Y ' + pl2(R.dentroN - 1, "categoría más quedó", "categorías más quedaron") + " dentro del plan.</p>" : "") });
    }
    // 7. Las metas, como planetas
    if (D.metas.length) {
      var hechas = D.metas.filter(function (g) { return g.p >= 1; }).length, m0 = D.metas[0];
      esc2.push({ id: "metas", c: "#5b86ff", en: 3, ms: 6500, h: '<p class="hi-k">Tus metas</p>' + hiMetas(D.metas) + "<p>" +
        (hechas ? "¡Cumpliste " + (hechas === 1 ? "una meta" : hechas + " metas") + "! " + (hechas < D.metas.length ? "Las demás ya van en camino." : "Hora de soñar con la siguiente.")
          : "Tu meta más avanzada es " + esc(m0.n) + ": Llevas " + pctf(m0.p) + ". Cada peso la acerca.") + "</p>" });
    }
    // 8. La constancia, en velitas
    if (R.dias) {
      esc2.push({ id: "velitas", c: "#ffb347", en: 2, ms: 7000, h: '<p class="hi-k">Tu constancia</p>' + hiVelitas(R.racha) +
        '<h2 class="hi-big">' + hiCuenta(R.dias) + "</h2><p>" + (R.dias === 1 ? "día anotaste algo " : "días anotaste algo ") + periodo + ".</p>" +
        (R.racha > 1 ? '<p class="hi-peq">Tu mejor racha: ' + pl2(R.racha, "día seguido", "días seguidos") + ". Una velita por cada uno.</p>" : '<p class="hi-peq">Anotar un poquito cada día es el secreto.</p>') });
    }
    // 9. El ahorro, en un frasco
    esc2.push({ id: "ahorro", c: "#ffc53d", en: 3, ms: 7000, h: '<p class="hi-k">Tu ahorro</p>' + hiFrasco(R.pAho) +
      '<h2 class="hi-big">' + hiCuenta(Math.round(R.pAho * 100), pctf(R.pAho)) + "</h2><p>" +
      (R.pAho >= 0.2 ? "de lo que entró quedó para ti. Superaste la meta del 20 %." : R.pAho > 0.05 ? "de lo que entró quedó para ti. Cada peso cuenta; vamos por más." : R.ing > 0 ? "de lo que entró quedó para ti. El próximo " + (anio ? "año" : "mes") + " lo subimos juntos." : "Cuando anotes lo que te entra, te digo cuánto ahorras.") + "</p>" +
      (anio && R.mejor ? '<p class="hi-peq">Tu mejor mes fue ' + esc(MESES[parseKey(R.mejor.k).m - 1]) + ".</p>" : "") });
    // 10. Tu estilo con la plata: una carta que se voltea
    var E = D.estilo;
    esc2.push({ id: "estilo", c: "#ff5c9a", en: 4, ms: 8000, h: '<p class="hi-k">Tu estilo con la plata</p><div class="hi-carta"><div class="hi-carta-in">' +
      '<span class="hi-carta-ic"><svg class="ic" aria-hidden="true"><use href="#' + E.ic + '"/></svg></span><h2 class="hi-carta-t">' + esc(E.n) + "</h2><p>" + esc(E.d) + "</p>" +
      (E.rasgos.length ? '<ul class="hi-rasgos">' + E.rasgos.map(function (r, i) { return '<li style="--i:' + i + '">' + esc(r) + "</li>"; }).join("") + "</ul>" : "") + "</div></div>" });
    // 11. Lo mejor y lo que sigue
    var lo = R.pAho >= 0.2 ? "Ahorraste más del 20 %." : R.estrella ? "Tuviste a raya " + hiNombreCat(R.estrella.id) + "." : R.dias >= 10 ? "Fuiste constante: " + R.dias + " días anotando." : "Diste el primer paso: Mirar tu plata de frente.";
    var sigue = anio ? "Para " + (+D.keys[0].slice(0, 4) + 1) : "Para el próximo mes";
    var consejo = D.crecio ? "Ponle un tope amable a " + hiNombreCat(D.crecio.id) + " y mira cómo te rinde." : R.pAho < 0.2 ? "Aparta tu ahorro apenas te paguen, antes de gastar." : "Sigue así y súbele un poquito a tu meta.";
    esc2.push({ id: "final", c: "#2e5bff", en: 4, ms: 0, h: '<p class="hi-k">Lo mejor de ' + (anio ? "tu año" : "tu mes") + '</p><h2 class="hi-big hi-frase">' + esc(lo) + "</h2>" +
      '<p class="hi-sigue"><b>' + sigue + ":</b> " + esc(consejo) + "</p>" +
      '<p class="hi-peq hi-cancion"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="17.5" cy="16" r="2.5" fill="currentColor"/></svg>' +
      "La música la compuso Finti con tus números. Nadie más tiene esta canción.</p>" +
      '<div class="hi-acc"><button class="btn hi-btn" type="button" id="hi-compartir">Compartir sin montos</button>' +
      '<button class="link-btn hi-otra" type="button" id="hi-otra">Ver otra vez</button></div><p class="hi-peq">La imagen solo lleva porcentajes y logros, nunca tus cifras.</p>' });
    return esc2;
  }

  // ---------- Abrir, mostrar y cerrar ----------
  function abrirHistoria(anio) {
    var keys, titulo, sub;
    if (anio) { var y = state.mes.slice(0, 4); keys = monthKeys().filter(function (k) { return k.slice(0, 4) === y; }); titulo = "Tu " + y; sub = "Tu año contado"; }
    else { keys = [state.mes]; var p = parseKey(state.mes); titulo = "Tu " + MESES[p.m - 1]; sub = "Tu mes contado"; }
    var D = hiDatos(keys, anio), escenas = hiEscenas(D, titulo, sub);
    HI = { escenas: escenas, i: 0, R: D.R, D: D, titulo: titulo, sub: sub, anio: !!anio, t: null, fin: 0, resto: 0, pausa: false, foco: document.activeElement, inicio: performance.now() };
    $("hi-barras").innerHTML = escenas.map(function () { return "<span><i></i></span>"; }).join("");
    $("dlg-historia").hidden = false; document.body.classList.add("con-historia");
    hiBotonMusica();
    if (state.prefs.musica) hmEmpezar(D); else sonar("soplo");
    hiCielo(true);
    hiMostrar(0);
    setTimeout(function () { $("hi-cerrar").focus(); }, 50);
    metrica(anio ? "historia_anio" : "historia_mes", "una");
  }
  function hiProgramar(ms) {
    clearTimeout(HI.t);
    HI.resto = ms; HI.fin = Date.now() + ms;
    if (ms > 0 && HI.i < HI.escenas.length - 1 && !reduceMotion && !HI.pausa) HI.t = setTimeout(function () { hiMostrar(HI.i + 1); }, ms);
  }
  function hiMostrar(i) {
    if (!HI) return;
    HI.i = Math.max(0, Math.min(i, HI.escenas.length - 1));
    var e = HI.escenas[HI.i], box = $("dlg-historia");
    box.style.setProperty("--hc", e.c); box.dataset.escena = e.id;
    $("hi-escena").innerHTML = '<div class="hi-in">' + e.h + "</div>";
    [].forEach.call($("hi-barras").children, function (b, k) { b.className = k < HI.i ? "lista" : k === HI.i ? "ahora" : ""; b.firstChild.style.animation = "";
      if (b.firstChild.getAnimations) b.firstChild.getAnimations().forEach(function (a) { if (!(window.CSSAnimation && a instanceof CSSAnimation)) a.cancel(); }); });
    var barra = $("hi-barras").children[HI.i].firstChild, ms = e.ms || 8000;
    barra.style.animationDuration = ms + "ms";
    setTimeout(function () {
      if (!HI) return;
      [].forEach.call($("hi-escena").querySelectorAll("[data-d]"), function (c) { c.setAttribute("stroke-dasharray", c.dataset.d); });
      $("hi-escena").querySelector(".hi-in").classList.add("viva");
      hiContar();
    }, 60);
    if (e.juego) HI.juego = setTimeout(function () { hiResponder(null); }, 6500);
    hiProgramar(e.ms);
    hmEscena(e.en, HI.i > 0);
    if (!e.ms) {
      if (!state.prefs.musica) setTimeout(function () { sonar("meta"); }, 300);
      HI.alFinal = true;
    }
  }
  // Los números suben contando (con "reducir movimiento" quedan quietos)
  function hiContar() {
    [].forEach.call($("hi-escena").querySelectorAll("[data-cuenta]"), function (el) {
      var fin = +el.dataset.cuenta, txt = el.textContent, sufijo = /%$/.test(txt) ? " %" : "";
      if (reduceMotion || fin < 3) return;
      var t0 = performance.now(), dur = 1300;
      (function paso(now) {
        if (!HI || !el.isConnected) return;
        var k = Math.min(1, (now - t0) / dur), v = Math.round(fin * (1 - Math.pow(1 - k, 3)));
        el.textContent = k < 1 ? fmtMiles(v) + sufijo : txt;
        if (k < 1) requestAnimationFrame(paso);
      })(t0);
    });
  }
  function hiResponder(op) {
    if (!HI || HI.respondido) return;
    var D = HI.D, box = $("hi-escena"), res = $("hi-res"); if (!res) return;
    HI.respondido = true; clearTimeout(HI.juego);
    box.querySelector(".hi-in").classList.add("revelado");
    [].forEach.call(box.querySelectorAll("[data-op]"), function (b) { b.disabled = true; if (+b.dataset.op === D.diaTop) b.classList.add("bien"); else if (op != null && +b.dataset.op === op) b.classList.add("casi"); });
    var p = D.total ? D.dow[D.diaTop] / D.total : 0, dia = DIAS_SEM[D.diaTop];
    res.innerHTML = (op == null ? "Fue el " + dia + ", con el " + pctf(p) + " de tus gastos." : op === D.diaTop ? "¡Le atinaste! El " + dia + " se llevó el " + pctf(p) + " de tus gastos." : "¡Casi! Fue el " + dia + ", con el " + pctf(p) + " de tus gastos.") +
      '<small>Un truco: Decide la víspera cuánto vas a gastar ese día.</small>';
    hmGolpe(op === D.diaTop);
    // Después de responder quedan 4 segundos para leer, con la barra al día
    var barra = $("hi-barras").children[HI.i].firstChild, w = barra.getBoundingClientRect().width / Math.max(1, barra.parentNode.getBoundingClientRect().width);
    barra.style.animation = "none";
    if (barra.animate) barra.animate([{ width: (w * 100).toFixed(1) + "%" }, { width: "100%" }], { duration: 4000, fill: "forwards" }); else barra.style.width = "100%";
    hiProgramar(4000);
  }
  function hiPausar(si) {
    if (!HI || HI.pausa === si) return;
    HI.pausa = si; $("dlg-historia").classList.toggle("pausa", si);
    var barra = $("hi-barras").children[HI.i] && $("hi-barras").children[HI.i].firstChild;
    if (barra && barra.getAnimations) barra.getAnimations().forEach(function (a) { si ? a.pause() : a.play(); });
    if (si) { clearTimeout(HI.t); HI.resto = Math.max(1200, HI.fin - Date.now()); hmPausa(true); }
    else { hiProgramar(HI.escenas[HI.i].ms ? HI.resto : 0); hmPausa(false); }
  }
  function cerrarHistoria() {
    if (!HI) return; clearTimeout(HI.t); clearTimeout(HI.juego);
    var f = HI.foco, alFinal = HI.alFinal; HI = null; $("dlg-historia").hidden = true; document.body.classList.remove("con-historia");
    hmParar(); hiCielo(false);
    // El logro de ver la historia completa se celebra al salir, para no tapar el final
    if (alFinal && !logroExtra.historia) { logroExtra.historia = 1; setTimeout(function () { checkLogros(); }, 400); }
    try { if (f && f.focus) f.focus(); } catch (e) {}
  }
  $("hi-cerrar").addEventListener("click", cerrarHistoria);
  // Toque corto: avanza o vuelve. Mantener presionado: pausa (y la música también se detiene).
  var hiPresion = 0, hiTragar = false;
  [].forEach.call(document.querySelectorAll("#dlg-historia .hi-zona"), function (z) {
    z.addEventListener("pointerdown", function () { clearTimeout(hiPresion); hiPresion = setTimeout(function () { hiPausar(true); }, 240); });
  });
  document.addEventListener("pointerup", function () { clearTimeout(hiPresion); if (HI && HI.pausa) { hiPausar(false); hiTragar = true; setTimeout(function () { hiTragar = false; }, 60); } });
  $("hi-sig").addEventListener("click", function () { if (hiTragar || !HI) return; if (HI.i < HI.escenas.length - 1) hiMostrar(HI.i + 1); });
  $("hi-ant").addEventListener("click", function () { if (hiTragar || !HI) return; hiMostrar(HI.i - 1); });
  document.addEventListener("keydown", function (e) {
    if (!HI) return;
    if (e.key === "Escape") cerrarHistoria(); else if (e.key === "ArrowRight") $("hi-sig").click(); else if (e.key === "ArrowLeft") $("hi-ant").click();
  });
  $("hi-escena").addEventListener("click", function (e) {
    var op = e.target.closest("[data-op]"); if (op) return hiResponder(+op.dataset.op);
    if (e.target.closest("#hi-otra")) { HI.respondido = false; return hiMostrar(0); }
    if (e.target.closest("#hi-compartir")) return compartirHistoria();
  });
  document.addEventListener("visibilitychange", function () { if (HI && HM.ctx) { if (document.hidden) HM.ctx.suspend(); else if (!HI.pausa) HM.ctx.resume(); } });

  // ---------- El botón de la música ----------
  function hiBotonMusica() {
    var on = !!state.prefs.musica, b = $("hi-musica");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", on ? "Música encendida. Tocar para silenciar" : "Música apagada. Tocar para encenderla");
    b.classList.toggle("apagada", !on);
  }
  $("hi-musica").addEventListener("click", function () {
    state.prefs.musica = !state.prefs.musica; changed(); hiBotonMusica();
    if (!HI) return;
    if (state.prefs.musica) { hmEmpezar(HI.D); hmEscena(HI.escenas[HI.i].en, false); } else hmParar();
  });

  // ---------- El cielo: estrellas que laten con la música ----------
  var CIELO = { on: false, raf: 0, est: null };
  function hiCielo(on) {
    var cv = $("hi-cielo"); CIELO.on = on; cancelAnimationFrame(CIELO.raf);
    if (!on || !cv.getContext) return;
    var x = cv.getContext("2d"), dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = cv.width = Math.round(innerWidth * dpr), H = cv.height = Math.round(innerHeight * dpr);
    var azar = hmAzar(7);
    CIELO.est = []; for (var i = 0; i < 110; i++) CIELO.est.push({ x: azar() * W, y: azar() * H * 0.92, r: (0.4 + azar() * 1.3) * dpr, f: azar() * 6.28, v: 0.15 + azar() * 0.5, b: azar() < 0.18 });
    function dibujar(now) {
      if (!CIELO.on) return;
      var t = hmReloj(), lat = Math.pow(1 - ((t / HM_SPB) % 1), 3);
      $("dlg-historia").style.setProperty("--latido", lat.toFixed(3));
      x.clearRect(0, 0, W, H);
      CIELO.est.forEach(function (s) {
        var y = (s.y - t * s.v * 6 * dpr + H) % H, a = 0.35 + 0.35 * Math.sin(s.f + t * 1.7) + (s.b ? 0.3 * lat : 0);
        x.globalAlpha = Math.max(0.08, Math.min(1, a)); x.fillStyle = "#f4f4f2";
        x.beginPath(); x.arc(s.x, y, s.r * (s.b ? 1 + 0.5 * lat : 1), 0, 6.283); x.fill();
      });
      x.globalAlpha = 1;
      if (!reduceMotion) CIELO.raf = requestAnimationFrame(dibujar);
    }
    dibujar(performance.now());
  }

  // ---------- La música: compuesta en el dispositivo con Web Audio ----------
  // Una cumbia nocturna a 96 pulsos por minuto: colchón de acordes (Fa, Sol, Mi menor, La menor), bajo de cumbia,
  // guacharaca, palmas, tambora y una marimba que toca la melodía de la persona. Cada escena sube o baja la energía.
  var HM = { ctx: null, B: null, timer: 0, paso: 0, prox: 0, t0: 0, en: 0, mel: null, linea: [] };
  var HM_BPM = 96, HM_SPB = 60 / HM_BPM, HM_S16 = HM_SPB / 4, HM_VOL = 0.8;
  var HM_ACORDES = [[41, 53, 57, 60, 64], [43, 55, 59, 62, 64], [40, 52, 55, 59, 62], [45, 57, 60, 64, 67]];
  var HM_ESCALA = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
  var HM_RITMO = [[0, 3, 6, 8, 10, 14], [0, 3, 6, 10, 12], [0, 2, 3, 6, 8, 11, 14], [0, 3, 6]];
  function hmAzar(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hmMtoF(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  // La melodía: el contorno de los números de la persona, sobre la escala pentatónica de La menor
  function hmMelodia(D) {
    var c = (D && D.contorno || []).filter(function (v) { return isFinite(v); });
    var semilla = Math.round(((D && D.R.movsN) || 7) * 131 + ((D && D.R.dias) || 3) * 17 + ((D && D.R.pAho) || 0) * 1e4), azar = hmAzar(semilla);
    var lo = Math.min.apply(null, c.concat([0])), hi = Math.max.apply(null, c.concat([1e-9])), rango = hi - lo || 1;
    var grados = c.length >= 3 ? c.map(function (v) { return 2 + Math.round((v - lo) / rango * 6); }) : [3, 5, 4, 6, 5, 7, 4, 2];
    var mel = [], k = 0;
    for (var bar = 0; bar < 4; bar++) {
      var ch = HM_ACORDES[bar], ritmo = HM_RITMO[bar];
      for (var s = 0; s < 16; s++) {
        if (ritmo.indexOf(s) < 0) { mel.push(-1); continue; }
        var g = Math.max(0, Math.min(HM_ESCALA.length - 1, grados[k % grados.length] + (azar() < 0.25 ? (azar() < 0.5 ? -1 : 1) : 0))); k++;
        var n = HM_ESCALA[g];
        if (s === 0) { var mejor = n, dist = 99; HM_ESCALA.forEach(function (m) { if (ch.slice(1).some(function (x) { return (x - m) % 12 === 0; }) && Math.abs(m - n) < dist) { dist = Math.abs(m - n); mejor = m; } }); n = mejor; }
        mel.push(n);
      }
    }
    return mel;
  }
  function hmRuido(c) {
    if (c.__ruido) return c.__ruido;
    var b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0), azar = hmAzar(99);
    for (var i = 0; i < d.length; i++) d[i] = azar() * 2 - 1;
    c.__ruido = b; return b;
  }
  function hmCadena(c, destino) {
    var master = c.createGain(); master.gain.value = 0;
    var comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
    master.connect(comp); comp.connect(destino);
    // Reverberación: un salón pequeño hecho con ruido que se apaga
    var rev = c.createConvolver(), n = Math.round(c.sampleRate * 1.8), ir = c.createBuffer(2, n, c.sampleRate), azar = hmAzar(3);
    for (var ch = 0; ch < 2; ch++) { var d = ir.getChannelData(ch); for (var i = 0; i < n; i++) d[i] = (azar() * 2 - 1) * Math.pow(1 - i / n, 3); }
    rev.buffer = ir; var rg = c.createGain(); rg.gain.value = 0.32; rev.connect(rg); rg.connect(master);
    // Eco a corchea con puntillo para la marimba
    var del = c.createDelay(1), fb = c.createGain(), dg = c.createGain(), lp = c.createBiquadFilter();
    del.delayTime.value = HM_SPB * 0.75; fb.gain.value = 0.3; dg.gain.value = 0.22; lp.type = "lowpass"; lp.frequency.value = 2600;
    del.connect(lp); lp.connect(fb); fb.connect(del); lp.connect(dg); dg.connect(master);
    return { master: master, rev: rev, del: del };
  }
  function hmEnv(c, g, t, vol, ataque, dur) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function hmOsc(c, tipo, f, t, dur, vol, destinos, ataque, f2) {
    var o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.6);
    hmEnv(c, g, t, vol, ataque || 0.005, dur); o.connect(g); destinos.forEach(function (d) { g.connect(d); });
    o.start(t); o.stop(t + dur + 0.05); return o;
  }
  function hmGolpeRuido(c, t, dur, vol, tipo, f, q, destinos, ataque) {
    var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = hmRuido(c); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q || 0.7;
    hmEnv(c, g, t, vol, ataque || 0.002, dur); s.connect(fl); fl.connect(g); destinos.forEach(function (d) { g.connect(d); });
    s.start(t, (t * 7.31) % 0.8); s.stop(t + dur + 0.05);
  }
  function hmPad(c, B, ch, t, dur) {
    var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1000; lp.Q.value = 0.4;
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.5); g.gain.setValueAtTime(0.05, t + dur - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5);
    lp.connect(g); g.connect(B.master); g.connect(B.rev);
    ch.slice(1).forEach(function (n) { [-7, 7].forEach(function (det) { var o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = hmMtoF(n); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + dur + 0.6); }); });
  }
  // Un paso de semicorchea: lo que suena en ese instante según la energía de la escena
  function hmPaso(c, B, n, t, en, mel) {
    var s = n % 16, bar = Math.floor(n / 16), ch = HM_ACORDES[bar % 4], raiz = ch[0];
    if (s === 0) hmPad(c, B, ch, t, HM_SPB * 4);
    if (en >= 1) {
      if (s === 0 || s === 8) hmOsc(c, "sine", 150, t, 0.32, 0.55, [B.master], 0.002, 42);
      var bajo = s === 0 ? [raiz, 0.42] : s === 6 ? [raiz + 7, 0.2] : s === 8 ? [raiz + 7, 0.36] : s === 14 ? [raiz + 12, 0.16] : null;
      if (bajo) { hmOsc(c, "triangle", hmMtoF(bajo[0]), t, bajo[1], 0.2, [B.master], 0.008); hmOsc(c, "sine", hmMtoF(bajo[0]), t, bajo[1], 0.16, [B.master], 0.008); }
    }
    if (en >= 2) {
      // Guacharaca: un raspado largo en el pulso y dos cortos ("chu-ca-ca")
      if (s % 4 === 0) hmGolpeRuido(c, t, 0.09, 0.045, "highpass", 5200, 0.8, [B.master], 0.03);
      else if (s % 4 >= 2) hmGolpeRuido(c, t, 0.035, s % 4 === 2 ? 0.035 : 0.025, "highpass", 6200, 0.8, [B.master]);
      if (s === 4 || s === 12) hmGolpeRuido(c, t, 0.16, 0.16, "bandpass", 1700, 0.8, [B.master, B.rev]);
    }
    if (en >= 3 && mel) {
      var nota = mel[n % mel.length];
      if (nota > 0) { var f = hmMtoF(nota + (en >= 4 && bar % 8 >= 4 ? 12 : 0)); hmOsc(c, "sine", f, t, 0.5, 0.13, [B.master, B.del, B.rev]); hmOsc(c, "sine", f * 4, t, 0.07, 0.03, [B.master]); }
    }
    if (en >= 4) {
      if (s === 6 || s === 14) hmOsc(c, "sine", 110, t, 0.22, 0.32, [B.master], 0.002, 62);
      if (s === 7) hmOsc(c, "sine", 140, t, 0.12, 0.12, [B.master], 0.002, 80);
    }
  }
  // Al cambiar de escena: un soplo y una campana del acorde que viene
  function hmTransicion(c, B, t, bar) {
    hmGolpeRuido(c, t, 0.6, 0.05, "bandpass", 1600, 0.6, [B.master, B.rev], 0.35);
    var ch = HM_ACORDES[bar % 4]; [ch[2], ch[3] + 12].forEach(function (n, k) { hmOsc(c, "sine", hmMtoF(n + 12), t + 0.35 + k * 0.09, 1.2, 0.05, [B.master, B.rev]); });
  }
  function hmAcierto(c, B, t, bien) {
    [0, 1, 2].forEach(function (k) { hmOsc(c, "sine", 120 - k * 18, t + k * HM_S16 * 0.66, 0.2, 0.3, [B.master], 0.002, 70); });
    (bien ? [69, 73, 76, 81] : [69, 72, 76]).forEach(function (n, k) { hmOsc(c, "triangle", hmMtoF(n), t + 0.12 + k * 0.07, 0.5, 0.07, [B.master, B.rev]); });
  }
  function hmReloj() {
    if (HM.ctx && HM.ctx.state === "running") return Math.max(0, HM.ctx.currentTime - HM.t0);
    return HI ? (performance.now() - HI.inicio) / 1000 : 0;
  }
  function hmEmpezar(D) {
    hmParar(true);
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { HM.ctx = new A({ latencyHint: "playback" }); } catch (e) { try { HM.ctx = new A(); } catch (e2) { return; } }
    var c = HM.ctx; if (c.state === "suspended") c.resume();
    HM.B = hmCadena(c, c.destination); HM.mel = hmMelodia(D); HM.en = 0; HM.paso = 0; HM.linea = [];
    HM.t0 = c.currentTime + 0.08; HM.prox = HM.t0;
    HM.B.master.gain.setValueAtTime(0.0001, HM.t0); HM.B.master.gain.exponentialRampToValueAtTime(HM_VOL, HM.t0 + 1.4);
    HM.timer = setInterval(hmProgramarPasos, 25); hmProgramarPasos();
  }
  function hmProgramarPasos() {
    var c = HM.ctx; if (!c || c.state !== "running") return;
    while (HM.prox < c.currentTime + 0.14) { hmPaso(c, HM.B, HM.paso, HM.prox, HM.en, HM.mel); HM.prox += HM_S16; HM.paso++; }
  }
  function hmEscena(en, conTransicion) {
    HM.linea.push({ t: hmReloj(), en: en, tr: !!conTransicion });
    HM.en = en; var c = HM.ctx; if (!c || !HM.B) return;
    if (conTransicion) hmTransicion(c, HM.B, Math.max(c.currentTime + 0.02, HM.prox), Math.floor(HM.paso / 16) + 1);
  }
  function hmGolpe(bien) {
    HM.linea.push({ t: hmReloj(), golpe: true, bien: !!bien });
    var c = HM.ctx; if (c && HM.B) hmAcierto(c, HM.B, c.currentTime + 0.03, bien);
  }
  function hmPausa(si) { if (HM.ctx) { if (si) HM.ctx.suspend(); else HM.ctx.resume(); } }
  function hmParar(ya) {
    var c = HM.ctx, B = HM.B; clearInterval(HM.timer); HM.ctx = null; HM.B = null;
    if (!c) return;
    try { if (!ya && B && c.state === "running") { B.master.gain.cancelScheduledValues(c.currentTime); B.master.gain.setValueAtTime(B.master.gain.value || 0.0001, c.currentTime); B.master.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5); } } catch (e) {}
    setTimeout(function () { try { c.close(); } catch (e) {} }, ya ? 0 : 650);
  }
  // Para la muestra y las pruebas: compone la misma canción sin parlantes (OfflineAudioContext) siguiendo una línea de
  // escenas [{ t, en, tr }, { t, golpe, bien }] y la devuelve como un AudioBuffer.
  function hmGrabar(linea, dur) {
    var O = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!O) return Promise.reject(new Error("sin audio"));
    var c = new O(2, Math.round(44100 * dur), 44100), B = hmCadena(c, c.destination), mel = hmMelodia(HI ? HI.D : null), t0 = 0.08;
    B.master.gain.setValueAtTime(0.0001, t0); B.master.gain.exponentialRampToValueAtTime(HM_VOL, t0 + 1.4);
    var enEn = function (t) { var en = 0; linea.forEach(function (x) { if (!x.golpe && x.t <= t) en = x.en; }); return en; };
    for (var n = 0, t = t0; t < dur - 0.3; n++, t += HM_S16) hmPaso(c, B, n, t, enEn(t - t0), mel);
    linea.forEach(function (x) { var tt = t0 + x.t; if (x.golpe) hmAcierto(c, B, tt + 0.03, x.bien); else if (x.tr) hmTransicion(c, B, tt + 0.02, Math.floor(x.t / (HM_SPB * 4)) + 1); });
    B.master.gain.setValueAtTime(HM_VOL, dur - 1.6); B.master.gain.exponentialRampToValueAtTime(0.0001, dur - 0.1);
    return c.startRendering();
  }
  window.__historias = { datos: hiDatos, melodia: hmMelodia, grabar: hmGrabar, linea: function () { return HM.linea.slice(); }, musica: function () { return !!(HM.ctx && HM.B); } };   // usado en pruebas y en la muestra

  // ---------- Imagen para compartir (1080 x 1920), sin montos ----------
  // Al estilo del sello: fondo de noche, el sello en marfil arriba, barras sobrias, el estilo con la plata y la marca
  // de agua abajo. Se dibuja en el dispositivo; no sale ningún dato.
  function dibujarSello(x, cx, cy, r, disco, flecha) {
    var k = r / 44;
    x.fillStyle = disco; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    x.strokeStyle = flecha; x.lineWidth = 11 * k; x.lineCap = "butt"; x.lineJoin = "miter";
    x.beginPath(); x.moveTo(cx - 24 * k, cy + 14 * k); x.lineTo(cx, cy - 12 * k); x.lineTo(cx + 24 * k, cy + 14 * k); x.stroke();
    x.fillStyle = "#3562f5"; x.fillRect(cx - 5 * k, cy + 20 * k, 10 * k, 10 * k);
  }
  function compartirHistoria() {
    var R = HI.R, E = HI.D.estilo, cv = document.createElement("canvas"); cv.width = 1080; cv.height = 1920;
    var x = cv.getContext("2d"), F = "'Plus Jakarta Sans', system-ui, sans-serif";
    x.fillStyle = "#07080d"; x.fillRect(0, 0, 1080, 1920);
    var h = x.createRadialGradient(540, 2000, 0, 540, 2000, 1300); h.addColorStop(0, "rgba(46,91,255,.55)"); h.addColorStop(1, "rgba(46,91,255,0)"); x.fillStyle = h; x.fillRect(0, 0, 1080, 1920);
    var azar = hmAzar(11); x.fillStyle = "#f4f4f2";
    for (var i = 0; i < 140; i++) { x.globalAlpha = 0.2 + azar() * 0.6; x.beginPath(); x.arc(azar() * 1080, azar() * 1500, 1 + azar() * 2.4, 0, 7); x.fill(); }
    x.globalAlpha = 1;
    var rr = function (X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
    var cabe = function (txt, peso, tam, fam, ancho) { do { x.font = peso + " " + tam + "px " + fam; tam -= 2; } while (x.measureText(txt).width > ancho && tam > 16); };
    dibujarSello(x, 145, 165, 55, "#f4f4f2", "#0b0d12");
    x.fillStyle = "#f2f4f8"; x.font = "800 56px " + F; x.fillText("Finti", 228, 184);
    x.font = "600 42px " + F; x.fillStyle = "#a0a6b4"; x.fillText(HI.sub, 90, 350);
    x.fillStyle = "#f2f4f8"; cabe(HI.titulo, 800, 120, F, 900); x.fillText(HI.titulo, 90, 480);
    // La carta del estilo
    x.fillStyle = "rgba(255,92,154,.16)"; rr(90, 560, 900, 230, 40); x.fill(); x.strokeStyle = "rgba(255,92,154,.55)"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#ffb3cf"; x.font = "700 32px " + F; x.fillText("Mi estilo con la plata", 140, 630);
    x.fillStyle = "#fff"; cabe(E.n, 800, 72, F, 800); x.fillText(E.n, 140, 725);
    var y = 870;
    x.font = "700 40px " + F; x.fillStyle = "#a0a6b4"; x.fillText("¿En qué se fue mi plata?", 90, y); y += 30;
    R.cats.slice(0, 4).forEach(function (o) {
      y += 96; var p = R.total ? o.real / R.total : 0;
      x.fillStyle = "rgba(255,255,255,.07)"; rr(90, y - 52, 900, 70, 20); x.fill();
      x.fillStyle = catColor(o.id); x.globalAlpha = .9; rr(90, y - 52, Math.max(70, 900 * p), 70, 20); x.fill(); x.globalAlpha = 1;
      x.fillStyle = "#fff"; x.font = "700 36px " + F; x.fillText(hiNombreCat(o.id), 120, y - 5);
      x.textAlign = "right"; x.fillText(pctf(p), 965, y - 5); x.textAlign = "left";
    });
    y = Math.max(y + 170, 1420);
    [["Ahorré", pctf(R.pAho)], ["Días anotando", String(R.dias)], ["Mejor racha", R.racha > 1 ? R.racha + " días" : "–"]].forEach(function (k, i) {
      var X = 90 + i * 310; x.fillStyle = "#12151c"; rr(X, y - 70, 280, 220, 32); x.fill(); x.strokeStyle = "rgba(255,255,255,.09)"; x.lineWidth = 2; x.stroke();
      x.fillStyle = "#f2f4f8"; cabe(k[1], 800, 72, F, 230); x.fillText(k[1], X + 30, y + 40);
      x.fillStyle = "#a0a6b4"; cabe(k[0], 600, 30, F, 230); x.fillText(k[0], X + 30, y + 110);
    });
    dibujarSello(x, 112, 1788, 22, "#f4f4f2", "#0b0d12");
    x.font = "600 36px " + F; x.fillStyle = "#d4d8e0"; x.fillText("Mi plata en orden, con Finti.", 150, 1801);
    cv.toBlob(function (blob) {
      if (!blob) return;
      var nombre = (HI && HI.anio ? "mi-año" : "mi-mes") + "-finti.png", file = null;
      try { file = new File([blob], nombre, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: HI ? HI.sub : "Finti" }).catch(function () {}); return; }
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); toast("Listo: La imagen quedó descargada, sin montos.");
    }, "image/png");
  }
