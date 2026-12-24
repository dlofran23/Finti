  // ===================== Pregúntale conversa (18 de diciembre de 2026) =====================
  // El dueño vio que a "¿cómo estás?" Finti respondía "Mmm, esa no la entendí del todo", y pidió que entienda ese tipo de
  // conversación en general, no una frase suelta: saludos, cómo estás, quién eres, risas, chistes, cumplidos, quejas,
  // cómo se siente la persona, despedidas. Aquí Finti responde como un amigo, corto y cálido, y deja la puerta abierta a
  // la plata con un botón. Si la frase trae también una pregunta ("hola, ¿cómo estás? ¿Cuánto me queda?"), saluda en una
  // línea y responde la pregunta. Las respuestas cambian para no repetirse. Nada sale del dispositivo.

  // Cada tema: [nombre, expresión (sobre la frase sin tildes ni signos), respuestas posibles, botones]
  var PR_SOCIAL = [
    ["hola", /^(?:hola|holi|holis|ola|hey|ey|buenas|buenos dias|buenas tardes|buenas noches|buen dia|quiubo|quiubole|que hubo|epa|alo|saludos|hello|hi)(?:\s+(?:finti|amigo|amiga|parce|parcero|hermano|mano))?$/,
      ["¿En qué te ayudo hoy?", "Qué bueno verte. ¿Qué quieres revisar?", "Aquí estoy. ¿Qué miramos hoy?"],
      ["¿Cuánto me queda este mes?", "¿Cuánto puedo gastar hoy?", "¿Qué tengo que pagar esta semana?"]],
    ["bienYTu", /^(?:(?:yo|pues|aqui)\s+)?(?:bien|muy bien|todo bien|super bien|bien bien)\s+(?:y tu|y vos|y usted|gracias(?: y tu| y vos| y usted)?)$/,
      ["¡Yo muy bien, gracias! Aquí, listo para ayudarte cuando quieras."], ["¿Cómo voy este mes?", "¿Cuánto puedo gastar hoy?"]],
    ["queHaces", /^(?:y\s+)?(?:que (?:haces|estas haciendo|hacias|cuentas de nuevo)|en que andas|que andas haciendo)(?:\s+(?:finti|amigo|amiga|parce))?$/,
      ["Aquí, cuidando tus números. ¿Te ayudo con algo?", "Repasando tus cuentas para tenerte todo claro. ¿Qué quieres revisar?"],
      ["¿Qué puedo preguntarte?", "¿Cómo voy este mes?"]],
    ["comoEstas", /^(?:(?:hola|holi|ola|hey|ey|buenas|buenos dias|buenas tardes|buenas noches|quiubo|que hubo|epa|alo|oye|finti)\s+)*(?:y\s+)?(?:como (?:estas|esta|esta usted|te va|te ha ido|vas|andas|amaneciste|te fue|sigues|te sientes|has estado)|que tal(?: (?:estas|vas|todo|tu dia|el dia))?|que mas|que mas pues|todo bien|todo bien o que|bien o que|como va todo|como va tu dia|que cuentas|que me cuentas|que hay de nuevo|como me le va|como le va)(?:\s+(?:hoy|el dia|en el dia|esta semana|por alla|por ahi))?(?:\s+(?:finti|amigo|amiga|parce|parcero|hermano|mano))?$/,
      ["¡Muy bien, gracias por preguntar! Aquí, con ganas de ayudarte con tu plata. ¿Y tú cómo estás?",
        "¡Bien, bien! Contento de verte por aquí. ¿Y tú cómo vas?",
        "¡Todo bien por acá! Gracias por preguntar. ¿Cómo estás tú?"],
      ["Bien, gracias", "Más o menos", "¿Cómo voy este mes?"]],
    ["quienEres", /^(?:y\s+)?(?:quien (?:eres|sos|es finti|eres tu|me habla|esta ahi)|que eres|que es finti|como te llamas|cual es tu nombre|tienes nombre|eres (?:un |una )?(?:robot|bot|maquina|ia|inteligencia artificial|persona|humano|humana|real|de verdad|chatgpt|programa)|hablo con (?:una persona|un robot|alguien)|eres de verdad|quien te (?:creo|hizo|programo))$/,
      ["Soy Finti, tu compañero para la plata. No soy una persona: Soy un programa que responde con tus números, y todo lo calculo aquí, en tu dispositivo, sin enviar nada.",
        "Me llamo Finti. Te ayudo a entender en qué se te va la plata, cuánto te queda y cómo llegar a tus metas. No soy una persona, y tus números no salen de tu dispositivo."],
      ["¿Qué puedo preguntarte?", "¿Cómo voy este mes?"]],
    ["deDonde", /^(?:y\s+)?(?:de donde eres|donde vives|cuantos anos tienes|que edad tienes|tienes novi[oa]|tienes familia|que te gusta|que haces en tu tiempo libre|duermes|comes|eres hombre o mujer)$/,
      ["Vivo en tu celular, entre tus números. Lo que más me gusta es ver que te alcanza el mes y que llegas a tus metas.",
        "Soy de aquí, de tu dispositivo, y no duermo: Siempre estoy listo cuando me necesites."],
      ["¿Cómo voy este mes?", "¿Qué puedo preguntarte?"]],
    ["risa", /^(?:ja|je|ji|jo|ha|jaj|jej|js|xd|lol|lmao)[ajehsxdol ]*(?:que (?:chistoso|chistosa|risa|bueno|buena|gracioso)|muy (?:bueno|buena|chistoso))?$|^(?:que risa|me rio|me hiciste reir|muy chistoso|que chistoso|buenisimo)$/,
      ["¡Jaja! Me alegra sacarte una sonrisa.", "¡Jaja! La plata también puede ser divertida.", "¡Jeje! ¿Seguimos?"],
      ["Cuéntame un chiste", "¿Cómo voy este mes?"]],
    ["chiste", /^(?:(?:cuentame|dime|echame|hazme|tienes|sabes|me cuentas)\s+(?:un |algun |otro )?(?:chiste|algo (?:gracioso|chistoso))|otro chiste|un chiste|chiste|hazme reir)$/,
      ["¿Sabes por qué la quincena es tan buena amiga? Porque siempre vuelve, aunque se demore.",
        "Le pregunté a mi billetera cómo estaba y me dijo: \"Aquí, en las últimas\".",
        "¿Cuál es el colmo de un ahorrador? Guardar hasta los chistes para después.",
        "Mi presupuesto y yo tenemos una relación seria: Él me dice que no y yo le hago caso. Casi siempre."],
      ["Otro chiste", "¿Cuánto puedo gastar hoy?"]],
    ["cumplido", /^(?:(?:eres|sos|que)\s+(?:muy |super |re |lo mas |la mas |el mas )?(?:inteligente|lind[oa]|genial|bacan[oa]|chever[ea]|lo maximo|la maxima|el mejor|la mejor|un duro|una dura|un crack|una crack|tes[oa]|teso|pill[oa]|amable|buen[oa]|util|top)|me caes (?:muy )?bien|te quiero(?: mucho)?|te amo|te adoro|me gustas|me encantas|buen trabajo|muy bien hecho|bien hecho|excelente trabajo|me sirvio mucho|me ayudaste mucho|que buena app|me encanta (?:esta app|finti|la app))(?:\s+(?:finti|amigo|amiga|parce))?$/,
      ["¡Gracias! Tú también me caes muy bien. Aquí estoy para lo que necesites.", "¡Qué bonito eso! Gracias. Me alegra serte útil.", "¡Uy, gracias! Así da gusto ayudar."],
      ["¿Cómo voy este mes?", "¿Qué me recomiendas?"]],
    ["queja", /^(?:(?:eres|sos|que)\s+(?:muy |super |re |tan )?(?:tont[oa]|bob[oa]|brut[oa]|inutil|malo|mala|lent[oa]|estupid[oa]|pesad[oa]|aburridor[a]?)|no sirves(?: para nada)?|no entiendes nada|no me entiendes|no me sirves|no sabes nada|que app tan mala|esto no sirve|no funcionas|me tienes cansad[oa])$/,
      ["Lo siento, todavía me falta aprender. ¿Me lo dices de otra forma? Cada pregunta que guardes me ayuda a mejorar.",
        "Tienes razón en que me falta. Cuéntame qué necesitas con otras palabras y lo intento de nuevo."],
      ["¿Qué puedo preguntarte?", "¿Cómo voy este mes?"]],
    ["despedida", /^(?:(?:bueno|listo|ok|vale|dale|gracias)\s+)?(?:chao|chau|adios|bye|hasta luego|hasta pronto|hasta manana|nos vemos|me voy|me despido|hablamos|hablamos luego|hablamos despues|feliz noche|feliz dia|que descanses|buen dia|que te vaya bien)(?:\s+(?:finti|amigo|amiga|parce))?$/,
      ["¡Chao! Aquí estoy cuando quieras revisar tu plata.", "¡Hasta pronto! Que te vaya muy bien.", "¡Nos vemos! Cuídate y cuida tu plata."],
      []],
    ["estasAhi", /^(?:hola\s+)?(?:estas ahi|sigues ahi|hay alguien|alguien ahi|me escuchas|me oyes|me lees|hola\?*)$/,
      ["¡Aquí estoy! ¿En qué te ayudo?"], ["¿Cuánto me queda este mes?", "¿Qué puedo preguntarte?"]],
    ["pregunta", /^(?:te (?:puedo|quiero) (?:hacer una pregunta|preguntar(?: algo| una cosa)?)|puedo preguntarte algo|tengo una (?:pregunta|duda)|una pregunta|una duda|me ayudas(?: con algo)?|necesito ayuda|me puedes ayudar)$/,
      ["¡Claro! Pregúntame lo que quieras de tu plata.", "¡Dale! Cuéntame."], ["¿Cuánto me queda este mes?", "¿En qué gasto más?"]],
    ["animoMal", /^(?:(?:yo|pues|la verdad)\s+)?(?:estoy|ando|me siento|hoy estoy|ando como)\s+(?:muy |super |re |medio |un poco |algo )?(?:triste|aburrid[oa]|cansad[oa]|agotad[oa]|desanimad[oa]|bajonead[oa]|achantad[oa]|aburrid[oa]|sol[oa]|mal|regular|enferm[oa]|estresad[oa]|agobiad[oa])$|^(?:que dia tan|que semana tan)\s+(?:largo|larga|pesado|pesada|duro|dura|malo|mala)$/,
      ["Lo siento. Ojalá tu día mejore. Si algo de la plata te tiene así, lo miramos juntos y con calma.",
        "Uy, te entiendo. Hay días así. Si quieres, revisamos tu plata en un momento; a veces ver los números claros quita un peso de encima."],
      ["¿Cómo voy este mes?", "No, gracias"]],
    ["animoBien", /^(?:(?:yo|pues)\s+)?(?:estoy|ando|me siento|hoy estoy)\s+(?:muy |super |re )?(?:feliz|contento|contenta|bien|muy bien|super bien|alegre|emocionad[oa]|tranquil[oa]|chever[ea])$/,
      ["¡Qué bueno! Me alegra mucho. ¿Aprovechamos para ver cómo va tu mes?"], ["¿Cómo voy este mes?", "No, gracias"]],
    ["noGracias", /^(?:no gracias|no por ahora|ahora no|despues|luego|mas tarde|nada|nada mas|eso era todo|eso es todo|no nada|no necesito nada)$/,
      ["Listo. Aquí estoy cuando quieras."], []],
    ["nada", /^(?:ok|okey|oki|okay|vale|listo|dale|bueno|bien|perfecto|super|chevere|bacano|entendido|ya|aja|mmm+|hmm+|ah|ahh|oh|uy|wow|guau)$/,
      ["¡Listo! ¿Qué más quieres revisar?"], ["¿Cuánto me queda este mes?", "¿En qué gasto más?"]]
  ];
  // Respuestas a "¿Y tú cómo estás?" (si Finti preguntó primero)
  var PR_SOCIAL_RESP = [
    [/^(?:(?:yo|pues|tambien)\s+)?(?:bien|muy bien|super bien|todo bien|excelente|chevere|bacano|de maravilla|feliz|tranquil[oa]|bien gracias|bien y tu|todo bien gracias|aqui bien|aqui todo bien|pues bien|ahi vamos bien)\b.*$/,
      "¡Me alegra mucho! Cuando quieras, miramos cómo va tu plata.", ["¿Cómo voy este mes?", "¿Cuánto puedo gastar hoy?"]],
    [/^(?:mas o menos|regular|ahi|ahi vamos|ahi va|normal|maso|mas o menos y tu|ni bien ni mal)\b.*$/,
      "Te entiendo, hay días así. Si algo de la plata te preocupa, lo miramos juntos.", ["¿Cómo voy este mes?", "¿Qué me recomiendas?"]],
    [/^(?:mal|muy mal|fatal|terrible|horrible|pesimo|no muy bien|no tan bien|triste|cansad[oa]|estresad[oa]|preocupad[oa]|de malas)\b.*$/,
      "Lo siento mucho. ¿Es algo de la plata? Si es así, lo miramos con calma y paso a paso.", ["Sí, es por la plata", "No, es otra cosa"]]
  ];
  var PR_SOCIAL_SALUDO = /^(?:buenos dias|buenas tardes|buenas noches|hola|holi|ola|hey|ey|buenas|quiubo|que hubo|epa|alo)(?:\s+(?:finti|amigo|amiga|parce))?(?:\s+(?:como estas|que tal|como vas|todo bien|que mas))?\s+/;
  function prSocialForma(texto) {
    return prNorm(texto).replace(/([a-z])\1{2,}/g, "$1").replace(/\bq\b/g, "que").replace(/\bxq\b|\bpq\b/g, "porque").replace(/\bk\b/g, "que")
      .replace(/\bkomo\b|\bcmo\b|\bcomo\s+esta(s)?\s+tu\b/g, function (m) { return /tu$/.test(m) ? "como estas" : "como"; })
      .replace(/\bestas\s+bien\b/g, "estas").replace(/\s+/g, " ").trim();
  }
  function prSocialElegir(lista) { PR.socialN = (PR.socialN || 0) + 1; return lista[PR.socialN % lista.length]; }
  function prSocialHola(t) {   // el saludo según lo que dijo la persona ("buenas noches" → "¡Buenas noches!")
    var m = /\b(buenos dias|buenas tardes|buenas noches)\b/.exec(t);
    return m ? "¡" + cap(m[1].replace("dias", "días")) + "!" : "¡Hola!";
  }
  function prSocial(t) {
    for (var i = 0; i < PR_SOCIAL.length; i++) {
      var x = PR_SOCIAL[i]; if (!x[1].test(t)) continue;
      var txt = prSocialElegir(x[2]);
      if (x[0] === "hola") txt = prSocialHola(t) + " " + txt;
      if (x[0] === "comoEstas") { PR.social = "comoEstas"; if (/^(?:hola|holi|ola|hey|buenas|buenos|quiubo|que hubo|epa)\b/.test(t)) txt = prSocialHola(t) + " " + txt; }
      if (x[0] === "chiste") PR.social = "chiste";
      return { html: "<p>" + txt + "</p>", chips: x[3].slice(), tema: x[0] };
    }
    return null;
  }

  var _prResponderSinSocial = prResponder;
  prResponder = function (texto) {
    var t = prSocialForma(texto), antes = PR.social; PR.social = null;
    // Mientras Finti espera una respuesta (una charla, un monto, un dato), lo corto va a esa conversación
    var ocupado = (PR.charla && PR.charla.ops) || PR.espera || PR.larga;
    // 1. Respuesta a "¿Y tú cómo estás?"
    if (antes === "comoEstas" && !ocupado) {
      for (var j = 0; j < PR_SOCIAL_RESP.length; j++) if (PR_SOCIAL_RESP[j][0].test(t) && t.split(" ").length <= 6) {
        var rr = PR_SOCIAL_RESP[j]; if (j === 2) PR.social = "mal";
        PR.ultIntent = "social"; return { html: "<p>" + rr[1] + "</p>", chips: rr[2].slice() };
      }
    }
    if (antes === "mal" && !ocupado) {
      if (/^(?:si|sii|claro|si es por la plata|si es la plata|es la plata|por la plata|un poco|algo)\b/.test(t)) { PR.ultIntent = "social"; return _prResponderSinSocial("Estoy apretado de plata"); }
      if (/^(?:no|no es otra cosa|es otra cosa|otra cosa|nada que ver|no tanto)\b/.test(t)) { PR.ultIntent = "social"; return { html: "<p>Entiendo. Espero que se arregle pronto. Aquí estoy si en algún momento quieres revisar tu plata.</p>", chips: ["¿Cómo voy este mes?"] }; }
    }
    if (antes === "chiste" && /^(?:otro|otro mas|cuentame otro|otro chiste|mas|dale otro|y otro)$/.test(t)) return prSocialRespuesta(prSocial("otro chiste"));
    // 2. Una frase de conversación sola
    if (!ocupado || !/^(?:bien|mal|si|no|ok|listo|dale|ya|nada|regular)$/.test(t)) {
      var s = t.split(" ").length <= 9 ? prSocial(t) : null;
      if (s && !(ocupado && s.tema === "nada")) { if (PR.charla && PR.charla.ops) PR.charla = null; return prSocialRespuesta(s); }   // cambió de tema: La charla de entrada se deja
    }
    // 3. Saludo + pregunta: "hola, ¿cómo estás? ¿Cuánto me queda?" → saluda en una línea y responde la pregunta
    var m = PR_SOCIAL_SALUDO.exec(t + " ");
    if (m && t.length > m[0].length + 3 && !ocupado) {
      // Se quitan del texto original las palabras del saludo, para no perder montos como "1.500.000"
      var n = m[0].trim().split(" ").length, resto = String(texto).trim().split(/\s+/).slice(n).join(" ").replace(/^[\s,.;:!?¡¿]+/, ""), r = _prResponderSinSocial(resto);
      if (r && r.html && !r.noEntendi) {
        var hola = prSocialHola(t) + (/como estas|que tal|como vas|todo bien|que mas/.test(m[0]) ? " Muy bien, gracias por preguntar." : "");
        return { html: '<p class="pr-entendi">' + hola + "</p>" + r.html, chips: r.chips, guia: r.guia };
      }
    }
    return _prResponderSinSocial(texto);
  };
  function prSocialRespuesta(s) { PR.ultIntent = "social:" + s.tema; PR.ultima = { html: s.html, intent: PR.ultIntent }; return { html: s.html, chips: s.chips }; }
  var _prReiniciarSinSocial = window.FinPreguntas.reiniciar;
  window.FinPreguntas.reiniciar = function () { PR.social = null; return _prReiniciarSinSocial(); };
