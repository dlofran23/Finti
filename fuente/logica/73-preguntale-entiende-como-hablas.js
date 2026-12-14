  // ---------- Pregúntale entiende como hablas (13 de diciembre de 2026) ----------
  // Una capa antes de todas las reglas: Pasa la frase a una forma común (jerga, abreviaturas, errores de dedo y montos
  // dichos de mil maneras) y reconoce lo que antes se escapaba: "quiero comprarme una salchipapa" (pide el precio y dice
  // si alcanza), "estoy pelado", "me pagaron la prima", "¿cuánto llevo en domicilios?". Los diccionarios son propios,
  // armados con la forma de hablar de plata en Colombia; se miden con pruebas/navegador/preguntale-frases.js.
  // Todo corre en el teléfono: Nada sale de aquí.

  // ---------- 1. Diccionarios ----------
  // Palabras sueltas que se cambian por su forma común (después de quitar tildes y pasar a minúsculas)
  var PR_DIC_PALABRAS = {
    // Abreviaturas y escritura de chat
    q: "que", k: "que", ke: "que", qe: "que", xq: "porque", pq: "porque", porq: "porque", xk: "porque", tb: "tambien", tmb: "tambien",
    pa: "para", pal: "para el", pa_: "para", x: "por", xa: "para", d: "de", dl: "del", tons: "entonces", entons: "entonces", ntons: "entonces",
    toy: "estoy", tamos: "estamos", ta: "esta", tas: "estas", nojoda: "", parce: "", parcero: "", parcera: "", mano: "", mijo: "", mija: "",
    hermano: "", vecino: "", veci: "", amigo: "", llave: "", llavería: "", marica: "", gonorrea: "", huevon: "", jueputa: "", uy: "", ay: "", ole: "",
    porfa: "por favor", porfis: "por favor", xfa: "por favor", pls: "por favor", plis: "por favor", grax: "gracias", grs: "gracias", graxias: "gracias", gracia: "gracias",
    ola: "hola", holi: "hola", holis: "hola", ola_: "hola", quiubo: "hola", quihubo: "hola", kiubo: "hola", quiubolas: "hola", epa: "hola", buenas: "hola",
    // Cosas
    cel: "celular", celu: "celular", celuco: "celular", telefono: "celular", compu: "computador", pc: "computador", laptop: "portatil", tele: "televisor", tv: "televisor",
    bici: "bicicleta", moto: "moto", carrito: "carro", busesito: "bus", buseta: "bus", colectivo: "bus", transmi: "transmilenio", uber: "uber",
    // Plata: Todas las formas de decirle
    billete: "plata", billetico: "plata", biyuyo: "plata", billuyo: "plata", lana: "plata", varo: "plata", pisto: "plata", money: "plata", platica: "plata",
    platita: "plata", morlacos: "plata", chichigua: "plata", dinerito: "plata", dineros: "plata", cash: "plata", lukas: "lucas", luquitas: "lucas", barritas: "barras",
    // Gastar, con sus formas coloquiales
    botado: "gastado", botando: "gastando", bote: "gaste", botamos: "gastamos", quemado: "gastado", queme: "gaste", tirado: "gastado", fundido: "gastado",
    reventado: "gastado", rebuscado: "", despilfarrado: "gastado", derrochado: "gastado", derroche: "gaste", despilfarre: "gaste",
    // Recibir plata
    consignaron: "pagaron", giraron: "pagaron", transfirieron: "pagaron", depositaron: "pagaron", abonaron: "pagaron", mandaron: "pagaron",
    // Errores de dedo frecuentes que no se arreglan por distancia
    cuamto: "cuanto", cuabto: "cuanto", cunto: "cuanto", cuato: "cuanto", cuantoo: "cuanto", cnto: "cuanto", kuanto: "cuanto", kuanta: "cuanta", cuamta: "cuanta",
    tngo: "tengo", tengoo: "tengo", gste: "gaste", gaste_: "gaste", gsto: "gasto", gstos: "gastos", dnero: "dinero", plta: "plata", plat: "plata",
    qeda: "queda", keda: "queda", qedan: "quedan", kedan: "quedan", qedo: "quedo", kedo: "quedo", alcansa: "alcanza", alcanse: "alcance", alcansar: "alcanzar",
    alcamza: "alcanza", alkanza: "alcanza", alcnza: "alcanza", nesesito: "necesito", nececito: "necesito", necesto: "necesito", qiero: "quiero", kiero: "quiero",
    qero: "quiero", quero: "quiero", quieo: "quiero", comprarm: "comprarme", conprar: "comprar", conpre: "compre", compre_: "compre", vencio: "vencio",
    debo_: "debo", dbo: "debo", deuda_: "deuda", ahora: "ahora", ahorita: "ahora", oy: "hoy", hoi: "hoy", aier: "ayer", ayr: "ayer", mañana: "manana",
    esoty: "estoy", etsoy: "estoy", estoi: "estoy", estpy: "estoy", quuibo: "hola", quibo: "hola", kiubo_: "hola", qiubo: "hola", graicas: "gracias", garcias: "gracias",
    grcias: "gracias", gracais: "gracias", grasias: "gracias", gacias: "gracias", graciass: "gracias", prsete: "preste", prste: "preste", presete: "preste",
    cuant: "cuanto", cuantp: "cuanto", cuabta: "cuanta", qda: "queda", kda: "queda", qdan: "quedan", kdan: "quedan", qdo: "quedo", komo: "como", kmo: "como",
    cmo: "como", boy: "voy", bamos: "vamos", gastao: "gastado", gastaos: "gastados", pagao: "pagado", pelao: "pelado", pelaa: "pelada", quedao: "quedado",
    deduas: "deudas", duedas: "deudas", deudsa: "deudas", trasporte: "transporte", tranporte: "transporte", gatar: "gastar", gasatr: "gastar",
    domi: "domicilio", domis: "domicilios", fria: "cerveza", frias: "cerveza", frescas: "cerveza", polita: "cerveza", politas: "cerveza",
    sueldoo: "sueldo", salaro: "salario", quinsena: "quincena", kincena: "quincena", quinzena: "quincena", arriendoo: "arriendo", ariendo: "arriendo", arrieno: "arriendo"
  };
  // Frases enteras que significan lo mismo (se aplican en orden; la frase ya va sin tildes)
  var PR_DIC_FRASES = [
    [/\bpa'?\s*l\b/g, "para el"], [/\bpa'/g, "para"], [/\bpa\s+que\b/g, "para que"], [/\bpa\s+(?=\w)/g, "para "],
    [/\b(sin|ni) (?:un|1) (?:cinco|peso|centavo|mango|duro|5)\b/g, "$1 nada de plata"],
    [/\bmedio palo\b|\bmedio millon\b|\bmedio melon\b|\bmedia barra\b(?= de millon)/g, "500000"],
    [/\b(?:un|1) (?:millon|palo|melon) (?:y )?medio\b/g, "1500000"], [/\b(\d+) (?:millones|palos|melones) y medio\b/g, function (m, n) { return String(+n * 1e6 + 5e5); }],
    [/\bmil y medio\b/g, "1500"], [/\b(?:un|1) (?:palo|melon)\b/g, "1 millon"], [/\b(\d+(?:[.,]\d+)?) (?:palos|palitos|melones|melon|palo)\b/g, "$1 millones"],
    [/\b(\d+(?:[.,]\d+)?) ?(?:k|mil pesos|lucas|luca|barras|barra)\b(?! de)/g, "$1 mil"], [/\buna luca\b|\buna barra\b/g, "1 mil"],
    // Cancelar una cuenta en Colombia es pagarla (no la suscripción)
    [/\bcancele (el|la|los|las) (arriendo|recibo|factura|cuota|servicio|servicios|luz|agua|gas|internet|tarjeta|credito|prestamo|deuda|administracion|colegio|pension)\b/g, "pague $1 $2"],
    // Gastar dicho de otras formas
    [/\b(?:se me ha ido|se me han ido|se me fue|se me fueron|he metido|le he metido|he invertido|me he gastado|me he tirado|he tirado|he botado|me he botado)\b/g, "he gastado"],
    [/\b(?:me cayo|cayo|me llego|llego|me entro|entro) (la plata|el sueldo|el salario|la quincena|el pago|la prima|las cesantias|el billete|la mesada)\b/g, "me pagaron $1"],
    [/\bme cayo plata\b|\bme entro plata\b|\bme llego plata\b/g, "me pagaron"],
    [/\b(?:quede debiendo|estoy debiendo|me fiaron|saque fiado|compre fiado)\b/g, "debo"]
  ];
  // Cómo se siente la persona con la plata: Se responde con calma y con sus números
  var PR_DIC_APRETADO = /\b(?:estoy|ando|me siento|quede|quedo|me quede|me veo|sigo|vivo|estamos|andamos)\s+(?:muy |super |re |bien |todo |toda |completamente |totalmente )?(?:pelad[oa]s?|pelao|quebrad[oa]s?|limpi[oa]s?|varad[oa]s?|en ceros|en cero|en la inmunda|en la olla|en la quiebra|cort[oa]s? de plata|apretad[oa]s?|ahorcad[oa]s?|ahogad[oa]s?|asfixiad[oa]s?|sin plata|sin un peso|sin ni un peso|sin un centavo|sin nada de plata|mal de plata|mal economicamente|mal de dinero|en rojo|sobregirad[oa]s?|endeudad[oa]s?|en problemas de plata|con el agua al cuello|hasta el cuello)\b|\b(?:no me alcanza la plata|la plata no me alcanza|no me alcanza el sueldo|no me alcanza el salario|no me alcanza para nada|no me rinde la plata|la plata no me rinde|no me rinde el sueldo|no tengo plata|no tengo ni un peso|no tengo un peso|no tengo ni para el bus|no tengo ni para el pasaje|no tengo ni para comer|me falta plata|siempre me falta plata|nunca me alcanza|nunca tengo plata|no se que hacer con mi plata|no se en que se me va la plata|estoy mal de plata|que hago estoy pelad[oa]|estoy en la mala|mala racha de plata|crisis economica)\b|^(?:estoy )?(?:pelad[oa]|quebrad[oa]|en ceros)$/;
  var PR_DIC_DEUDAS_ANGUSTIA = /\b(?:embalad[oa]s?|enredad[oa]s?|jodid[oa]s?|vuelto nada|en problemas|azotad[oa]s?|ahogad[oa]|ahorcad[oa]|asfixiad[oa]|agobiad[oa]|hasta el cuello|enterrad[oa]|desesperad[oa]|lleno de|llena de|vivo endeudad[oa]|endeudad[oa])\b.*\b(?:deuda|deudas|credito|creditos|tarjeta|tarjetas|prestamo|prestamos|gota a gota|cuotas)\b|\bendeudad[oa]\b/;
  // Más formas de decir que la plata preocupa: "me siento mal con mi plata", "estoy estresado por la plata", "no tengo ni pa los pasajes"
  var PR_DIC_ANIMO = /\b(?:me siento|estoy|ando|vivo|me tiene|me tienen)\s+(?:muy |super |re |bien |todo |toda )?(?:mal|estresad[oa]|angustiad[oa]|preocupad[oa]|agobiad[oa]|aburrid[oa]|desesperad[oa]|triste|cansad[oa]|frustrad[oa]|asustad[oa]|ansios[oa]|con miedo|con angustia|con estres)\b.*\b(?:plata|dinero|finanzas|cuentas|deudas|billete|sueldo|gastos|la quincena|fin de mes)\b|\bno tengo ni (?:para|un peso|cinco|5|un centavo|pa)\b|\b(?:sin|ni) nada de plata\b|\b(?:me gaste|se me fue|se me acabo|gaste|he gastado|me quede sin) (?:todo|toda la plata|toda la quincena|todo el sueldo|nada)\b(?! en| de)|\bya no tengo (?:nada|plata|un peso)\b|\bno se que hacer con (?:mi|la) plata\b|\b(?:la plata|el sueldo|la quincena) no me (?:alcanza|rinde|da) (?:para nada|pa nada|ni para)\b/;
  // Querer comprar algo: El verbo de querer (con sus formas) y, si viene, el de comprar
  var PR_DIC_QUERER = "(?:yo )?(?:es que )?(?:quiero|quisiera|queria|me gustaria|me quiero|me queria|necesito|necesitaria|tengo ganas de|me dan ganas de|me dieron ganas de|me provoca|me provocan|me provoco|me antoje de|me antoje|se me antojo|se me antojaron|me antojo|ando antojad[oa] de|estoy antojad[oa] de|antojad[oa] de|pienso|estoy pensando en|ando pensando en|planeo|tengo planeado|voy a|me voy a|sera que me|y si me|me gusto|me encanto|vi|estoy mirando|ando mirando|le tengo el ojo a|tengo el ojo puesto en|me late)";
  var PR_DIC_COMPRAR = "(?:comprar(?:me|le|les|nos|te)?|comprarm[e]?|compra(?:rme)?|pedir(?:me)?|pedirme|darme|dar|sacar(?:me)?|llevar(?:me)?|pillar(?:me)?|cuadrar(?:me)?|conseguir(?:me)?|adquirir|mandarme a hacer|mandar a hacer|regalarme|regalarle|invertir en|tomarme|comerme|meterme)";
  var PR_RX_QUIERO = new RegExp("^(?:y |bueno |oye |oiga |mira |ey |pues |entonces |hola )*" + PR_DIC_QUERER + "\\s+(?:" + PR_DIC_COMPRAR + "\\s+)?(?:(?:me|lo|la|los|las|le) )?(?:compro |pido |doy |llevo |saco )?(.+)$");
  // Lo que viene después del querer y NO es una compra ("quiero ahorrar", "necesito saber", "voy a pagar")
  var PR_NO_ES_COMPRA = /^(?:ahorrar|ahorro|guardar|apartar|saber|ver|mirar|revisar|entender|pagar|pagarle|abonar|abonarle|invertir$|cancelar|registrar|anotar|borrar|cambiar|crear|poner|agregar|conectar|salir de|que |cuanto|cuanta|como|donde|cuando|si |un presupuesto|una meta|mi meta|mis metas|organizar|ordenar|hacer|tener|ganar|aprender|preguntar|que me|recibir|cobrar|prestar|pedir prestado|un prestamo|un credito|plata prestada|mas plata|plata|dinero|ahorrar|irme a dormir|dormir|nada|eso|esto|algo$|ayuda|hablar|consejo|consejos|el resumen|un resumen|mi saldo|reportar|denunciar|eliminar)/;
  // Productos y antojos que se nombran sin artículo ("me provoca salchipapa")
  var PR_DIC_COSAS = "salchipapa|salchipapas|hamburguesa|hamburguesas|pizza|perro|perros|empanada|empanadas|arepa|arepas|helado|helados|cerveza|cervezas|pola|polas|guaro|aguardiente|ron|trago|tinto|cafe|onces|almuerzo|corrientazo|desayuno|comida|mecato|chocorramo|gaseosa|pollo|alitas|sushi|tacos|burrito|postre|torta|pan|chicharron|bandeja paisa|mondongo|sancocho|ajiaco|lechona|tamal|buñuelo|bunuelo|natilla|obleas|raspao|salpicon|mango biche|cholado|mazorca|chuzo|chunchullo|picada|fritanga|domicilio|domi|rappi|ropa|tenis|zapatos|zapatillas|buzo|chaqueta|camisa|camiseta|jean|jeans|pantalon|vestido|gorra|reloj|gafas|maleta|bolso|celular|iphone|audifonos|airpods|portatil|computador|tablet|ipad|televisor|consola|play|xbox|nintendo|juego|videojuego|moto|carro|bicicleta|patineta|lavadora|nevera|estufa|microondas|cama|colchon|sofa|mueble|muebles|viaje|tiquete|tiquetes|vuelo|paseo|hotel|cine|concierto|boleta|boletas|entrada|entradas|regalo|regalos|perfume|maquillaje|corte|uñas|unas|peluqueria|gimnasio|curso|libro|libros|mascota|perrito|gatico|anillo|cadena|aretes|llantas|repuesto|gasolina|tanqueada|mercado|remesa|plan|rumba|farra|salida|vacaciones";

  // ---------- 2. Montos dichos de mil formas: Todo a cifras ----------
  // "$ 15.000", "15 lucas", "15k", "quince mil", "1.2 palos", "un millón doscientos", "1 millón 200 mil", "medio palo"
  function prMontosACifras(t) {
    t = " " + t + " ";
    t = t.replace(/\$\s*/g, " ");
    t = t.replace(/(\d)\.(\d{3})(?:\.(\d{3}))?(?:\.(\d{3}))?(?!\d)/g, function (m) { return m.replace(/\./g, ""); });   // 1.200.000 → 1200000
    t = t.replace(/(\d),(\d{3})(?:,(\d{3}))?(?!\d)/g, function (m) { return m.replace(/,/g, ""); });                      // 1,200,000 → 1200000
    PR_DIC_FRASES.slice(4, 10).forEach(function (r) { t = t.replace(r[0], r[1]); });
    // Números en palabras ("quince mil", "doscientos mil", "un millon doscientos mil")
    // "un millón doscientos" se dice por "un millón doscientos mil"
    t = t.replace(/\b(millon(?:es)?|palos?|melon(?:es)?) (cien|ciento|doscientos|trescientos|cuatrocientos|quinientos|seiscientos|setecientos|ochocientos|novecientos)((?: (?:y )?(?:diez|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa))?)(?! mil)\b/g, "$1 $2$3 mil");
    t = t.replace(/\b(\d+(?:,\d+)?) (millon(?:es)?|palos?|melon(?:es)?) (\d{2,3})(?! ?mil)(?!\d)/g, "$1 $2 $3 mil");
    if (typeof chNumeros === "function") t = chNumeros(t.replace(/\s+/g, " ").trim()).replace(/^/, " ") + " ";
    // "1 millon 200 mil", "1 millon 200", "1,2 millones", "2 millones"
    t = t.replace(/\b(\d+(?:[.,]\d+)?) ?(?:millones|millon|mill)\b(?: (?:y )?(\d{1,3})(?: ?(?:mil))?(?!\d))?/g, function (m, a, b) {
      var v = parseFloat(String(a).replace(",", ".")) * 1e6 + (b ? +b * 1000 : 0); return String(Math.round(v));
    });
    t = t.replace(/\b(\d+(?:[.,]\d+)?) ?mil\b/g, function (m, a) { return String(Math.round(parseFloat(String(a).replace(",", ".")) * 1000)); });
    // "1000000 200000" o "1000000 200" (un millón doscientos): Se suman
    t = t.replace(/\b(\d{7,10})\s+(?:y )?(\d{3,6})\b(?! ?mil)/g, function (m, a, b) { return +a % 1000000 === 0 ? String(+a + (+b < 1000 ? +b * 1000 : +b)) : m; });
    return t.replace(/\s+/g, " ").trim();
  }

  // ---------- 3. La frase en su forma común ----------
  function prFormaComun(texto) {
    // Primero los montos con puntos o comas ("$ 15.000", "1.200.000", "1.2 palos"), antes de quitar la puntuación
    var t = nrm(texto).replace(/(\d)[.,](\d{3})(?:[.,](\d{3}))?(?:[.,](\d{3}))?(?!\d)/g, function (m) { return m.replace(/[.,]/g, ""); })
      .replace(/(\d)[.,](\d{1,2})(?!\d)/g, "$1,$2");
    t = t.replace(/[¿¡]/g, " ").replace(/[?!.;:()"]+/g, " ").replace(/,(?!\d)/g, " ").replace(/\s+/g, " ").trim();
    t = t.replace(/([a-z])\1{2,}/g, "$1");   // "holaaa", "siii"
    PR_DIC_FRASES.forEach(function (r) { t = t.replace(r[0], r[1]); });
    t = t.split(" ").map(function (w) { return PR_DIC_PALABRAS.hasOwnProperty(w) ? PR_DIC_PALABRAS[w] : w; }).filter(function (w) { return w !== ""; }).join(" ");
    t = prMontosACifras(t);
    if (typeof prArreglarPregunta === "function") t = prArreglarPregunta(t);
    return t.replace(/\s+/g, " ").trim();
  }
  // Vocabulario para arreglar errores de dedo: Se suma al de Pregúntale
  ("alcanza alcanzar comprar comprarme compre compro compra compras comprado comprada comprando quiero quisiera necesito antojo antojos antoje antojado antojada antojados antojadas antojaron antojan provoca provocan pelado quebrado vencido vencidos atrasado atrasados "
    + "domicilios domicilio rappi prima cesantias sueldo salario quincena pagaron consignaron arriendo internet servicios tarjeta credito prestamo "
    + "deudas endeudado ahogado apretado celular televisor portatil computador salchipapa hamburguesa empanadas helado cerveza chaqueta bicicleta "
    + "lavadora zapatos audifonos regalo preste prestamo prestado presto mercado almuerzo transporte gasolina ahorrado ahorrando metas meta presupuesto gastado gastando cuanto cuanta").split(" ")
    .forEach(function (w) { if (PR_VOCAB.indexOf(w) < 0) PR_VOCAB.push(w); });
  // Más productos para reconocer la categoría (los de Cuéntame un gasto se amplían también)
  if (typeof CH_VOCAB === "object") {
    var PR_DIC_MAS = {
      alimentacion: "remesa|mercadito|surtido|granos|abarrotes|verduras|frutas|carne|pollo|huevos|leche|arroz|panela|aceite|cafe molido|chocolate|queso|mantequilla|atun|lentejas|frijoles|platano|yuca|cebolla|tomate|aguacate",
      ocio: "salchipapa|hamburguesa|pizza|perro caliente|alitas|sushi|tacos|burrito|picada|fritanga|chuzo|mazorca|raspao|cholado|salpicon|helado|postre|pola|polas|guaro|aguardiente|ron|rumba|farra|discoteca|bar|tejo|bolos|billar|cine|concierto|boleta|partido|estadio|paseo|piscina|parque|mecato",
      transporte: "pasaje|pasajes|bus|buseta|colectivo|transmilenio|metro|megabus|metroplus|tullave|civica|taxi|uber|didi|indriver|cabify|picap|mototaxi|peaje|parqueadero|gasolina|tanqueada|acpm|llantas|aceite del carro|lavada del carro|soat|tecnomecanica",
      compras: "tenis|zapatos|zapatillas|buzo|chaqueta|camisa|camiseta|jean|pantalon|vestido|gorra|reloj|gafas|maleta|bolso|perfume|maquillaje|celular|audifonos|portatil|computador|tablet|televisor|consola|videojuego|lavadora|nevera|estufa|microondas|colchon|sofa|mueble|regalo"
    };
    Object.keys(PR_DIC_MAS).forEach(function (c) { if (CH_VOCAB[c] != null) CH_VOCAB[c] += "|" + PR_DIC_MAS[c]; });
    try { CH_LISTA = null; } catch (e) {}
  }

  // ---------- 4. Respuestas nuevas ----------
  // Lo que se quiere comprar, tal como lo escribió la persona (con tildes): "un portátil", no "un portatil"
  function prOriginal(texto, frag) {
    if (!frag) return "";
    var mapa = { a: "[aáàä]", e: "[eéèë]", i: "[iíìï]", o: "[oóòö]", u: "[uúùü]", n: "[nñ]" };
    var rx = frag.split("").map(function (c) { return mapa[c] || c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("");
    var m = new RegExp(rx, "i").exec(texto); return m ? m[0].toLowerCase() : frag;
  }
  function prPrecioSugerido(que) {
    var cat = (typeof chBuscar === "function" && chLista) ? (chBuscar(" " + que + " ", chLista()) || [])[1] : "";
    if (/\b(moto|carro|portatil|computador|televisor|lavadora|nevera|celular|iphone|viaje|sofa|colchon|curso|consola)\b/.test(que)) return ["$ 500.000", "$ 1.000.000", "$ 2.000.000"];
    if (cat === "alimentacion" || cat === "ocio" || /\b(salchipapa|hamburguesa|pizza|perro|empanada|helado|cerveza|tinto|almuerzo|onces|arepa|domicilio|cine)\b/.test(que)) return ["$ 10.000", "$ 20.000", "$ 40.000"];
    return ["$ 50.000", "$ 150.000", "$ 300.000"];
  }
  function prPlural(que) { return /^(unos|unas|los|las|mis|\d+)\b|s$/.test(que); }
  PR_R.precio = function (q) {
    var que = q.que, pl = prPlural(que), hp = typeof hoyPuedes === "function" ? hoyPuedes(totalsOf(cur())) : null;
    PR.compra = { monto: 0, que: que };
    PR.espera = { tipo: "precio", que: que };
    PR.ctx = { intent: "alcanza" };
    var h = "<p>¿Cuánto " + (pl ? "cuestan" : "cuesta") + " " + esc(que) + "? Dímelo y te digo si te alcanza sin descuadrar el mes.</p>";
    if (hp && hp.plan) h += "<p>Para que tengas una idea: Hoy puedes gastar unos " + money(Math.max(0, redondeoMil(hp.puede))) + " en el día a día.</p>";
    return { html: h, chips: prPrecioSugerido(que) };
  };
  // ¿Me alcanza?: Nombra lo que quieres y su precio, y no dice "no te alcanza" por un antojo pequeño si hay plata para lo necesario
  var _prAlcanza1 = PR_R.alcanza;
  PR_R.alcanza = function (q) {
    var que = q && q.que || (PR.compra && PR.compra.que) || "";
    if (q && !q.monto && que) return PR_R.precio({ que: que });
    var r = _prAlcanza1(q);
    if (!q || !q.monto) {
      // Sin precio todavía: Mientras tanto, la cifra de hoy para que tenga una idea
      var hp = typeof hoyPuedes === "function" ? hoyPuedes(totalsOf(cur())) : null;
      if (r && hp && hp.plan && /¿Cuánto cuesta/.test(r.html)) r.html += "<p>Para que tengas una idea: Hoy puedes gastar unos " + money(Math.max(0, redondeoMil(hp.puede))) + " en el día a día.</p>";
      return r;
    }
    if (que) PR.compra = { monto: q.monto, que: que };
    var para = (que ? esc(que) + " de " : "algo de ") + money(q.monto);
    r.html = r.html.replace("<b>Sí te alcanza.</b>", "<b>Sí te alcanza para " + para + ".</b>")
      .replace("<b>Justo.</b>", "<b>Justo para " + para + ".</b>");
    if (r.html.indexOf("<b>Este mes no te alcanza sin descuadrar tus cuentas.</b>") > -1) {
      var t = totalsOf(cur()), venc = prPagosPendientes(0).reduce(function (a, x) { return a + x.monto; }, 0);
      if (q.monto <= Math.max(0, t.saldo - venc) * 0.15) {
        r.html = "<p><b>Puedes, pero ya no sale de la plata de gustos.</b> Lo de gustos de este mes ya se usó: Si compras " + para + ", sale de lo que tienes para lo necesario (te quedan " + money(t.saldo) + " de lo que te entró).</p>"
          + "<p>Te lo digo claro: Si es un antojo, mejor espera a la próxima quincena. Si de verdad lo necesitas, cómpralo y ajusta en otra cosa.</p>" + r.html.replace(/^[\s\S]*?<\/p>(?:<p>¿Quieres que te diga[\s\S]*?<\/p>)?/, "");
        PR.espera = null;
        r.chips = ["Lo compré", "Mejor no", "¿Cuánto puedo gastar hoy?"];
      } else r.html = r.html.replace("<b>Este mes no te alcanza sin descuadrar tus cuentas.</b>", "<b>Este mes no te alcanza para " + para + " sin descuadrar tus cuentas.</b>");
    }
    return r;
  };
  // "Estoy pelado", "no me alcanza la plata": Calma, cifras y un paso concreto
  PR_R.apretado = function (q) {
    var t = totalsOf(cur()), hp = typeof hoyPuedes === "function" ? hoyPuedes(t) : null, venc = prPagosPendientes(0), sem = prPagosPendientes(7).filter(function (x) { return x.dias >= 0; });
    var u = typeof prCierreUno === "function" ? prCierreUno() : { actual: false }, dv = typeof prDesvios === "function" ? prDesvios(t) : [], l = [];
    PR.ctx = { intent: "estado" };
    var h = "<p>Te entiendo, y vamos a mirarlo con calma: Este mes te quedan <b>" + money(Math.max(0, t.saldo)) + "</b> de lo que te entró" + (hp && hp.plan ? " y hoy puedes gastar unos " + money(Math.max(0, redondeoMil(hp.puede))) + " en el día a día" : "") + ".</p>";
    if (venc.length) l.push("Primero lo vencido: <b>" + esc(venc[0].nombre) + "</b> (" + money(venc[0].monto) + ")" + (venc.length > 1 ? " y " + (venc.length - 1) + " más" : "") + ". Pagarlo evita intereses y recargos.");
    if (sem.length) l.push("Esta semana vence " + sem.slice(0, 2).map(function (x) { return esc(x.nombre) + " (" + money(x.monto) + ")"; }).join(" y ") + ". Separa esa plata desde ya.");
    if (u.actual && u.centro < 0) l.push("A este ritmo te faltarían unos " + prMil(u.centro) + " al cierre. Se arregla bajando los gustos hasta fin de mes.");
    if (dv.length) l.push("Donde más se te fue: " + esc(prCatNombre(dv[0].id)) + ", " + money(dv[0].ex) + " por encima de lo planeado.");
    if (!l.length) l.push("Tus pagos están al día y el mes no se ve en rojo. Si sientes que no rinde, revisemos los gastos pequeños.");
    h += '<ul class="pr-lista">' + l.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul><p>Un paso a la vez: Hoy, solo lo necesario. Yo te acompaño con los números.</p>";
    return { html: h + prAviso(), chips: venc.length || sem.length ? ["¿Qué tengo que pagar?", "¿Cómo cierro el mes?", "¿En qué gasto más?"] : ["¿Cuánto se me va en gastos hormiga?", "¿Cómo cierro el mes?"] };
  };
  // "¿Cuánto llevo en domicilios?", "¿cuánta plata he gastado en Rappi?": Busca en los movimientos de este mes
  var PR_DIC_GRUPOS = {
    domicilios: "domicilio|domicilios|rappi|ifood|didi food|merqueo|picap|domi", rappi: "rappi", uber: "uber|didi|indriver|cabify|taxi|picap",
    taxis: "taxi|uber|didi|indriver|cabify", tintos: "tinto|cafe|juan valdez|tostao|oma", cerveza: "cerveza|pola|trago|licor|bar|guaro|aguardiente",
    netflix: "netflix", spotify: "spotify", suscripciones: "netflix|spotify|disney|hbo|max|prime|youtube|apple|icloud|chatgpt|crunchyroll|paramount|star\\+",
    gasolina: "gasolina|tanqueada|terpel|primax|biomax|texaco|esso|mobil", parqueadero: "parqueadero|parqueo", apuestas: "apuesta|betplay|wplay|rushbet|loteria|chance|baloto",
    cigarrillos: "cigarrillo|cigarro|vape|tabaco", ropa: "ropa|tenis|zapatos|camisa|pantalon|jean|buzo|chaqueta|vestido", salchipapas: "salchipapa"
  };
  PR_R.gastoPalabra = function (q) {
    var re = new RegExp("\\b(?:" + PR_DIC_GRUPOS[q.grupo] + ")"), k = state.mes;
    var l = state.movs.filter(function (x) { return x.t === "g" && (x.f || "").slice(0, 7) === k && re.test(nrm((x.c || "") + " " + (x.com || ""))); });
    var nom = q.grupo === "rappi" ? "Rappi" : q.grupo;
    PR.ctx = { intent: "gasto" };
    if (!l.length) return null;
    var s = prSuma(l);
    return { html: "<p>Este mes llevas <b>" + money(s) + "</b> en " + esc(nom) + ", en " + plural(l.length, "movimiento") + ".</p><ul class=\"pr-lista\">" + l.slice(-4).reverse().map(function (x) { return "<li>" + esc(x.c || "Sin nombre") + ": " + money(x.m) + "</li>"; }).join("") + "</ul>",
      chips: ["¿Cuánto me ahorro si dejo de pedir " + (q.grupo === "domicilios" || q.grupo === "rappi" ? "domicilios" : nom) + "?", "¿En qué gasto más?"] };
  };
  // "¿Cuánto gasté en…?" con una palabra de las de arriba: Primero los movimientos que la nombran; si no hay, la categoría
  var _prGasto1 = PR_R.gasto;
  PR_R.gasto = function (q) {
    if (q && q.grupo) {
      var r = PR_R.gastoPalabra(q);
      if (r) return r;
      var nom = q.grupo === "rappi" ? "Rappi" : q.grupo, b = q.cat ? _prGasto1(q) : null;
      if (b && /\$\s?\d/.test(b.html)) { b.html = "<p>No tengo movimientos que digan " + esc(nom) + " este mes. Lo más cercano es la categoría:</p>" + b.html; return b; }
      PR.ctx = { intent: "gasto" };
      return { html: "<p>Este mes no tengo movimientos de " + esc(nom) + ".</p><p>Si gastaste y no lo anotaste, cuéntamelo y lo registro.</p>", chips: ["¿En qué gasto más?", "¿Cuánto se me va en gastos hormiga?"] };
    }
    return _prGasto1(q);
  };
  // "¿Y mañana?" después de "¿cuánto puedo gastar hoy?"
  PR_R.manana = function () {
    var hp = typeof hoyPuedes === "function" ? hoyPuedes(totalsOf(cur())) : null;
    if (!hp || !hp.plan || hp.quedan <= 1) return PR_R.disponible({ texto: "" });
    var man = Math.max(0, (hp.resto - Math.max(0, hp.puede)) / (hp.quedan - 1));
    PR.ctx = { intent: "hoy" };
    return { html: "<p>Si hoy gastas lo que te toca, mañana tendrías unos <b>" + money(redondeoMil(man)) + "</b> para el día a día.</p><p>Si hoy gastas menos, lo que sobre se reparte en los días que quedan.</p>", chips: ["¿Cómo cierro el mes?"] };
  };

  // ---------- 5. Todo pasa primero por aquí ----------
  var _prEntender2 = prEntender;
  prEntender = function (texto) {
    var original = String(texto || ""), t = prFormaComun(original), m, monto;
    // Esperaba el precio de lo que quieres comprar: "15 mil", "cuesta como 15 lucas", "vale 1.2 palos"
    if (PR.espera && PR.espera.tipo === "precio") {
      var que0 = PR.espera.que;
      if ((m = /^(?:(?:pues |como |unos |unas |mas o menos |aprox |aproximadamente |vale |cuesta |valen |cuestan |sale en |sale |me sale en |esta en |en |a |por |eso |esa |ese |lo |la |los |las |el |cada una |cada uno )*)(\d{3,9})\b/.exec(t)) && !/\b(gaste|pague|compre)\b/.test(t)) {
        PR.espera = null; return { intent: "alcanza", q: { texto: t, monto: +m[1], que: que0, per: null, cat: "", com: null } };
      }
      if (/^(no se|ni idea|no tengo idea|no sé|ni idea del precio|depende)\b/.test(t)) { PR.espera = null; return { intent: "hoy", q: { texto: t } }; }
      if (/^(mejor no|no|nada|olvidalo|dejalo asi|ya no|no gracias)\b/.test(t)) { PR.espera = null; PR.compra = { monto: 0, que: que0 }; }
    }
    // ¿Y mañana?
    if (PR.ctx && PR.ctx.intent === "hoy" && /^(y )?(para )?(manana|pasado manana)\b/.test(t)) return { intent: "manana", q: { texto: t } };
    // "Me pagaron la prima", "me consignaron el sueldo": Un ingreso contado se anota
    if (!/[¿?]/.test(original) && /^(?:hoy |ya |por fin |al fin |ayer )*(?:me pagaron|me pago|recibi|cobre)\b/.test(t) && !/\b(cuanto|cuando|que)\b/.test(t)) {
      if (/\b(prima|cesantias|quincena|sueldo|salario|bono|honorarios|pago|plata|mesada|arriendo|comision|comisiones|liquidacion|vacaciones|intereses|\d{3,9})\b/.test(t)) { PR.espera = null; return { intent: "anotar", q: { dicho: original.trim(), texto: t } }; }
    }
    // "Acabo de comprar…", "me gasté 15 mil en…", "me salió en 15 mil…": Un gasto contado se anota
    if (!/[¿?]/.test(original) && /^(?:hoy |ya |ayer |anoche |acabo de |acabe de |por fin |al final )*(?:compre|me compre|comprar|me gaste|gaste|pague|me salio en|me salio|me costo|me comi|me tome|me tome una|pedi|me pedi|le preste|preste|le di|invite)\b/.test(t) && /\d{3,9}/.test(t)) {
      PR.espera = null; return { intent: "anotar", q: { dicho: original.trim(), texto: t } };
    }
    // Cómo se siente con la plata
    if (PR_DIC_DEUDAS_ANGUSTIA.test(t) && state.deudas && PR_R.deudas) return { intent: "deudasAngustia", q: { texto: t } };
    if (PR_DIC_APRETADO.test(t) || PR_DIC_ANIMO.test(t)) return { intent: "apretado", q: { texto: t } };
    // "mil gracias", "muy amable", "qué bacano": Gracias
    if (/^(?:mil gracias|1000 gracias|muchas gracias|muchisimas gracias|gracias \w+|muy amable|que amable|super amable|que bien|que bacano|bacano|chevere|que chevere|listo gracias|ok gracias|dale gracias|eres un (?:duro|crack|teso|berraco)|sos un (?:duro|crack|teso|berraco)|que teso|te pasaste|dios te pague|dios le pague)$/.test(t)) return { intent: "gracias", q: { texto: t } };
    // "Quiero comprarme una salchipapa (de 15 mil)"
    if ((m = PR_RX_QUIERO.exec(t)) && !PR_NO_ES_COMPRA.test(m[1])) {
      var obj = m[1].replace(/^(?:para |a )?/, ""), q2 = null;
      var mm = /^(.*?)\s*(?:de como|de unos|de|por|en|que vale|que cuesta|que valen|que cuestan|cuesta|vale|valen|cuestan|a|como de|como en|como)?\s+(?:como |unos |unas |mas o menos )?(\d{3,9})\b(.*)$/.exec(obj);
      if (mm) { monto = +mm[2]; obj = (mm[1] + " " + mm[3]).replace(/\s+(?:hoy|ya|este mes|ahora|manana)\s*$/, "").trim(); }
      obj = obj.replace(/\s+(?:hoy|ya|este mes|ahora|manana|me alcanza|si me alcanza|sera que me alcanza|alcanza|puedo|si puedo|se puede|para mi|para la casa)$/g, "").replace(/\s+(?:que|y|o)$/, "").trim();
      var esCosa = /^(?:un|una|unos|unas|el|la|los|las|mi|mis|otro|otra|otros|otras|algo|algun|alguna|\d)\b/.test(obj) || new RegExp("^(?:" + PR_DIC_COSAS + ")\\b").test(obj);
      if (esCosa && obj.split(" ").length <= 8) {
        var que = prOriginal(original, obj.replace(/^algo$/, "")) || "";
        if (/^(algo|algo de|algo por)$/.test(que)) que = "";
        q2 = { texto: t, monto: monto || 0, que: que, per: null, cat: "", com: null };
        PR.espera = null;
        if (monto) return { intent: "alcanza", q: q2 };
        if (que) return { intent: "precio", q: q2 };
      }
    }
    // "¿Cuánto llevo en domicilios?", "¿cuánta plata he gastado en Rappi?"
    var grupo = null;
    if (/\b(cuanto|cuanta|que tanto|que tanta)\b/.test(t) && /\b(llevo|gaste|gastado|gastando|gasto|va|van|voy|se me va|pido|pague|pagado|meto|metido)\b/.test(t)) {
      var gs = Object.keys(PR_DIC_GRUPOS).filter(function (k) { return new RegExp("\\b(?:" + PR_DIC_GRUPOS[k] + ")").test(t); });
      var g = gs.filter(function (k) { return new RegExp("\\b" + k).test(t); })[0] || gs[0];   // "Rappi" antes que "domicilios"
      if (g && !/\b(mes pasado|ano|semana|ayer|hoy|octubre|noviembre|septiembre|agosto|enero|febrero|marzo|abril|mayo|junio|julio|diciembre)\b/.test(t)) grupo = g;
    }
    // "¿Puedo darme un gusto hoy?", "¿cuánto tengo para hoy?"
    if (/\bhoy\b/.test(t) && /\b(darme un gusto|darme un gustico|un gustico|cuanto tengo para hoy|tengo para hoy|para hoy cuanto|cuanto me toca hoy|me toca hoy|cuanto puedo gastar|cuanto me puedo gastar|que puedo gastar|que me puedo gastar|puedo gastar)\b/.test(t)) return { intent: "hoy", q: { texto: t } };
    // Órdenes cortas: "muéstrame mis gastos", "dime mis deudas", "ver mis metas"
    if ((m = /^(?:por favor )?(?:muestrame|mostrame|ensename|dime|decime|dame|quiero ver|ver|revisa|revisame|mira|mirame|abre|abreme|cuentame|consulta|consultame|trae|traeme|pasame)\s+(?:(?:todos )?(?:mis|los|las|el|la) )?(gastos|gasto|deudas|deuda|pagos|cuentas por pagar|recibos|metas|meta|ahorro|ahorros|ingresos|saldo|saldos|movimientos|presupuesto)\b(?: (?:de )?(?:este|del) mes)?$/.exec(t))) {
      var ORDEN = { gastos: "cuanto he gastado este mes", gasto: "cuanto he gastado este mes", movimientos: "cuanto he gastado este mes", deudas: "cuanto debo", deuda: "cuanto debo", pagos: "que pagos tengo pendientes", "cuentas por pagar": "que pagos tengo pendientes", recibos: "que pagos tengo pendientes", metas: "como voy con mis metas", meta: "como voy con mis metas", ahorro: "cuanto he ahorrado", ahorros: "cuanto he ahorrado", ingresos: "cuanto me ha entrado", saldo: "cuanto me queda", saldos: "cuanta plata tengo en mis cuentas", presupuesto: "cuanto me queda del presupuesto" };
      return _prEntender2(ORDEN[m[1]]);
    }
    // "Me van a pagar 500 mil, ¿qué hago con esa plata?": Cómo repartir una plata extra
    if (/\b(?:que hago|que puedo hacer|que me recomiendas hacer|en que (?:uso|gasto|invierto|meto)|como (?:uso|reparto|distribuyo|aprovecho|organizo))\b.*\bcon (?:esa|esta|esos|estos|ese|este|la|el|una|un|mi)? ?(?:plata|platica|billete|dinero|extra|bono|\d{4,9})/.test(t) && !/\b(prima|cesantias)\b/.test(t)) {
      var mx = /\b(\d{4,9})\b/.exec(t);
      return { intent: "extra", q: { texto: t, monto: mx ? +mx[1] : 0 } };
    }
    // "Tengo que pagar el arriendo el 5, ¿me va a alcanzar?": Lo que queda frente a lo que hay que pagar
    if (/\b(?:alcanza|alcanzar|alcanzara|alcanzaria|da para|me da|ajusta|ajustar)\b/.test(t) && /\b(?:pagar|pago|pagos|arriendo|cuentas|recibos|servicios|cuota|cuotas|administracion|la luz|el agua)\b/.test(t) && !/\d{4,}/.test(t) && !/\bhasta (?:el|la) (?:pago|quincena|dia de pago|proximo pago|sueldo)\b/.test(t)) return { intent: "alcanzaPagos", q: { texto: t } };
    // "¿En qué se me está yendo la plata?", "¿dónde estoy botando la plata?": Lo que más pesa, no una categoría
    if (/^(?:y )?(?:en que|donde|a donde|en donde|por donde)\b.*\b(?:gastado|gastando|gaste|gasto|se me va|se me van|se me esta yendo|se me fue|se me esta|se me ha ido|se me han ido|yendo|metido)\b/.test(t) && !/\b(cuanto|cuanta|poquito|poquitos|de a poco|hormiga|pequen|chiquit|momento|dia|dias|hora|semana|cuando|fecha|ayer|hoy|anoche|antier|anteayer|mes pasado|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre)/.test(t)) return { intent: "top", q: { texto: t } };
    // "¿Qué tanto me queda del sueldo?", "¿cómo ando de billete?", "¿cuánto me puedo gastar al día?"
    if (/\b(?:me queda|me quedo|me sobra|me resta|tengo)\b.*\b(?:sueldo|salario|quincena|la plata|del mes)\b/.test(t) && /\b(cuanto|que tanto|cuanta|que me)\b/.test(t) && !/\b(mes pasado|ahorr|meta)|\b(hasta|para) (la|el) (quincena|dia de pago|proximo pago)/.test(t)) return { intent: "disponible", q: { texto: t } };
    if (/^(?:y )?como (?:estoy|ando|voy|vamos|andamos|estamos|me veo) de (?:plata|dinero|billete|lana|platica|finanzas|presupuesto)\b/.test(t)) return { intent: "disponible", q: { texto: t } };
    if (/\b(?:puedo|me puedo|podria|me toca) gastar (?:al dia|diario|por dia|cada dia|diariamente|en el dia)\b|\bcuanto me toca (?:al dia|por dia|diario)\b/.test(t)) return { intent: "hoy", q: { texto: t } };
    // "¿Me alcanza la plata hasta fin de mes?", "¿cómo pinta el mes?": Cómo cierra el mes
    if (/\b(?:alcanza|alcanzar|llego|llegar|aguanto|aguantar|sobrevivo)\b.*\b(?:hasta|a) (?:fin de mes|final de mes|final del mes|el 30|el 31|el fin de mes|fin de ano)\b/.test(t) && !/\d{4,}/.test(t)) return { intent: "cierre", q: { texto: t } };
    if (/^(?:y )?como (?:pinta|se ve|se ve venir|viene|va|cierra|termina) (?:el|este) mes\b/.test(t)) return { intent: "cierre", q: { texto: t } };
    // "¿Me conviene abonarle más a la tarjeta?": Qué deuda pagar primero
    if (/\b(?:conviene|deberia|vale la pena|sirve|es mejor|me recomiendas)\b.*\babon(?:ar|arle|o|e)\b.*\b(?:tarjeta|deuda|deudas|credito|prestamo)\b/.test(t) && !/\d{4,}/.test(t)) return { intent: "deudas", q: { texto: t } };
    // "¿Cuánto es lo del internet?": Una cuenta por pagar que se nombra
    if (/\b(cuanto|cuando|ya pague|vence|se vence|debo)\b/.test(t) && !/\b(gasto|gaste|gastado|gastando|llevo|se me va|se me fue|cuanto pago|cuanto pague|despues de)\b/.test(t) && state.porPagar && state.porPagar.some(function (b) { var n = nrm(b.nombre || ""); return n.length > 2 && new RegExp("\\b" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(t); })) return { intent: "pagos", q: { texto: t } };
    // "¿Puedo pedir un domicilio de 30 mil?", "¿puedo irme de rumba con 100 mil?": Con monto, si alcanza
    if ((m = /^(?:y )?(?:sera que )?(?:puedo|podria|me da para|alcanzo a|me alcanza para|le hago a)\s+(.*?)\s*(?:de|con|por|en|que vale|que cuesta)?\s+(\d{4,9})\b(.*)$/.exec(t)) && !/\b(ahorr|pagar|abonar)/.test(m[1])) {
      var cosa = (m[1] + " " + m[3]).replace(/^(?:pedir(?:me)?|comprar(?:me)?|irme|ir|salir|gastar(?:me)?|darme|hacer|tomarme|invitar(?:a)?)\s*/, "").replace(/^(?:de |a |en )/, "").replace(/\s+(?:hoy|este mes|ya)$/, "").trim();
      if (/^(?:algo|una cosa|eso|esto|algo asi)$/.test(cosa)) cosa = "";
      return { intent: "alcanza", q: { texto: t, monto: +m[2], que: cosa ? prOriginal(original, cosa) : "", per: null, cat: "", com: null } };
    }
    // "Quiero cambiar de celular", "quiero estrenar moto": Es una compra
    if ((m = /^(?:quiero|quisiera|necesito|me toca|tengo que|voy a) (?:cambiar (?:de|el|la|mi)|estrenar|renovar (?:el|la|mi)) ([a-z]+)\b/.exec(t)) && new RegExp("^(?:" + PR_DIC_COSAS + "|celular|carro|moto|televisor|computador|portatil|nevera|lavadora|colchon|sofa|tenis|zapatos|ropa|cama|estufa)$").test(m[1])) {
      return { intent: "precio", q: { texto: t, que: (/^(ropa)$/.test(m[1]) ? "" : /a$/.test(m[1]) && !/^(sofa)$/.test(m[1]) ? "una " : "un ") + prOriginal(original, m[1]) + " nuevo".replace(/o$/, /a$/.test(m[1]) ? "a" : "o") } };
    }
    // "almuerzo 15 mil", "taxi 12000", "tanqueé el carro, 120 mil": Un gasto dicho corto se anota
    if (!/[¿?]/.test(original) && /\d{3,9}/.test(t) && !/\b(cuanto|cuanta|cuando|como|que|si|puedo|alcanza|quiero|necesito|deberia)\b/.test(t)) {
      var corto = t.split(" ").length <= 5 && typeof chBuscar === "function" && chLista && chBuscar(" " + t + " ", chLista());
      if (corto || /^(?:hoy |ayer |ya )*(?:tanquee|eche|meti|puse|saque|recargue|pedi|invite|mande|transferi|done|aporte|abone|gane|vendi|me entraron|me entro|me ingresaron|recibi)\b/.test(t)) { PR.espera = null; return { intent: "anotar", q: { dicho: original.trim(), texto: t } }; }
    }
    if (/^(?:me pagaron|me consignaron|me entro|me llego)$/.test(t)) return { intent: "anotar", q: { dicho: original.trim(), texto: t } };
    // "¿Cuánto me sobró el mes pasado?"
    if (/\b(sobro|sobraron|me quedo|quedaron|ahorre|libre)\b/.test(t) && /\b(mes pasado|mes anterior|ultimo mes)\b/.test(t)) return { intent: "sobroMes", q: { texto: t } };
    var r0 = _prEntender2(t);
    if (grupo && (r0.intent === "gasto" || r0.intent === "top" || r0.intent === "") && !(r0.q && r0.q.com)) return { intent: "gasto", q: Object.assign({}, r0.q || { texto: t }, { grupo: grupo }) };
    return r0;
  };
  // "¿Cuánto puedo gastar hoy?": La cifra del día, qué significa, y lo vencido aparte (antes se repetía la misma cifra)
  PR_R.hoy = function (q) {
    var t = totalsOf(cur()), hp = hoyPuedes(t);
    if (!hp || !hp.plan) return PR_R.disponible(q);
    PR.ctx = { intent: "hoy" };
    var puede = redondeoMil(hp.puede), base = redondeoMil(Math.max(0, hp.base)), venc = prPagosPendientes(0).filter(function (x) { return x.dias < 0; });
    var sv = venc.reduce(function (a, x) { return a + x.monto; }, 0), h;
    h = puede > 0 ? "<p>Hoy puedes gastar <b>" + money(puede) + "</b> en el día a día, sin descuadrar el mes.</p>"
      : "<p>Por hoy ya usaste lo del día a día" + (hp.hoyGasto ? " (llevas " + money(hp.hoyGasto) + ")" : "") + ". Si puedes, deja lo demás para mañana.</p>";
    if (hp.hoyGasto > 0 && puede > 0) h += "<p>Hoy ya llevas " + money(hp.hoyGasto) + " de los " + money(base) + " que te tocan por día.</p>";
    else if (puede > 0) h += "<p>Sale de repartir lo que te queda para el día a día (" + money(Math.max(0, redondeoMil(hp.resto))) + ") en " + plural(hp.quedan, "día") + " que faltan del mes.</p>";
    if (venc.length) {
      h += "<p><b>Ojo:</b> Tienes " + (venc.length > 1 ? venc.length + " pagos vencidos por " + money(sv) + " (" + venc.slice(0, 2).map(function (x) { return esc(x.nombre); }).join(" y ") + (venc.length > 2 ? " y más" : "") + ")" : "vencido <b>" + esc(venc[0].nombre) + "</b> (" + money(venc[0].monto) + ")")
        + ". Esa plata va aparte del día a día: " + (venc.length > 1 ? "Págalos" : "Págalo") + " primero" + (t.saldo - sv < puede ? ", porque con lo que te queda no alcanza para las dos cosas" : " para no pagar recargos") + ".</p>";
    }
    return { html: h + prCalc(["Lo planeado para el día a día este mes: " + money(hp.plan) + ".", "Lo que ya gastaste en eso: " + money(hp.plan - hp.resto) + ".", "Lo que queda, repartido en los días que faltan, menos lo que llevas hoy.", "Los pagos fijos (arriendo, servicios, cuotas) van aparte."]) + prAviso(),
      chips: venc.length ? ["¿Qué tengo que pagar?", "¿Y mañana?", "¿Cómo cierro el mes?"] : ["¿Y mañana?", "¿Me alcanza para algo de $ 50.000?", "¿Cómo cierro el mes?"] };
  };
  // "¿Cómo hago pa ahorrar?", "ayúdame a ahorrar": Cuánto conviene ahorrar con sus números, y dónde se puede sacar
  var _prConsejo1 = PR_R.consejo;
  PR_R.consejo = function (q) {
    var t = q && q.texto || "";
    if (/\bahorr/.test(t) && !/mercado|supermercado|credito|prestamo|ayudame|cuanto (deberia|debo|tengo que|me toca) ahorrar/.test(t) && typeof prConsejoAhorro === "function") {
      var r = prConsejoAhorro(), a = typeof analizarMes === "function" ? analizarMes() : {}, rec = (a.recs || [])[0];
      if (rec) r.html = r.html.replace(/(<p class="pr-nota|<details|$)/, "<p>Y con tus números de este mes, de aquí puedes sacar: <b>" + esc(rec.titulo) + ".</b> " + esc(rec.texto) + "</p>$1");
      r.html = "<p>Lo que mejor funciona: Aparta el ahorro apenas te paguen, antes de gastar, como si fuera una cuenta más.</p>" + r.html;
      PR.ctx = null;
      return r;
    }
    return _prConsejo1(q);
  };
  function prVence(b) { var d = b.due; return b.dias < 0 ? "venció hace " + plural(-b.dias, "día") : b.dias === 0 ? "vence hoy" : "vence el " + d.getDate() + " de " + MESES[d.getMonth()]; }
  PR_R.alcanzaPagos = function (q) {
    var t = totalsOf(cur()), saldo = Math.max(0, t.saldo), pend = prPagosPendientes(35);
    var ws = q.texto.split(" ").filter(function (w) { return w.length > 3 && !/^(pagar|pagos|alcanza|alcanzar|tengo|cuentas|recibos|para|esta|este|que)$/.test(w); });
    var nom = pend.filter(function (b) {
      var n = nrm(b.nombre);
      return ws.some(function (w) { return new RegExp("\\b" + w.slice(0, 5)).test(n); }) || (/\bservicios\b/.test(q.texto) && /energia|luz|agua|gas|internet|servicio|telefono|celular|acueducto/.test(n)) || (/\btarjeta\b/.test(q.texto) && /tarjeta/.test(n));
    });
    PR.ctx = { intent: "pagos" };
    if (!pend.length) return { html: "<p>No tienes pagos pendientes en las próximas semanas. Te quedan " + money(saldo) + " de lo que te entró este mes.</p>", chips: ["¿Cómo cierro el mes?"] };
    var venc = pend.filter(function (b) { return b.dias < 0 && nom.indexOf(b) < 0; }), lista = nom.length ? venc.concat(nom) : pend;
    var suma = lista.reduce(function (a, b) { return a + b.monto; }, 0), h = "<p>Te quedan <b>" + money(saldo) + "</b> de lo que te entró este mes.</p>";
    h += '<ul class="pr-lista">' + lista.map(function (b) { return "<li>" + esc(b.nombre) + ": " + money(b.monto) + ", " + prVence(b) + "</li>"; }).join("") + "</ul>";
    if (saldo >= suma) h += "<p><b>Sí te alcanza" + (lista.length === 1 ? " para " + esc(lista[0].nombre) : " para esos pagos") + ".</b> Te quedarían unos " + money(redondeoMil(saldo - suma)) + ". Separa esa plata desde ya para no gastarla.</p>";
    else h += "<p><b>Con lo que tienes hoy no alcanza:</b> Te faltarían unos " + money(redondeoMil(suma - saldo)) + "." + (venc.length ? " Paga primero lo vencido." : "") + " Si antes de esa fecha te entra plata (la quincena, un pago), aparta de ahí lo que falta, y mientras tanto, solo lo necesario.</p>";
    return { html: h + prCalc(["Lo que te queda: Lo que te entró este mes menos lo que ya gastaste.", "Los pagos: Tus cuentas por pagar de las próximas cinco semanas" + (nom.length ? " (la que nombraste y lo vencido)." : ".")]) + prAviso(), chips: ["¿Cómo cierro el mes?", "¿Cuánto puedo gastar hoy?"] };
  };
  // Una plata extra (un trabajito, un bono): Cómo repartirla con sus números
  PR_R.extra = function (q) {
    if (!q.monto) { PR.espera = { tipo: "monto", intent: "extra" }; return { html: "<p>¡Qué bien! ¿De cuánto es esa plata? Te digo cómo repartirla con tus números.</p>", chips: ["$ 200.000", "$ 500.000", "$ 1.000.000"] }; }
    var venc = prPagosPendientes(0).filter(function (b) { return b.dias < 0; }), resto = q.monto, l = [];
    venc.forEach(function (b) { if (resto >= b.monto) { l.push(["Paga lo vencido (" + esc(b.nombre) + ")", b.monto, "evitas recargos y reportes"]); resto -= b.monto; } });
    var p = typeof planPrima === "function" ? planPrima(resto) : [["Ahorra o súmalo a una meta", resto]], dic = new Date().getMonth() === 11;
    p.forEach(function (x) { l.push([x[0].replace("Disfruta diciembre", dic ? "Disfruta diciembre" : "Date un gusto").replace("Aparta para enero", dic ? "Aparta para enero" : "Guárdalo para imprevistos"), x[1], x[2] || ""]); });
    PR.ctx = null;
    return { html: "<p>¡Qué bien que te entre esa plata! Con " + money(q.monto) + ", una forma de repartirla:</p><ul class=\"pr-lista\">" + l.map(function (x) { return "<li><b>" + x[0] + ":</b> " + money(x[1]) + (x[2] ? ". " + cap(x[2]) + "." : ".") + "</li>"; }).join("") + "</ul><p>Es una idea: Muévele las cifras a tu gusto, pero decide antes de que llegue, así no se va en cualquier cosa.</p>", chips: ["¿Cuánto debo?", "¿Cómo voy con mis metas?"] };
  };
  PR_R.sobroMes = function () {
    var ks = monthKeys().filter(function (k) { return k < state.mes; }), k = ks[ks.length - 1];
    PR.ctx = { intent: "ingresos" };
    if (!k) return { html: "<p>Todavía no tengo el mes pasado guardado. Cuando cierres este mes, te digo cuánto te sobró.</p>", chips: ["¿Cómo cierro el mes?"] };
    var t = totalsOf(state.meses[k]), nom = monthLabel(k).toLowerCase(), sob = t.ingReal - t.gasReal;
    var h = sob >= 0 ? "<p>En " + esc(nom) + " te sobraron <b>" + money(sob) + "</b>: Entraron " + money(t.ingReal) + " y salieron " + money(t.gasReal) + ".</p>"
      : "<p>En " + esc(nom) + " gastaste " + money(-sob) + " más de lo que te entró: Entraron " + money(t.ingReal) + " y salieron " + money(t.gasReal) + ".</p>";
    if (t.byGroup && t.byGroup.aho > 0) h += "<p>De lo que salió, " + money(t.byGroup.aho) + " fue para tu ahorro.</p>";
    return { html: h + prAviso(), chips: ["¿Cómo voy frente al mes pasado?", "¿Cómo cierro este mes?"] };
  };
  // "¿Cómo borro un gasto?": Lo que de verdad se puede hacer en la app
  if (typeof PR_COMO === "object") PR_COMO.unshift([/(borr|elimin|quit|corrig|correg|edit|cambi|arregl|deshac).{0,20}(gasto|ingreso|movimiento|compra|registro)/, "registrar", "Justo después de anotar un gasto te aparece <b>Deshacer</b> abajo de la pantalla. Si ya pasó, en <b>Movimientos</b> corrige el valor <b>Real</b> de esa fila del presupuesto."]);
  PR_R.deudasAngustia = function (q) {
    var r = PR_R.deudas(q);
    r.html = r.html.replace(/^<p>/, "<p>Respira: De las deudas se sale, paso a paso, y aquí te ayudo a ver el camino. ");
    return r;
  };
  // ---------- 6. Una frase que no entendí: Enviarla al equipo, solo si la persona quiere ----------
  // Se ofrece después de guardarla en el teléfono. Antes de enviar se muestra tal cual saldría: Sin cifras, correos,
  // enlaces ni palabras con mayúscula que no empiezan la frase (posibles nombres). El servidor la vuelve a limpiar
  // (netlify/lib/telemetria.mjs, limpiarFrase) y no guarda quién la envió.
  var PR_MARCAS = /^(Finti|Nequi|Daviplata|Bancolombia|Davivienda|Bbva|Bogota|Bogotá|Colombia|Medellin|Medellín|Cali|Barranquilla|Cartagena|Bucaramanga|Rappi|Uber|Didi|Indriver|Netflix|Spotify|Disney|Nu|Falabella|Exito|Éxito|Ara|Olimpica|Olímpica|Jumbo|Movistar|Claro|Tigo|Wom|Navidad|Premium|Soat|Dian|Datacredito|Datacrédito|Transmilenio|Pse|Nubank|Lulo|Rappipay|Addi|Sistecredito|Sistecrédito|Icetex|Colpensiones|Porvenir|Protección|Proteccion)$/i;
  function prLimpiarFrase(s) {
    var t = String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]/g, " ")
      .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[correo]").replace(/(?:https?:\/\/|www\.)\S+/gi, "[enlace]")
      .replace(/\$\s?\d(?:[\d.,]*\d)?|\d(?:[\d.,]*\d)?/g, "#"), inicio = true;
    t = t.split(/(\s+)/).map(function (w) {
      if (!w || /^\s+$/.test(w)) return w;
      var core = w.replace(/^[¿¡"'(«]+|[?!.,;:"')»]+$/g, ""), fuera = !inicio && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+$/.test(core) && !PR_MARCAS.test(core);
      inicio = /[.!?:]["')]?$/.test(w);
      return fuera ? w.replace(core, "[nombre]") : w;
    }).join("");
    return t.replace(/\s+/g, " ").trim().slice(0, 200);
  }
  function prOfrecerEnvio(texto) {
    var limpia = prLimpiarFrase(texto);
    if (!WEB || !limpia || limpia.replace(/[#\s\W]/g, "").length < 2) return false;
    PR.envio = limpia;
    prBurbuja("<p>La guardé en tu teléfono. ¿Me dejas enviarla al equipo de Finti para aprender a responderla? Saldría así, sin cifras, correos ni nombres, y sin saber quién la escribió:</p><p><b>\"" + esc(limpia) + "\"</b></p><p>Nada más de tus datos sale de aquí.</p>", "app");
    $("pr-chips").innerHTML = '<button type="button" class="pr-chip" data-ne-enviar>Sí, enviarla</button><button type="button" class="pr-chip" data-ne-no>No, solo guardarla</button>';
    return true;
  }
  function prEnviarFrase() {
    var t = PR.envio; PR.envio = null; $("pr-chips").innerHTML = "";
    if (!t) return;
    var listo = function (ok) { prBurbuja(ok ? "<p>¡Gracias! Ya la recibimos. Con frases como esta aprendo a entender mejor.</p>" : "<p>No pude enviarla ahora. Queda guardada en tu teléfono, en <b>Palabras que aprendí</b>.</p>", "app"); prDesplazar(); };
    try {
      fetch("/api/frase", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: t, de: "pregunta", v: VERSION_APP }) })
        .then(function (r) { listo(r.ok); }, function () { listo(false); });
    } catch (e) { listo(false); }
  }
  if (window.FinPreguntas) window.FinPreguntas.forma = prFormaComun;
