  // ===================== Pantallas por partes (24 de diciembre de 2026) =====================
  // Cuentas, Metas y Análisis mezclaban varios temas en páginas de hasta ocho pantallas. Ahora Cuentas y Metas tienen tres pestañas:
  //   Cuentas: "Mi plata" (cuánto hay y en qué cuentas), "Por pagar" (cuentas, calendario, suscripciones y lo de cada año) y "Te deben".
  //   Metas: "Mis metas" (con el ahorro por redondeo), "Retos" (52 semanas, retos de ahorro y con amigos) y "Deudas".
  // Análisis no lleva pestañas (26 de diciembre de 2026): es una pantalla, y desde ella se abren cuatro páginas con su botón de volver (logica/85).
  // El resto de la app llega a la parte que toca con su nombre: irA("por-pagar"), irA("retos"), irA("habitos")…
  var PESTANAS = {
    "mi-plata": ["cuentas", "cta-plata"], "por-pagar": ["cuentas", "cta-pagar"], "te-deben": ["cuentas", "cta-deben"],
    "mis-metas": ["metas", "mt-metas"], "retos": ["metas", "mt-retos"], "deudas": ["metas", "mt-deudas"],
    "analisis": ["analisis", "an-resumen"], "habitos": ["analisis", "an-habitos"], "notas": ["analisis", "an-notas"], "historial": ["analisis", "an-historial"], "asesor": ["analisis", "an-asesor"]
  };
  function vistaDe(v) {
    var p = Object.prototype.hasOwnProperty.call(PESTANAS, v) && PESTANAS[v];
    if (p) { abrirPestana(p[1]); return p[0]; }
    return VIEWS.indexOf(v) < 0 ? "inicio" : v;
  }
  function pestanasDe(el) { return [].slice.call(el.closest(".cta-tabs").querySelectorAll('[role="tab"]')); }
  // Muestra la parte con ese id y esconde las demás de su pantalla; si la pantalla tiene pestañas, marca la que toca
  function abrirPestana(parte, foco) {
    var vista = $(parte).closest(".view"), b = vista.querySelector('.cta-tabs [aria-controls="' + parte + '"]');
    [].forEach.call(vista.querySelectorAll(".cta-parte"), function (x) { x.hidden = x.id !== parte; });
    if (!b) return;
    pestanasDe(b).forEach(function (o) { o.setAttribute("aria-selected", String(o === b)); o.tabIndex = o === b ? 0 : -1; });
    if (foco) b.focus();
  }
  [].forEach.call(document.querySelectorAll(".cta-tabs"), function (tabs) {
    tabs.addEventListener("click", function (e) { var b = e.target.closest('[role="tab"]'); if (b) { vibrar(8); abrirPestana(b.getAttribute("aria-controls")); } });
    tabs.addEventListener("keydown", function (e) {
      var l = pestanasDe(tabs), i = l.indexOf(document.activeElement); if (i < 0) return;
      var j = { ArrowRight: (i + 1) % l.length, ArrowLeft: (i + l.length - 1) % l.length, Home: 0, End: l.length - 1 }[e.key]; if (j == null) return;
      e.preventDefault(); abrirPestana(l[j].getAttribute("aria-controls"), true);
    });
  });

  // Calendario, suscripciones y lo de cada año se abren al tocarlos; cerrados dicen lo esencial en una línea.
  function ctaPlegar(boton, abrir) {
    var p = boton.closest(".cta-plega"), si = abrir == null ? !p.classList.contains("abierto") : abrir;
    p.classList.toggle("abierto", si); boton.setAttribute("aria-expanded", String(si));
  }
  $("cta-pagar").addEventListener("click", function (e) { var b = e.target.closest(".cta-mas"); if (b) { vibrar(8); ctaPlegar(b); } });
  var _renderPorPagarCta0 = renderPorPagar;
  renderPorPagar = function () {
    _renderPorPagarCta0.apply(this, arguments);
    $("calpag-panel").hidden = $("calpag").hidden;
    var n = state.porPagar.filter(esSub).length;
    $("subs-res").textContent = (n ? n + (n === 1 ? " suscripción" : " suscripciones") + ": " + $("subs-anual").textContent : subsDet.length ? "" : "Aún no tienes") +
      (subsDet.length ? (n ? ". " : "") + (subsDet.length === 1 ? "Encontré un pago que se repite" : "Encontré " + subsDet.length + " pagos que se repiten") : "");
    $("cadaano-res").textContent = $("cadaano-chip").hidden ? "SOAT, predial, matrícula" : "Aparta " + $("cadaano-chip").textContent;
  };
