  // ===================== Cuentas en tres pestañas (24 de diciembre de 2026) =====================
  // Cuentas mezclaba seis temas en una sola página de casi seis pantallas. Ahora son tres pestañas: "Mi plata" (cuánto hay
  // y en qué cuentas), "Por pagar" (cuentas por pagar, calendario, suscripciones y lo de cada año) y "Te deben".
  // El resto de la app llega a la pestaña que toca con irA("por-pagar"), irA("te-deben") o irA("mi-plata").
  function vistaDe(v) {
    var t = { "mi-plata": "plata", "por-pagar": "pagar", "te-deben": "deben" }[v];
    if (t) { ctaTab(t); return "cuentas"; }
    return VIEWS.indexOf(v) < 0 ? "inicio" : v;
  }
  function ctaTab(t, foco) {
    [].forEach.call($("cta-tabs").querySelectorAll("[data-cta]"), function (b) {
      var si = b.dataset.cta === t;
      b.setAttribute("aria-selected", String(si)); b.tabIndex = si ? 0 : -1;
      $("cta-" + b.dataset.cta).hidden = !si;
      if (si && foco) b.focus();
    });
  }
  $("cta-tabs").addEventListener("click", function (e) { var b = e.target.closest("[data-cta]"); if (b) { vibrar(8); ctaTab(b.dataset.cta); } });
  $("cta-tabs").addEventListener("keydown", function (e) {
    var l = [].slice.call($("cta-tabs").querySelectorAll("[data-cta]")), i = l.indexOf(document.activeElement); if (i < 0) return;
    var j = { ArrowRight: (i + 1) % l.length, ArrowLeft: (i + l.length - 1) % l.length, Home: 0, End: l.length - 1 }[e.key]; if (j == null) return;
    e.preventDefault(); ctaTab(l[j].dataset.cta, true);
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
