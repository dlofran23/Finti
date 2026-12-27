  // ===================== Volver sin culpa: ponerse al día en un minuto (12 de diciembre de 2026) =====================
  // Si pasan 3 días o más desde el último día con actividad (algo anotado, "Hoy no gasté" o cualquier cambio), Inicio
  // recibe a la persona sin regaños y le ofrece pasos cortos: Lo que llegó del banco a la bandeja, los pagos que se
  // pasaron, lo que pagó en efectivo (Cuéntame) y, si no se acuerda, cuadrar la billetera. "Listo, estoy al día" lo
  // cierra por hoy (fintelligente-volver en este dispositivo). No guarda nada nuevo ni usa IA o red.
  var VOLVER_KEY = "fintelligente-volver", VOLVER_DIAS = 3, volverHecho = {};
  function volverUltimo() {
    var h = hoyStr(), u = "";
    state.actividad.concat(state.registros, state.sinGasto).forEach(function (d) { if (d < h && d > u) u = d; });
    return u;
  }
  function volverDias() {
    if (!loaded || state.ejemplo) return 0;
    var u = volverUltimo(), cerrado = "";
    try { cerrado = localStorage.getItem(VOLVER_KEY) || ""; } catch (e) {}
    if (!u || cerrado === hoyStr()) return 0;
    var n = diasEntre(parseD(u), d0());
    return n >= VOLVER_DIAS ? n : 0;
  }
  function volverPasos() {
    var l = [], n = visibles().length, hoy = d0();
    if (n) l.push({ k: "bandeja", t: n === 1 ? "Llegó 1 movimiento de tu banco por confirmar." : "Llegaron " + n + " movimientos de tu banco por confirmar.", b: "Revisarlos" });
    var vencidos = state.porPagar.filter(function (b) { var e = estadoPago(b, hoy); return !e.pagado && e.dias < 0; });
    if (vencidos.length) l.push({ k: "pagos", t: (vencidos.length === 1 ? "Se pasó la fecha de " + vencidos[0].nombre : "Se pasó la fecha de " + vencidos.length + " pagos") + ". Si ya pagaste, márcalo; si no, aún estás a tiempo.", b: "Verlos" });
    l.push({ k: "efectivo", t: "¿Pagaste algo en efectivo estos días? Cuéntamelo como lo dirías, todo junto.", b: "Cuéntamelo" });
    l.push({ k: "cuadre", t: "¿No te acuerdas? Cuenta lo que tienes en la billetera y lo cuadro.", b: "Cuadrar mi billetera" });
    return l;
  }
  function renderVolver() {
    var box = $("volver"); if (!box) return;
    var dias = volverDias();
    box.hidden = !dias;
    if (!dias) return;
    $("nudge").hidden = true;   // el recordatorio de la tarde dice lo mismo
    $("volver-p").textContent = "Pasaron " + dias + " días desde la última vez. No pasa nada: Te pones al día en un minuto.";
    $("volver-pasos").innerHTML = volverPasos().map(function (p) {
      var hecho = !!volverHecho[p.k];
      return '<li class="' + (hecho ? "hecho" : "") + '"><span>' + esc(p.t) + '</span><button class="btn sm" type="button" data-volver="' + p.k + '">' + (hecho ? "Hecho" : esc(p.b)) + "</button></li>";
    }).join("");
  }
  function volverCerrar(listo) {
    try { localStorage.setItem(VOLVER_KEY, hoyStr()); } catch (e) {}
    changed();   // cuenta hoy como día con actividad
    renderVolver(); renderNudge();
    if (listo) { celebrar(); toast("¡Listo! Ya estás al día."); }
  }
  $("volver-pasos").addEventListener("click", function (e) {
    var b = e.target.closest("[data-volver]"); if (!b) return;
    var k = b.dataset.volver; volverHecho[k] = 1; vibrar(8);
    if (k === "bandeja") abrirBandeja();
    else if (k === "pagos") irA("por-pagar");
    else if (k === "efectivo") abrirCharla();
    else if (k === "cuadre") abrirCharla("cuadrar mi billetera");
    renderVolver();
  });
  $("volver-listo").addEventListener("click", function () { volverCerrar(true); });
  $("volver-x").addEventListener("click", function () { volverCerrar(false); });
  var _renderNudgeV0 = renderNudge;
  renderNudge = function () { _renderNudgeV0.apply(this, arguments); renderVolver(); };
  var _renderBandejaV0 = renderBandeja;
  renderBandeja = function () { _renderBandejaV0.apply(this, arguments); renderVolver(); };
  // Un solo aviso arriba a la vez (unAviso en el archivo 31): "Volver" va primero, porque ya incluye la bandeja.
  AVISOS_ORDEN.unshift("volver");
  try { obsAvisos.observe($("volver"), { attributes: true, attributeFilter: ["hidden"] }); } catch (e) {}
