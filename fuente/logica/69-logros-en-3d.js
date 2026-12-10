  // ===================== Logros y metas en 3D (10 de diciembre de 2026) =====================
  // Cuando se cumple una meta, un reto o un logro (todo lo que llama a celebrar()), además del confeti aparece el sello
  // en 3D en el centro: llega desde el fondo, crece y el cuadrito azul salta dos veces de alegría; luego se va solo.
  // No gira (parecería una moneda). Sin WebGL o con "reducir movimiento", queda solo lo de siempre.
  (function () {
    var activo = false;
    function webgl() { try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } }
    var _celebrar0 = celebrar;
    celebrar = function () {
      _celebrar0.apply(this, arguments);
      if (reduceMotion || activo || !webgl()) return;
      activo = true;
      var caja = document.createElement("div"); caja.className = "fiesta3d"; caja.setAttribute("aria-hidden", "true");
      var lienzo = document.createElement("canvas"); caja.appendChild(lienzo); document.body.appendChild(caja);
      var fin = function () { caja.classList.add("fuera"); setTimeout(function () { caja.remove(); activo = false; }, 400); };
      import("/historia/sello3d.js").then(function (m) { m.iniciar(lienzo, "fiesta"); setTimeout(fin, 2300); })
        .catch(function (e) { caja.remove(); activo = false; reportarError("fiesta3d: " + (e && e.message), e && e.stack, "logros"); });
    };
    window.__fiesta3d = function () { celebrar(); };   // usado en pruebas
  })();
