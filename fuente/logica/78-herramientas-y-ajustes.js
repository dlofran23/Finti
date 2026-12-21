  // ===================== Herramientas y Ajustes (menú corto, diciembre de 2026) =====================
  // Las tarjetas de Herramientas y Ajustes, y los botones de Movimientos y Tu presupuesto, abren lo mismo que antes
  // abría el menú: data-clic dice qué botón (del menú ⋮ o de la página) se toca.
  document.querySelector("main.wrap").addEventListener("click", function (e) {
    var t = e.target.closest("[data-clic]"); if (!t) return;
    var dest = $(t.dataset.clic); if (dest) dest.click();
  });
