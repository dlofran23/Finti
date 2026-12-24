  // ===================== Pregúntale entiende frases largas (18 de diciembre de 2026) =====================
  // El dueño pidió que la persona pueda escribir frases largas, como le habla a un amigo, y que Finti la entienda, piense
  // antes de responder y le conteste con sus números. Una frase larga trae contexto (cómo se siente, qué le pasó, para qué
  // lo quiere) y una pregunta. Aquí Finti la lee entera en tres pasos:
  // 1. Señales: Montos dichos en palabras ("cien mil", "un millón"), un mes, una persona, cómo se siente, algo que pasó.
  // 2. Una idea: Elige el plan de respuesta que mejor sirve (una deuda que no baja, un gasto inesperado, una meta...).
  // 3. La respuesta: Primero dice en una línea lo que entendió y después responde con sus números. Si le falta un dato
  //    (cuánto cuesta el viaje, qué tasa le ofrecen), lo pregunta y sigue con la respuesta.
  // Si ninguna idea encaja, busca la pregunta dentro de la frase ("..., ¿qué me recomiendas recortar?"). Todo se calcula
  // en el dispositivo; nada sale de él.

  var PR_LARGA_MIN = 8;   // palabras desde las que una frase se lee entera, como frase larga
  var PR_PERSONAS = { mama: "tu mamá", mami: "tu mamá", papa: "tu papá", papi: "tu papá", hermano: "tu hermano", hermana: "tu hermana",
    hijo: "tu hijo", hija: "tu hija", esposo: "tu esposo", esposa: "tu esposa", novio: "tu novio", novia: "tu novia", pareja: "tu pareja",
    amigo: "tu amigo", amiga: "tu amiga", primo: "tu primo", prima: "tu prima", tio: "tu tío", tia: "tu tía", abuelo: "tu abuelo",
    abuela: "tu abuela", cunado: "tu cuñado", cuñado: "tu cuñado", cunada: "tu cuñada", cuñada: "tu cuñada", suegro: "tu suegro",
    suegra: "tu suegra", vecino: "tu vecino", vecina: "tu vecina", jefe: "tu jefe" };
  var PR_RX_PERSONA = new RegExp("\\b(?:mi|mis|a mi|al|a la|a el) (" + Object.keys(PR_PERSONAS).join("|") + ")\\b");
  var PR_RX_SENTIR = /\b(estresad[oa]|preocupad[oa]|agobiad[oa]|angustiad[oa]|apretad[oa]|asustad[oa]|desesperad[oa]|frustrad[oa]|cansad[oa]|me da miedo|me da pena|me da verguenza|sufriendo|pesad[oa]|ufff?|uff)\b/;

  // ---------- 1. Señales ----------
  function prLMontos(texto) {   // montos de la frase, ya en cifras ("cien mil pesos" es 100000)
    var f = typeof prFormaComun === "function" ? prFormaComun(texto) : prNorm(texto);
    return (f.match(/\b\d{4,10}\b/g) || []).map(Number).filter(function (v) { return v >= 5000 && !(v >= 2020 && v <= 2040); });
  }
  function prLMes(t) {   // "en junio", "el otro año"
    var i = -1;
    MESES.forEach(function (m, k) { if (new RegExp("\\b" + m + "\\b").test(t)) i = k; });
    if (i > -1) { var n = (i - new Date().getMonth() + 12) % 12 || 12; return { n: n, txt: "en " + MESES[i] }; }
    if (/\b(el otro ano|el proximo ano|el ano que viene|en un ano)\b/.test(t)) return { n: 12, txt: "en un año" };
    if (/\b(?:el|del) (otro|proximo|siguiente) semestre\b/.test(t)) return { n: 6, txt: "en seis meses" };
    if (/\bsemana santa\b/.test(t)) return { n: (2 - new Date().getMonth() + 12) % 12 || 12, txt: "en Semana Santa" };
    return null;
  }
  function prLSenales(texto) {
    var t = prNorm(texto), p = PR_RX_PERSONA.exec(t);
    return { t: t, montos: prLMontos(texto), mes: prLMes(t), persona: p ? PR_PERSONAS[p[1]] : "", sentir: PR_RX_SENTIR.test(t), quincena: /\bquincena/.test(t) };
  }
  function prLTasaMes(ea) { return Math.pow(1 + ea / 100, 1 / 12) - 1; }
  function prLTasaTxt(x) { return String(Math.round(x * 10) / 10).replace(".", ","); }
  function prLCara() {   // la deuda que más cobra (o la tarjeta, si se nombra)
    return (state.deudas || []).filter(function (d) { return d.saldo > 0; }).sort(function (a, b) { return (b.tasa || 0) - (a.tasa || 0); })[0] || null;
  }
  function prLEntendi(txt) { return '<p class="pr-entendi">Entendí: ' + cap(txt) + "</p>"; }
  function prLRedondeo(v) { return Math.ceil(v / 1000) * 1000; }

  // Lo que se puede mover sin tocar lo necesario: Lo que queda para gustos este mes y el colchón
  function prLGustosLibres() {
    var t = totalsOf(cur()), libre = 0;
    Object.keys(t.byCat).forEach(function (id) { var c = catById(id); if (c && c.group === "gus") libre += Math.max(0, t.byCat[id].plan - t.byCat[id].real); });
    return libre;
  }
  // De dónde sacar un gasto de una vez (un imprevisto, una compra) sin endeudarse
  function prLDeDonde(monto) {
    var gus = prLGustosLibres(), col = prColchon(), lis = [], resto = monto;
    var nomCol = col.meta ? esc(col.meta.nombre) : "tus cuentas";
    if (gus > 0) { var a = Math.min(resto, gus); lis.push("<li><b>Lo que te queda para gustos este mes</b> (" + money(gus) + "): Pausarlo cubre " + money(a) + ".</li>"); resto -= a; }
    if (resto > 0 && col.tiene > 0) {
      var b = Math.min(resto, col.tiene), meses = b > 600000 ? 6 : 3;
      lis.push("<li><b>Tu colchón</b> (" + nomCol + ", " + money(col.tiene) + "): Para esto existe. Toma " + money(b) + " y repónlo con " + money(prLRedondeo(b / meses)) + " al mes durante " + prMeses(meses) + ".</li>");
      resto -= b;
    }
    if (resto > 0) lis.push("<li><b>Lo que falta</b> (" + money(resto) + "): Antes de pasarlo a la tarjeta, pregunta si te lo dejan pagar en partes sin intereses.</li>");
    return "<ol class=\"pr-lista\">" + lis.join("") + "</ol>";
  }
  // Un gasto fijo que sube: De qué gustos sacarlo cada mes, sin tocar lo necesario
  function prLRecortes(monto) {
    var porCat = {};
    cur().gastos.forEach(function (r) { var c = catById(r.cat); if (c && c.group === "gus") porCat[r.cat] = (porCat[r.cat] || 0) + Math.max(r.plan, r.real); });
    var ids = Object.keys(porCat).filter(function (id) { return porCat[id] > 0; }).sort(function (a, b) { return porCat[b] - porCat[a]; }), resto = monto, lis = [];
    ids.forEach(function (id) {
      if (resto <= 0) return;
      var menos = Math.min(resto, prLRedondeo(porCat[id] * 0.25));
      lis.push("<li><b>" + esc(cap(prCatNombre(id))) + "</b>: " + money(menos) + " menos al mes (de " + money(porCat[id]) + " a " + money(porCat[id] - menos) + ").</li>");
      resto -= menos;
    });
    if (resto > 0) lis.push("<li><b>Lo que falta</b> (" + money(resto) + "): Revisa tus suscripciones y los domicilios, o súbele un poco a tus ingresos si puedes.</li>");
    return lis.length ? "<ol class=\"pr-lista\">" + lis.join("") + "</ol>" : "";
  }
  // Ahorrar para algo en un plazo
  function prLPlan(monto, mes, quincena, que) {
    var t = totalsOf(cur()), ing = t.ingReal || t.ingPlan, n = mes ? mes.n : 12, al = prLRedondeo(monto / n);
    var h = "<p>Para tener <b>" + money(monto) + "</b>" + (que ? " para " + esc(que) : "") + " " + (mes ? mes.txt : "en un año") + ", aparta <b>" + money(al) + " al mes</b> durante " + prMeses(n)
      + (quincena ? ": Son <b>" + money(prLRedondeo(al / 2)) + " cada quincena</b>" : "") + ".</p>";
    if (ing > 0) {
      var pc = al / ing;
      h += "<p>Es el " + prPct(pc) + " de lo que te entra. " + (pc <= 0.1 ? "Muy alcanzable: Apártalo apenas te paguen y casi no lo sientes." : pc <= 0.2 ? "Se puede: Apártalo apenas te paguen, antes de gastar en lo demás." : "Es bastante para tu mes: Puedes darte más tiempo o empezar con menos y subirlo cuando puedas.") + "</p>";
    }
    return h + "<p>Créala como meta en Metas y te voy mostrando cuánto llevas.</p>";
  }
  function prLMontosChips(l) { return l.map(function (v) { return money(v); }); }

  // ---------- 2. Las ideas: Cada una sabe reconocer su caso y responderlo ----------
  // [nombre, ¿es su caso?, respuesta]. Van de la más específica a la más general.
  var PR_IDEAS = [
    ["preste", function (s) { return /\b(le |les )?(preste|di prestad[oa]s?)\b/.test(s.t) && !/\bme prest/.test(s.t); }, function (s) {
      var quien = s.persona || "esa persona";
      if (s.montos.length) return prLSeguir("Le presté " + money(s.montos[0]) + " a " + quien.replace(/^tu /, "mi "));
      PR.larga = { tipo: "preste", quien: quien };
      return { html: prLEntendi("Le prestaste plata a " + esc(quien) + " y quieres llevar la cuenta de lo que te debe.")
        + "<p>Lo anotamos en un paso: Dime cuánto le prestaste y lo guardo como plata que te deben.</p>"
        + "<p>Cuando te pague, me escribes \"" + esc(cap(quien.replace(/^tu /, "mi "))) + " me pagó\" y lo descuento.</p><p>¿Cuánto le prestaste?</p>",
        chips: prLMontosChips([50000, 100000, 200000, 500000]) };
    }],
    ["consolidar", function (s) { return /\b(credito|prestamo|libre inversion|compra de cartera)\b/.test(s.t) && /\b(pagar|pasar|recoger|unificar|consolidar|comprar|cubrir|tapar)\b.*\b(tarjeta|tarjetas|deuda|deudas)\b|compra de cartera/.test(s.t); }, function (s) {
      var d = prLCara(), pc = /(\d+(?:[.,]\d+)?) ?(?:%|por ciento)/.exec(s.t.replace(/ por ciento/, "%"));
      if (pc && d) { var rt = prLTasa(d, parseFloat(pc[1].replace(",", ".")), /mensual|mes vencido|\bm ?v\b|al mes/.test(s.t)); rt.html = prLEntendi("Te ofrecen pasar la deuda de la tarjeta a otro crédito y quieres saber si vale la pena.") + rt.html; return rt; }
      PR.larga = d ? { tipo: "tasa", deuda: d } : null;
      return { html: prLEntendi("Te ofrecieron un crédito para pagar la tarjeta y quieres saber si te conviene.")
        + "<p>Te conviene solo si la tasa del crédito es más baja que la de tu deuda" + (d && d.tasa ? ": <b>" + esc(d.nombre || "Tu tarjeta") + "</b> te cobra " + prLTasaTxt(d.tasa) + " % E. A." : ".") + "</p>"
        + "<ul class=\"pr-lista\"><li><b>Compara la tasa efectiva anual</b> (E. A.), no la mensual, y suma seguros y comisiones.</li>"
        + "<li><b>Mira el plazo</b>: Una cuota más baja a más años puede salir más cara en total.</li>"
        + "<li><b>No vuelvas a llenar la tarjeta</b>: Si la usas otra vez, quedas con las dos deudas.</li></ul>"
        + (d ? "<p>¿Qué tasa te ofrecen? Escríbemela, por ejemplo \"al 20 %\", y te digo cuánto te ahorrarías.</p>" : ""),
        chips: d ? ["Me ofrecen el 18 %", "Me ofrecen el 24 %", "¿Qué es la tasa efectiva anual?"] : ["¿Qué es la tasa efectiva anual?"] };
    }],
    ["cdtODeuda", function (s) { return /\b(cdt|invertir|inversion|ahorrarlo|guardarlo|meterlo|fiducia|ahorrar)\b/.test(s.t) && /\b(deuda|deudas|tarjeta|credito|prestamo)\b/.test(s.t) && /\b(o|o mejor|vs|versus)\b/.test(s.t) && !!prLCara(); }, function (s) {
      var d = prLCara(), m = s.montos[0], r = prLSeguir("¿Ahorro o pago la deuda?");
      var h = prLEntendi((m ? "Tienes " + money(m) + " ahorrados y dudas entre " + (/cdt/.test(s.t) ? "un CDT" : "ahorrarlos") : "Dudas entre " + (/cdt/.test(s.t) ? "un CDT" : "ahorrar")) + " y pagar la deuda.") + r.html;
      if (m && d && d.tasa) h += "<p>Para que lo veas en pesos: " + money(m) + " abonados a <b>" + esc(d.nombre || "tu deuda") + "</b> te ahorran unos <b>" + prMil(m * d.tasa / 100) + " de intereses en un año</b>. Un CDT tendría que pagarte más del " + prLTasaTxt(d.tasa) + " % para ganarle, y ninguno paga eso.</p>";
      return { html: h, chips: r.chips };
    }],
    ["deudaNoBaja", function (s) { return /\b(deuda|deudas|tarjeta|credito|prestamo|cuota|saldo)\b/.test(s.t) && /\b(no baja|no bajan|casi no baja|no se mueve|sigue (casi )?igual|siguen (casi )?igual|queda (casi )?igual|no avanza|nunca baja|no disminuye|no se acaba|como salgo|salir de (eso|esa|esto|ahi|la deuda|las deudas|deudas))\b/.test(s.t); }, function (s) {
      var d = prLCara(), r = prLSeguir("¿Cómo salgo más rápido de las deudas?"), h = prLEntendi("Pagas la cuota cada mes y sientes que la deuda no baja.");
      if (d && d.tasa) {
        var i = d.saldo * prLTasaMes(d.tasa);
        h += "<p>Pasa porque buena parte de la cuota se va en intereses: Este mes <b>" + esc(d.nombre || "tu deuda") + "</b> te cobra unos <b>" + prMil(i) + "</b> solo de intereses"
          + (d.cuota > i ? ", y de tu cuota de " + money(d.cuota) + " solo unos " + prMil(d.cuota - i) + " bajan la deuda" : "") + ".</p>";
      }
      return { html: h + r.html, chips: r.chips };
    }],
    ["imprevisto", function (s) { return /\b(se enferm\w*|enferm[oa]|hospital|clinica|urgencias|examenes|medicamentos?|cirugia|operacion|accidente|calamidad|funeral|entierro|se murio|fallecio|no tenia presupuestad\w*|no estaba presupuestad\w*|no lo tenia (presupuestado|planeado)|inesperad\w*|imprevisto)\b/.test(s.t) && /\b(tuve que|me toco|toco|se me presento|me salio|pague|pagar|gaste|gastar)\b/.test(s.t); }, function (s) {
      var enf = /enferm|hospital|clinica|urgencias|examenes|medicament|cirugia|operacion|accidente/.test(s.t), m = s.montos[0];
      var h = prLEntendi("Tuviste un gasto que no esperabas" + (s.persona && enf ? " por la salud de " + s.persona : "") + " y quieres reorganizar el mes.")
        + "<p>Lo siento mucho" + (s.persona && enf ? ", espero que " + esc(s.persona) + " se mejore pronto" : "") + ". Vamos a reorganizar el mes con calma, sin tocar lo necesario ni tus pagos.</p>";
      if (m) return { html: h + "<p>Para cubrir " + money(m) + ", en este orden:</p>" + prLDeDonde(m), chips: ["¿Cuánto puedo gastar hoy?", "¿Cómo cierro el mes?"] };
      var gus = prLGustosLibres(), col = prColchon();
      PR.larga = { tipo: "imprevisto" };
      return { html: h + "<p>Hoy tienes " + money(gus) + " libres para gustos este mes" + (col.tiene > 0 ? " y " + money(col.tiene) + " en tu colchón" : "") + ". De ahí sale primero, antes que de la tarjeta.</p><p>¿Cuánto fue el gasto? Así te digo exactamente de dónde sacarlo.</p>",
        chips: prLMontosChips([200000, 500000, 1000000]) };
    }],
    ["subidaFijo", function (s) { return !/\b(sueldo|salario|ingreso|ingresos|me pagan)\b/.test(s.t) && /\b(subieron|subio|subira|sube|suben|va a subir|van a subir|aumentaron|incrementaron|aumento|aumenta)\b.*\b(arriendo|administracion|servicios|luz|agua|gas|internet|pension|colegio|cuota|seguro|plan|gimnasio|pasaje|pasajes)\b|\b(arriendo|administracion|servicios|pension|colegio|cuota)\b.*\b(subio|subieron|sube|suben|aumento|aumenta|va a subir|subira)\b/.test(s.t); }, function (s) {
      var que = (/\b(arriendo|administracion|servicios|luz|agua|gas|internet|pension|colegio|cuota|seguro|plan|gimnasio|pasajes?)\b/.exec(s.t) || [, "gasto"])[1];
      var nom = { administracion: "la administración", pension: "la pensión", luz: "la luz", agua: "el agua", gas: "el gas", cuota: "la cuota", servicios: "los servicios", pasaje: "el pasaje", pasajes: "los pasajes" }[que] || "el " + que;
      var m = s.montos[0];
      if (!m) { PR.larga = { tipo: "subida", nom: nom }; return { html: prLEntendi("Te subieron " + nom + " y quieres saber de dónde sacarlo.") + "<p>Lo resolvemos con tus gustos, sin tocar lo necesario. ¿Cuánto te subió al mes?</p>", chips: prLMontosChips([50000, 100000, 200000]) }; }
      return prLSubida(nom, m);
    }],
    ["compraSinDeuda", function (s) { return s.montos.length > 0 && /\b(sin endeudarme|sin deudas|sin tarjeta|sin credito|sin pedir prestado|de donde (saco|sacar|lo saco|la saco)|como (lo |la )?(pago|junto|reuno))\b/.test(s.t); }, function (s) {
      var m = s.montos[0], cosa = (/\b(celular|computador|portatil|carro|moto|nevera|lavadora|televisor|cama|colchon|estufa|bicicleta|tablet|gafas|matricula|semestre)\b/.exec(s.t) || [])[1];
      var col = prColchon(), lis = [];
      if (col.tiene >= m) lis.push("<li><b>Si es urgente</b>: Sácalo de tu colchón (tienes " + money(col.tiene) + ") y repónlo con " + money(prLRedondeo(m / 6)) + " al mes durante 6 meses.</li>");
      else if (col.tiene > 0) lis.push("<li><b>Si es urgente</b>: Tu colchón (" + money(col.tiene) + ") cubre una parte. El resto, pausando gustos este mes.</li>");
      lis.push("<li><b>Si puedes esperar</b>: Aparta " + money(prLRedondeo(m / 3)) + " al mes y lo tienes en 3 meses, o " + money(prLRedondeo(m / 6)) + " al mes en 6.</li>");
      if (cosa && /celular|computador|portatil|televisor|tablet|nevera|lavadora/.test(cosa)) lis.push("<li><b>Mira también un modelo anterior o reacondicionado</b>: Suele costar bastante menos.</li>");
      return { html: prLEntendi("Necesitas unos " + money(m) + (cosa ? " para " + ({ matricula: "la matrícula", portatil: "el portátil", nevera: "la nevera", lavadora: "la lavadora", moto: "la moto", cama: "la cama", estufa: "la estufa", bicicleta: "la bicicleta", tablet: "la tablet", gafas: "las gafas", colchon: "el colchón" }[cosa] || "el " + cosa) : "") + " y no quieres endeudarte.")
        + "<p>Para " + money(m) + " sin deudas tienes dos caminos:</p><ol class=\"pr-lista\">" + lis.join("") + "</ol>", chips: ["¿Tengo fondo de emergencia?", "¿Cuánto puedo gastar hoy?"] };
    }],
    ["vivirJuntos", function (s) { return /\b(vivir juntos|irnos a vivir|irme a vivir|independizarme|vivir sol[oa])\b/.test(s.t); }, function (s) { return prLVivir(s.montos[0], /juntos|irnos|pareja|novi[oa]/.test(s.t)); }],
    ["carro", function (s) { return /\b(carro|moto|vehiculo)\b/.test(s.t) && /\b(comprar\w*|sacar\w*|tener|ahorrar|alcanza)\b/.test(s.t); }, function (s) {
      var t = totalsOf(cur()), ing = t.ingReal || t.ingPlan, cosa = /moto/.test(s.t) ? "la moto" : "el carro", m = s.montos[0];
      var h = prLEntendi("Quieres " + (/moto/.test(s.t) ? "una moto" : "un carro") + (s.mes ? " " + s.mes.txt : "") + " y saber si te alcanza.");
      h += "<p>Pensémoslo en dos partes, porque " + cosa + " cuesta más que su precio:</p><ol class=\"pr-lista\">"
        + "<li><b>" + (/moto/.test(s.t) ? "Comprarla" : "Comprarlo") + "</b>: " + (m ? "Para " + money(m) + (s.mes ? " " + s.mes.txt : " en un año") + " aparta " + money(prLRedondeo(m / (s.mes ? s.mes.n : 12))) + " al mes." : "Con el precio te digo cuánto apartar cada mes.") + "</li>"
        + "<li><b>" + (/moto/.test(s.t) ? "Tenerla" : "Tenerlo") + "</b>: Seguro, SOAT, impuesto, gasolina, parqueadero y mantenimiento" + (ing > 0 ? ". Como referencia, que todo eso no pase de un 15 % de lo que te entra: Unos " + prMil(ing * 0.15) + " al mes" : "") + ".</li></ol>";
      if (m) return { html: h, chips: ["¿Cuánto debería ahorrar al mes?", "¿En qué gasto más?"] };
      PR.larga = { tipo: "meta", que: cosa, mes: s.mes || { n: 12, txt: "en un año" }, quincena: s.quincena };
      return { html: h + "<p>¿Cuánto cuesta más o menos " + cosa + " que quieres?</p>", chips: prLMontosChips([20000000, 40000000, 60000000]) };
    }],
    ["meta", function (s) { return /\b(ahorrar|guardar|juntar|reunir|apartar|ahorro)\b/.test(s.t) && /\b(viaje|viajar|irme|irnos|paseo|vacaciones|casa|apartamento|matrimonio|boda|estudio|estudiar|semestre|matricula|curso|computador|portatil|celular|regalo|fiesta|cumpleanos|quince|navidad|mascota|negocio)\b/.test(s.t) && !/\b(prima|cesantias|fondo de emergencia|colchon)\b/.test(s.t); }, function (s) {
      var que = (/\b(viaje|viajar|paseo|vacaciones|casa|apartamento|matrimonio|boda|matricula|semestre|curso|computador|portatil|celular|regalo|fiesta|cumpleanos|negocio)\b/.exec(s.t) || [, "tu meta"])[1];
      que = { viajar: "el viaje", viaje: "el viaje", paseo: "el paseo", vacaciones: "las vacaciones", casa: "la casa", matrimonio: "el matrimonio", boda: "la boda", fiesta: "la fiesta", cumpleanos: "el cumpleaños", portatil: "el portátil", matricula: "la matrícula", "tu meta": "tu meta" }[que] || "el " + que;
      var m = s.montos[0], h = prLEntendi("Quieres ahorrar para " + que + (s.mes ? " " + s.mes.txt : "") + (s.quincena ? " y saber cuánto guardar cada quincena" : "") + ".");
      if (m) return { html: h + prLPlan(m, s.mes, s.quincena, que), chips: ["¿Cómo creo una meta?", "¿Cuánto debería ahorrar al mes?"] };
      PR.larga = { tipo: "meta", que: que, mes: s.mes, quincena: s.quincena };
      return { html: h + "<p>¡Buen plan! Para decirte cuánto apartar" + (s.quincena ? " cada quincena" : " al mes") + " necesito un dato: ¿Cuánto cuesta más o menos " + que + "?</p>", chips: prLMontosChips([1000000, 2000000, 3000000]) };
    }],
    ["seMeDesaparece", function (s) { return /\b(se me desaparece|se me esfuma|se me va volando|se me evapora|no me dura|me dura (solo |como )?(\w+ )?(dias|semana)|se me acaba en|se me va en (\w+ )?(dias|una semana))\b/.test(s.t) || /\b(me pagan|me paguen|me consignan|llega el sueldo)\b/.test(s.t) && /\b(desaparece|se me va|se acaba|sufriendo|no me dura|vuela|ya no tengo|no me queda nada|no tengo nada|quedo en ceros)\b/.test(s.t); }, function () {
      var r = prLSeguir("¿Cuánto puedo gastar hoy?");
      return { html: prLEntendi("Apenas te pagan, la plata se va en pocos días y el resto de la quincena se hace largo.")
        + "<p>Pasa mucho, y se arregla con un orden para el día de pago:</p><ol class=\"pr-lista\">"
        + "<li><b>Apenas te paguen</b>, aparta lo fijo (arriendo, servicios, cuotas) y tu ahorro. Mejor si lo pasas a otra cuenta.</li>"
        + "<li><b>Lo que queda</b>, divídelo por los días que faltan para el próximo pago: Ese es tu tope de cada día.</li>"
        + "<li><b>Mira tu tope aquí</b> cada día, antes de gastar.</li></ol>" + r.html, chips: r.chips };
    }],
    ["enQueSeMeVa", function (s) { return /\b(en que se me (va|esta yendo|fue|van|esta llendo|esta iendo)|a donde se (me )?va|donde se me va|para donde se (me )?va|en que se (me )?(gasta|va))\b/.test(s.t); }, function (s) {
      var r = prLSeguir("¿En qué gasto más?");
      return { html: prLEntendi(/no (me )?alcanza|nunca me alcanza/.test(s.t) ? "Sientes que ganas bien, pero la plata no te alcanza. Miremos a dónde se va." : "Quieres saber a dónde se va tu plata.") + r.html, chips: r.chips };
    }],
    ["compararMesPasado", function (s) { return /\b(mes pasado|mes anterior)\b/.test(s.t) && /\b(compar\w*|frente|vs|mejor|peor|mas que|menos que|bien o|voy)\b/.test(s.t); }, function (s) {
      var cat = prCats(s.t).filter(function (id) { return id !== "ahorro"; })[0], nom = cat ? prCatNombre(cat) : "";
      var r = prLSeguir(cat ? "¿Gasté más en " + nom + " que el mes pasado?" : "¿Gasté más que el mes pasado?");
      return { html: prLEntendi("Quieres saber si este mes vas mejor o peor que el pasado" + (cat ? " en " + nom : "") + ".") + r.html, chips: r.chips };
    }],
    ["explicarSalud", function (s) { return /\b(no (lo )?entiendo|no (me )?queda claro|no comprendo|explic\w*|que (es|significa)|no se que es|que quiere decir|diferencia)\b/.test(s.t) && /\b(salud financiera|puntaje)\b/.test(s.t) && /\b(cierre|cierro|cerrar)\b/.test(s.t) || /\b(no (lo )?entiendo|explic\w*)\b/.test(s.t) && /\b(salud financiera|puntaje|cierre estimado)\b/.test(s.t); }, function () {
      var r = prLSeguir("¿Cuál es mi salud financiera?"), n = /(\d+) de 100/.exec(r.html.replace(/<[^>]+>/g, "")), u = prCierreUno();
      var h = prLEntendi("Quieres entender el puntaje y el cierre estimado, sin enredos.")
        + "<p>Son dos miradas distintas a tu mes.</p><ul class=\"pr-lista\">"
        + "<li><b>El puntaje de salud financiera</b>" + (n ? " (" + n[1] + " de 100)" : "") + " mira cómo vas hasta hoy: Si ahorras, si respetas tu plan y si tus deudas son manejables. Es como la nota del mes hasta ahora.</li>"
        + "<li><b>El cierre estimado</b> mira hacia adelante: Con cuánto terminarías el mes si sigues gastando al mismo ritmo." + (u && u.actual ? " Hoy da unos " + prMil(u.centro) + (u.centro < 0 ? " de menos" : " a favor") + "." : "") + "</li></ul>"
        + "<p>Por eso pueden decir cosas distintas: Puedes ir bien hasta hoy y aun así cerrar justo si el ritmo sigue igual.</p>";
      return { html: h, chips: ["¿Cómo cierro el mes?", "¿Cuánto puedo gastar hoy?"] };
    }],
    ["gasteDemasiado", function (s) { return (/\b(gaste|he gastado|estoy gastando|gastamos|gastado|me gaste|gastando)\b.*\b(demasiado|mucho|un monton|full|harto)\b/.test(s.t) || /\b(me pase|nos pasamos|se me fue la mano) (con|en)\b/.test(s.t)) && /\b(bajarle|bajar|reducir|recortar|controlar|menos|frenar|parar|dejar de)\b/.test(s.t); }, function (s) {
      var ids = prCats(s.t).filter(function (id) { return id !== "ahorro"; }), t = totalsOf(cur());
      var gus = ids.filter(function (id) { var c = catById(id); return c && c.group === "gus"; }), id = gus[0] || ids[0] || (prDesvios(t)[0] || {}).id;
      var noms = ids.map(prCatNombre).concat(/domicilio/.test(s.t) && !ids.some(function (x) { return /aliment|domic/.test(x); }) ? ["domicilios"] : []);
      var r = id ? prLSeguir("¿Cuánto me ahorro si recorto " + prCatNombre(id) + " un 20 %?") : prLSeguir("¿En qué gasto más?");
      return { html: prLEntendi("Este mes se te fue la mano" + (noms.length ? " en " + esc(noms.join(" y en ")) : "") + " y quieres bajarle sin dejar de disfrutar.") + r.html
        + "<p>Sin dejar de vivir: No se trata de quitar todo. Quédate con lo que más disfrutas y recorta lo que haces por costumbre, como pedir domicilio entre semana.</p>", chips: r.chips };
    }],
    ["cuantoQuedaEnCat", function (s) { return /\bcuanto (me |nos )?(queda|quedan|resta|falta)\b/.test(s.t) && !/\b(si|despues de|luego de|cuando) (pago|pague|pagar|pagara|pagamos|cancelo|cancelar)\b|\blibre\b/.test(s.t) && prCats(s.t).filter(function (id) { return id !== "ahorro"; }).length > 0; }, function (s) {
      var id = prCats(s.t).filter(function (x) { return x !== "ahorro"; })[0], r = prLSeguir("¿Cuánto me queda en " + prCatNombre(id) + "?");
      return { html: prLEntendi("Quieres saber cuánto te queda para " + esc(prCatNombre(id)) + " sin pasarte de lo que planeaste.") + r.html, chips: r.chips };
    }],
    ["noSeCuantoGaste", function (s) { return /\bno se (ni )?cuanto (he gastado|llevo|gaste|me he gastado|me gaste|llevamos|hemos gastado|gastamos)\b|\bperd\w* la cuenta de (lo que|cuanto)\b/.test(s.t); }, function (s) {
      var r = prLSeguir("¿Cuánto llevo gastado este mes?"), dic = /diciembre|navidad|regalos|novena/.test(s.t);
      return { html: prLEntendi(dic ? "Entre regalos y comidas de diciembre perdiste la cuenta de lo que llevas gastado." : "Perdiste la cuenta de lo que llevas gastado este mes.") + r.html
        + (dic ? "<p>Diciembre pesa para todos. Lo importante es que lo estás mirando a tiempo.</p>" : ""), chips: r.chips };
    }],
    ["planAnual", function (s) { return (/\b(el otro ano|el proximo ano|el ano que viene|ano nuevo|para 20\d\d)\b/.test(s.t) && /\b(plan|juicios\w*|organiz\w*|ordenad\w*|ahorrar mas|mejorar|propositos?)\b/.test(s.t) || /\barmar(me)? un plan\b|\bun plan (de ahorro|financiero|para mi plata)\b/.test(s.t)) && !/\b(carro|moto|casa|viaje|apartamento)\b/.test(s.t); }, function () {
      var t = totalsOf(cur()), ing = t.ingReal || t.ingPlan, tasa = ing > 0 ? t.ahorro / ing : 0, d = prLCara(), col = prColchon(), lis = [];
      lis.push("<li><b>En enero, tu presupuesto</b>: " + (ing > 0 ? "Hoy te entran " + money(ing) + " al mes. " : "") + "Dale un destino a cada peso antes de gastarlo.</li>");
      lis.push("<li><b>Ahorra primero</b>: " + (ing > 0 ? "Hoy ahorras el " + prPct(tasa) + " de lo que te entra. " + (tasa >= 0.2 ? "¡Muy bien! Mantenlo" : "Apunta al 10 % o más") + " y apártalo apenas te paguen." : "Aparta el 10 % apenas te paguen.") + "</li>");
      lis.push("<li><b>Tus deudas</b>: " + (d && d.tasa ? "Todo lo extra a " + esc(d.nombre || "la deuda más cara") + " (" + prLTasaTxt(d.tasa) + " % E. A.), la que más te cobra." : "Que sigan en cero: Usa la tarjeta solo si la pagas completa cada mes.") + "</li>");
      lis.push("<li><b>Un colchón</b>: Junta 3 meses de lo necesario, unos " + prMil(col.nec * 3) + (col.meta ? ". " + esc(col.meta.nombre) + " ya va en " + money(col.tiene) : "") + ".</li>");
      return { html: prLEntendi("Quieres ser más juicioso con la plata el próximo año y armar un plan.") + "<p>¡Claro! Te propongo un plan de cuatro pasos, con tus números de hoy:</p><ol class=\"pr-lista\">" + lis.join("") + "</ol><p>¿Por cuál quieres empezar?</p>",
        chips: ["¿Cuánto debería ahorrar al mes?"].concat(d ? ["¿Cómo salgo más rápido de las deudas?"] : [], ["¿Tengo fondo de emergencia?"]) };
    }],
    ["independiente", function (s) { return /\b(independiente|freelance|freelancer|prestacion de servicios|ingresos? (variables?|cambian|no (son )?fijos?)|no tengo (sueldo|salario) fijo|gano diferente cada mes|cambian (mucho )?cada mes|trabajo por mi cuenta)\b/.test(s.t) && /\b(presupuesto|organiz\w*|como hago|manejo|planear|ahorrar)\b/.test(s.t); }, function () {
      var vals = monthKeys().slice(-6).map(function (k) { return totalsOf(state.meses[k]).ingReal; }).filter(function (v) { return v > 0; });
      var min = vals.length >= 2 ? Math.min.apply(null, vals) : 0, max = vals.length >= 2 ? Math.max.apply(null, vals) : 0;
      var h = prLEntendi("Eres independiente, tus ingresos cambian cada mes y quieres un presupuesto que aguante.")
        + "<p>Con ingresos que cambian, el truco es armar el presupuesto con un <b>mes bajo</b>, no con el promedio.</p>"
        + (min ? "<p>En tus últimos " + vals.length + " meses te entró entre " + money(min) + " y " + money(max) + ".</p>" : "")
        + "<ol class=\"pr-lista\"><li><b>Tu base</b>: Usa lo que te entra en un mes flojo" + (min ? " (unos " + money(min) + ")" : "") + ". Con eso cubres lo necesario y tus pagos.</li>"
        + "<li><b>Los meses buenos</b>: Lo que pase de esa base va primero a un colchón de 3 meses y después a deudas y metas.</li>"
        + "<li><b>Págate un sueldo</b>: Pasa a tu cuenta del día a día la misma cifra cada mes. En los meses flojos, la diferencia sale del colchón.</li></ol>"
        + "<p>Y apenas te paguen, separa lo de la seguridad social (salud y pensión).</p>";
      return { html: h, chips: ["¿Tengo fondo de emergencia?", "¿Cuánto pago de seguridad social?"] };
    }],
    ["empezar", function (s) { return /\b(por donde (empiezo|empezar|arranco|comienzo)|no se nada de (finanzas|plata|economia|ahorro)|no se como (organizarme|empezar)|me ayudas a organizarme|ayudame a organizarme|quiero organizarme)\b/.test(s.t) || s.sentir && /\b(ayud\w*|organiz\w*|empez\w*|empiezo)\b/.test(s.t); }, function (s) {
      PR.charla = { d: prChDatos() };
      var nose = /no se nada|no se como/.test(s.t), r = prChTema(nose && !s.sentir ? "nose" : "apretado")();
      var intro = nose ? "<p>No te preocupes: Nadie nace sabiendo de finanzas, y para empezar no necesitas saber mucho.</p>" : "";
      return { html: prLEntendi(nose ? "Quieres empezar a manejar tu plata y no sabes por dónde." : "La plata te tiene preocupado y quieres ordenarte.") + intro + r.html, chips: r.chips, charla: true };
    }]
  ];

  // ---------- 3. Las respuestas que necesitan algo más ----------
  function prLTasa(d, b, mensual) {
    var ea = mensual ? (Math.pow(1 + b / 100, 12) - 1) * 100 : b, dif = d.saldo * (prLTasaMes(d.tasa) - prLTasaMes(ea));
    var h = mensual ? "<p>Un " + prLTasaTxt(b) + " % mensual es un " + prLTasaTxt(ea) + " % E. A.</p>" : "";
    if (ea >= d.tasa - 0.5) return { html: "<p>Con " + (mensual ? "esa tasa" : "el " + prLTasaTxt(b) + " %") + " no te conviene: Es casi lo mismo o más de lo que te cobra " + esc(d.nombre || "tu deuda") + " (" + prLTasaTxt(d.tasa) + " % E. A.).</p>" + h + "<p>Mejor sigue abonándole a la tarjeta lo que puedas.</p>", chips: ["¿Cómo salgo más rápido de las deudas?"] };
    return { html: "<p>Con el " + prLTasaTxt(ea) + " % E. A. pagarías unos <b>" + prMil(dif) + " menos de intereses al mes</b>, unos " + prMil(dif * 12) + " en un año, por los " + money(d.saldo) + " que debes en " + esc(d.nombre || "tu deuda") + ".</p>" + h
      + "<p>Te conviene si el plazo no es mucho más largo, si no te cobran seguros o comisiones que se coman ese ahorro y si no vuelves a usar la tarjeta para lo mismo.</p>", chips: ["¿Cómo salgo más rápido de las deudas?", "¿Cuánto pago de intereses?"] };
  }
  function prLSubida(nom, m) {
    var rec = prLRecortes(m);
    return { html: prLEntendi("Te subieron " + nom + " " + money(m) + " y quieres saber de dónde sacarlos.")
      + "<p>Son <b>" + money(m) + " más al mes</b>, " + money(m * 12) + " al año. Lo más sano es sacarlos de tus gustos, sin tocar lo necesario" + (rec ? ":" : ".") + "</p>" + rec
      + "<p>Así tu mes queda como antes. Ajusta esas categorías en tu presupuesto y te aviso si te pasas.</p>", chips: ["¿En qué gasto más?", "¿Cómo cierro el mes?"] };
  }
  function prLVivir(arriendo, juntos) {
    var t = totalsOf(cur()), ing = t.ingReal || t.ingPlan, viv = 0;
    cur().gastos.forEach(function (r) { if (/vivienda|arriendo|servicios/.test(r.cat + " " + nrm(prCatNombre(r.cat)))) viv += Math.max(r.plan, r.real); });
    var col = prColchon(), h = prLEntendi(juntos ? "Quieren irse a vivir juntos y quieres saber cuánto les costaría al mes y si te alcanza." : "Quieres irte a vivir aparte y saber si te alcanza.");
    if (arriendo) {
      var parte = juntos ? arriendo / 2 : arriendo, queda = ing - (col.nec - viv) - parte;
      h += "<p>Con un arriendo de " + money(arriendo) + (juntos ? " (tu parte serían unos <b>" + money(prLRedondeo(parte)) + " al mes</b>)" : "") + " y lo demás que necesitas al mes, " + (queda >= 0 ? "te quedarían unos <b>" + prMil(queda) + "</b> para gustos, ahorro y deudas" : "te faltarían unos <b>" + prMil(queda) + "</b> al mes") + ".</p>"
        + "<p>" + (queda >= ing * 0.2 ? "Te alcanza con margen." : queda > 0 ? "Te alcanza, pero justo: Cuadren bien el mercado y los servicios desde el primer mes." : "Así no te alcanza: Busquen un arriendo más bajo o repartan distinto los gastos.") + "</p>";
      return { html: h, chips: ["¿En qué gasto más?", "¿Tengo fondo de emergencia?"] };
    }
    PR.larga = { tipo: "vivir", juntos: juntos };
    h += "<p>Parto de lo que ya pagas: Hoy tu vivienda (arriendo y servicios) es de " + money(viv) + " al mes, y lo necesario del mes suma " + money(col.nec) + ", con " + money(ing) + " que te entran.</p>"
      + (juntos ? "<p>Viviendo juntos, el arriendo y los servicios se suelen dividir, y el mercado sube, pero no al doble.</p>" : "")
      + "<p>¿Cuánto cuesta el arriendo del lugar que " + (juntos ? "miran" : "miras") + "? Con eso te digo si te alcanza.</p>";
    return { html: h, chips: prLMontosChips([1200000, 1500000, 2000000]) };
  }
  // Lo que falta por saber llega en el mensaje siguiente: "$ 500.000", "al 20 %"
  function prLContinuar(pl, texto) {
    var t = prNorm(texto), corta = t.split(" ").length <= 8, m = prLMontos(texto)[0];
    if (!corta) return null;
    if (pl.tipo === "tasa") { var pc = /(\d+(?:[.,]\d+)?) ?(?:%|por ciento)?/.exec(t.replace(/ por ciento/, "%")); if (pc && +pc[1].replace(",", ".") < 100) return prLTasa(pl.deuda, parseFloat(pc[1].replace(",", ".")), /mensual|mes vencido|\bm ?v\b|al mes/.test(t)); return null; }
    if (!m) return null;
    if (pl.tipo === "preste") return prLSeguir("Le presté " + money(m) + " a " + pl.quien.replace(/^tu /, "mi "));
    if (pl.tipo === "imprevisto") return { html: "<p>Para cubrir " + money(m) + ", en este orden:</p>" + prLDeDonde(m), chips: ["¿Cuánto puedo gastar hoy?", "¿Cómo cierro el mes?"] };
    if (pl.tipo === "subida") return prLSubida(pl.nom, m);
    if (pl.tipo === "vivir") return prLVivir(m, pl.juntos);
    if (pl.tipo === "meta") return { html: prLPlan(m, pl.mes, pl.quincena, pl.que), chips: ["¿Cómo creo una meta?", "¿Cuánto debería ahorrar al mes?"] };
    return null;
  }

  // ---------- 4. Cómo encaja en la conversación ----------
  // Pregúntale responde como siempre a lo que no es una frase larga. Lo de adentro se llama con prLSeguir.
  var _prResponderSinLarga = prResponder;
  function prLSeguir(pregunta) { var r = _prResponderSinLarga(pregunta) || {}; return { html: r.html || "", chips: r.chips || [], noEntendi: r.noEntendi }; }
  var PR_L_FUERA = /Crea tu cuenta|Puedes preguntarme cosas como estas/;
  // Si nada encaja, busca la pregunta dentro de la frase: Prueba sus partes, de la última a la primera
  function prLPartes(texto) {
    return nrm(texto).split(/[,;.?!¿¡]+|\s(?:pero|porque|entonces|asi que|y no se|no se si|y quiero saber|quiero saber|me gustaria saber)\s/)
      .map(function (x) { return x.trim(); }).filter(function (x) { return x.split(" ").length >= 3; }).reverse();
  }
  prResponder = function (texto) {
    var pl = PR.larga; PR.larga = null;
    if (pl) { var rc = prLContinuar(pl, texto); if (rc) { PR.ultIntent = "idea:" + pl.tipo; PR.ultima = { html: rc.html, intent: PR.ultIntent }; return rc; } }
    var s = prLSenales(texto);
    if (s.t.split(" ").length < PR_LARGA_MIN) return _prResponderSinLarga(texto);
    for (var i = 0; i < PR_IDEAS.length; i++) {
      if (!PR_IDEAS[i][1](s)) continue;
      var r;
      try { PR.espera = null; if (!/^empezar$/.test(PR_IDEAS[i][0])) PR.charla = null; r = PR_IDEAS[i][2](s); }
      catch (e) { reportarError("frases largas: " + (e && e.message), e && e.stack, "preguntas"); r = null; }
      if (r && r.html) {
        PR.ultIntent = r.charla ? "charla" : "idea:" + PR_IDEAS[i][0]; PR.ultima = { html: r.html, intent: PR.ultIntent };
        return { html: r.html, chips: r.chips };
      }
    }
    // Ninguna idea encaja: Responde como siempre, y si eso no sirve, busca la pregunta dentro de la frase
    var guarda = { ctx: PR.ctx, espera: PR.espera, compra: PR.compra }, out = _prResponderSinLarga(texto);
    if (out && (out.noEntendi || PR_L_FUERA.test(out.html || ""))) {
      var partes = prLPartes(texto);
      for (var j = 0; j < partes.length; j++) {
        PR.ctx = guarda.ctx; PR.espera = guarda.espera; PR.compra = guarda.compra;
        var r2 = _prResponderSinLarga(partes[j]);
        if (r2 && r2.html && !r2.noEntendi && !PR_L_FUERA.test(r2.html) && !/^(saludo|gracias|ayuda)$/.test(PR.ultIntent || "")) { out = r2; break; }
      }
    }
    // Si la persona cuenta cómo se siente, Finti lo reconoce antes de los números
    if (out && out.html && !out.noEntendi && s.sentir && !/te entiendo|lo siento|calma/i.test(out.html))
      out = { html: '<p class="pr-entendi">Te entiendo. Miremos tus números con calma.</p>' + out.html, chips: out.chips, guia: out.guia };
    return out;
  };
  // La línea de "Entendí" va arriba, pequeña; la cifra grande sigue siendo la respuesta
  var _prConCifraSinLarga = prConCifra;
  prConCifra = function (html) {
    var m = /^<p class="pr-entendi">[\s\S]*?<\/p>/.exec(html || "");
    return m ? m[0] + _prConCifraSinLarga(html.slice(m[0].length)) : _prConCifraSinLarga(html);
  };
  var _prReiniciarSinLarga = window.FinPreguntas.reiniciar;
  window.FinPreguntas.reiniciar = function () { PR.larga = null; return _prReiniciarSinLarga(); };
