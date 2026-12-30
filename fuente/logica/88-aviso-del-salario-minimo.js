  // ===================== Aviso del salario mínimo nuevo (30 de diciembre de 2026) =====================
  // Del 1 al 31 de enero, Inicio anuncia el salario mínimo y el auxilio de transporte del año, si SMMLV_TABLA ya los trae
  // (y trae también los del año anterior, para decir cuánto subió). Se cierra con la × y no vuelve ese año. Como la tabla
  // se elige por la fecha del teléfono, el aviso de 2027 se puede publicar en diciembre y sale solo el 1 de enero.
  var MINIMO_AVISO_KEY = "finti-aviso-minimo";
  function pintarAvisoMinimo() {
    var el = $("nudge-minimo"); if (!el) return;
    var hoy = new Date(), y = hoy.getFullYear(), v = SMMLV_TABLA[y], a = SMMLV_TABLA[y - 1], visto = "";
    try { visto = localStorage.getItem(MINIMO_AVISO_KEY) || ""; } catch (e) {}
    el.hidden = !(v && a && hoy.getMonth() === 0 && visto !== String(y));
    if (el.hidden) return;
    var sube = (v.smmlv / a.smmlv - 1) * 100;
    $("nudge-minimo-t").textContent = "Nuevo salario mínimo " + y + ": " + money(v.smmlv);
    $("nudge-minimo-s").textContent = "Sube " + String(Math.round(sube * 10) / 10).replace(".", ",") + " %, y el auxilio de transporte queda en " + money(v.aux)
      + ": " + money(v.smmlv + v.aux) + " en total. Finti ya hace tus cuentas con las cifras nuevas.";
  }
  $("nudge-minimo-si").addEventListener("click", function () { abrirPreguntas("¿Qué es el salario mínimo?"); });
  $("nudge-minimo-x").addEventListener("click", function () { try { localStorage.setItem(MINIMO_AVISO_KEY, String(new Date().getFullYear())); } catch (e) {} $("nudge-minimo").hidden = true; });
  AVISOS_ORDEN.splice(AVISOS_ORDEN.indexOf("nudge-prima") + 1, 0, "nudge-minimo");
  try { obsAvisos.observe($("nudge-minimo"), { attributes: true, attributeFilter: ["hidden"] }); } catch (e) {}
  var _renderAllMinimo = renderAll;
  renderAll = function () { _renderAllMinimo.apply(this, arguments); pintarAvisoMinimo(); };
  pintarAvisoMinimo();
