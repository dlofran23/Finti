  // ===================== El sello en 3D en "Hoy puedes gastar" (10 de diciembre de 2026) =====================
  // El dueño eligió el sello en 3D para la tarjeta principal (public/historia/sello3d.js, con el three.js propio de la
  // app). Se carga después del primer dibujo y solo si hay WebGL; si no, la tarjeta queda como siempre.
  (function () {
    var hecho = false;
    function webgl() { try { var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } }
    function cargar() {
      var card = $("hoy-card");
      if (hecho || !card || card.hidden || !card.offsetParent || !webgl()) return;
      hecho = true;
      var lienzo = document.createElement("canvas"); lienzo.className = "sello3d"; lienzo.setAttribute("aria-hidden", "true");
      card.appendChild(lienzo);
      import("/historia/sello3d.js").then(function (m) { m.iniciar(lienzo); card.classList.add("con-sello3d"); })
        .catch(function (e) { lienzo.remove(); reportarError("sello3d: " + (e && e.message), e && e.stack, "inicio"); });
    }
    setTimeout(cargar, 900);
    window.addEventListener("hashchange", function () { setTimeout(cargar, 400); });
    document.addEventListener("click", function () { setTimeout(cargar, 400); }, true);
  })();
