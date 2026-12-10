  // ===================== La app se pone al día sola, y diciembre en Finti (10 de diciembre de 2026) =====================
  // 1. Al día: el dueño dejó la app abierta en el computador de la noche a la mañana y seguía diciendo "Buenas noches"
  //    con el "Hoy puedes gastar" de ayer. Cada minuto, y al volver a la app, si cambió el día o la parte del día
  //    (mañana, tarde, noche) se vuelve a pintar todo. Si cambió el mes y se miraba el mes en curso, se recarga la
  //    página (así arranca el mes nuevo y llega la versión más reciente), salvo que haya algo abierto o a medio escribir.
  // 2. Diciembre: del 1 de diciembre al 6 de enero (la temporada de esTemporada, que se apaga en Colores), Inicio lleva
  //    una pastilla con la fecha que toca (alumbrados, velitas, novena, Nochebuena, Navidad, fin de año, Reyes), una
  //    tira de luces sobre "Hoy puedes gastar" y destellos dorados muy suaves en el fondo. Sin nieve: es Colombia.
  function relojClave(d) { var h = d.getHours(); return d.toDateString() + "|" + (h >= 5 && h < 12 ? "m" : h >= 12 && h < 18 ? "t" : "n"); }
  var RELOJ = { clave: relojClave(new Date()), mes: nowKey() };   // el momento en que se pintó por primera vez
  function algoAbierto() {
    var a = document.activeElement;
    return !!document.querySelector(".dlg-backdrop:not([hidden]), .historia:not([hidden])") || !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function ponerseAlDia() {
    if (document.visibilityState === "hidden" || !loaded) return;
    var d = new Date(), k = relojClave(d), mes = nowKey();
    if (k === RELOJ.clave && mes === RELOJ.mes) return;
    if (mes !== RELOJ.mes && state.mes === RELOJ.mes) {
      if (algoAbierto()) return;            // se intenta otra vez en un minuto, sin interrumpir
      location.reload(); return;
    }
    RELOJ.clave = k; RELOJ.mes = mes;
    try { aplicarTemporada(); } catch (e) {}
    renderAll();
    try { if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }, function () {}); } catch (e) {}
  }
  setInterval(ponerseAlDia, 60 * 1000);
  document.addEventListener("visibilitychange", ponerseAlDia);
  window.addEventListener("focus", ponerseAlDia);

  // --- Diciembre ---
  // Lo que toca hoy, como se vive en Colombia
  function fechaDecembrina(d) {
    d = d || new Date();
    var m = d.getMonth(), n = d.getDate();
    if (m === 0) return n === 1 ? "¡Feliz año nuevo!" : n === 6 ? "Hoy llegan los Reyes Magos" : n <= 6 ? "Cierra la temporada: Reyes Magos el 6 de enero" : "";
    if (m !== 11) return "";
    if (n === 7) return "Hoy es la noche de velitas";
    if (n === 8) return "Día de la Inmaculada";
    if (n === 24) return "Nochebuena · Último día de la novena";
    if (n >= 16 && n <= 23) return "Novena de aguinaldos · Día " + (n - 15);
    if (n === 25) return "¡Feliz Navidad!";
    if (n === 31) return "Hoy se despide el año";
    if (n > 25) return "Se viene el año nuevo";
    return "Temporada de alumbrados";
  }
  function pintarDiciembre() {
    var on = root.classList.contains("navidad"), chip = $("temporada-chip"), card = $("hoy-card");
    if (on && !chip) {
      chip = document.createElement("p"); chip.className = "temporada-chip"; chip.id = "temporada-chip";
      var s = $("saludo-h"); if (s && s.parentNode) s.parentNode.insertBefore(chip, s);
    }
    if (chip) { chip.hidden = !on; if (on) chip.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7Z"/></svg><span>' + esc(fechaDecembrina()) + "</span>"; }
    if (card && on && !card.querySelector(".luces")) {
      var l = document.createElement("i"); l.className = "luces"; l.setAttribute("aria-hidden", "true");
      for (var i = 0; i < 11; i++) { var b = document.createElement("b"); b.style.setProperty("--i", i); l.appendChild(b); }
      card.appendChild(l);
    }
  }
  var _aplicarTemporada0 = aplicarTemporada;
  aplicarTemporada = function () { _aplicarTemporada0.apply(this, arguments); pintarDiciembre(); };
  var _renderAllDic = renderAll;
  renderAll = function () { _renderAllDic.apply(this, arguments); pintarDiciembre(); };
  pintarDiciembre();
  window.__diciembre = { fecha: fechaDecembrina, alDia: ponerseAlDia, reloj: RELOJ };   // usado en pruebas
