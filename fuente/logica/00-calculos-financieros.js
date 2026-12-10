// ===================== Cálculos financieros (puros) =====================
// Las cuentas de plata de la app, sin pantalla ni estado: reciben números y devuelven números. La página las usa
// a través de FinCalc y pruebas/calculos.test.mjs las compara con valores calculados aparte (fórmulas cerradas,
// tablas de referencia y casos extremos). Convenciones, en ARQUITECTURA.md ("Exactitud financiera"):
// - Moneda: pesos colombianos (COP) sin centavos. Se calcula con decimales y se redondea al peso solo al mostrar o
//   al guardar el resultado final; nunca se redondea un paso intermedio.
// - Tasas: en porcentaje (24,5 = 24,5 %). La tasa de las deudas es efectiva anual (E. A.), como la publica la
//   Superintendencia Financiera; la mensual equivalente es (1 + EA)^(1/12) - 1.
// - Fechas: meses de 30 días para prestaciones (como se liquida en Colombia), contando el primero y el último.
(function (root) {
  "use strict";

  function n(v) { v = +v; return isFinite(v) ? v : 0; }

  // ---------- Tasas ----------
  // Efectiva anual (%) → efectiva mensual (decimal). 26,8242 % E. A. ≈ 2 % mensual.
  function mensualDeEA(ea) { ea = n(ea); return ea <= -100 ? -1 : Math.pow(1 + ea / 100, 1 / 12) - 1; }
  // Efectiva mensual (decimal) → efectiva anual (%)
  function eaDeMensual(m) { return (Math.pow(1 + n(m), 12) - 1) * 100; }
  // Nominal anual mes vencido (%) → efectiva anual (%). 24 % N. M. V. = 2 % mensual = 26,82 % E. A.
  function eaDeNominalMV(nmv) { return eaDeMensual(n(nmv) / 100 / 12); }

  // ---------- Amortización (cuota fija, sistema francés) ----------
  // Cuota para pagar `saldo` en `meses` cuotas iguales con tasa mensual `r` (decimal). Con r = 0, saldo / meses.
  function cuotaFija(saldo, r, meses) {
    saldo = n(saldo); r = n(r); meses = Math.floor(n(meses));
    if (saldo <= 0 || meses <= 0) return 0;
    if (r === 0) return saldo / meses;
    return saldo * r / (1 - Math.pow(1 + r, -meses));
  }
  // Tabla mes a mes. La última cuota se ajusta para que el saldo termine en cero exacto.
  function tablaAmortizacion(saldo, r, meses) {
    var c = cuotaFija(saldo, r, meses), s = n(saldo), filas = [];
    for (var m = 1; m <= meses && s > 0; m++) {
      var i = s * r, cuota = m === meses ? s + i : Math.min(c, s + i), abono = cuota - i;
      s = Math.max(0, s - abono);
      filas.push({ mes: m, cuota: cuota, interes: i, abono: abono, saldo: s });
    }
    return filas;
  }

  // Mes a mes de una deuda con una cuota que tú eliges (la mínima de la tarjeta, por ejemplo). Se detiene al pagarla,
  // a los `max` meses o en el primer mes si la cuota no alcanza ni para los intereses (`nunca`).
  function tablaPorCuota(saldo, ea, cuota, max) {
    var s = Math.max(0, n(saldo)), r = mensualDeEA(ea), c = Math.max(0, n(cuota)), filas = [], interes = 0;
    max = max || 600;
    if (s > 0 && c <= s * r) return { filas: [], meses: 0, interes: 0, pagado: 0, nunca: true };
    for (var m = 1; m <= max && s > 0.5; m++) {
      var i = s * r, final = s + i <= c + 0.5, pago = final ? s + i : c, abono = pago - i;   // la última salda exacto
      s = final ? 0 : s - abono; interes += i;
      filas.push({ mes: m, cuota: pago, interes: i, abono: abono, saldo: s });
    }
    return { filas: filas, meses: s > 0.5 ? 0 : filas.length, interes: interes, pagado: filas.reduce(function (a, f) { return a + f.cuota; }, 0), nunca: false };
  }
  // Una tasa en cualquiera de las tres formas → las tres. tipo: "ea" (efectiva anual %), "nmv" (nominal mes vencido %)
  // o "mv" (mensual vencida %).
  function convertirTasa(valor, tipo) {
    var v = n(valor), m = tipo === "mv" ? v / 100 : tipo === "nmv" ? v / 100 / 12 : mensualDeEA(v);
    return { ea: eaDeMensual(m), nmv: m * 12 * 100, mv: m * 100 };
  }

  // ---------- Plan para salir de deudas (avalancha o bola de nieve) ----------
  // deudas: [{ id, nombre, saldo, tasa (E. A. %), cuota }]. Cada mes: se suman los intereses, se paga la cuota de
  // cada deuda y lo que sobra (el pago extra y, con `rollover`, las cuotas de las deudas ya pagadas) va a la deuda
  // que toca según el método. Avalancha: la de tasa más alta; bola de nieve: la de saldo más pequeño.
  // Saldos de menos de 50 centavos cuentan como pagados (el redondeo del peso).
  function simularDeudas(deudas, extra, metodo, rollover) {
    var ds = (deudas || []).filter(function (d) { return n(d.saldo) > 0; }).map(function (d) {
      return { id: d.id, nombre: d.nombre, b: n(d.saldo), r: mensualDeEA(d.tasa), cuota: Math.max(0, n(d.cuota)), paid: 0 };
    });
    var res = { ok: true, months: 0, interest: 0, order: [] };
    if (!ds.length) return res;
    extra = Math.max(0, n(extra));
    var budget = ds.reduce(function (s, d) { return s + d.cuota; }, 0) + extra;
    for (var m = 1; m <= 600; m++) {
      var active = ds.filter(function (d) { return d.b > 0.5; });
      if (!active.length) break;
      active.forEach(function (d) { var i = d.b * d.r; d.b += i; res.interest += i; });
      var avail = rollover ? budget : active.reduce(function (s, d) { return s + d.cuota; }, 0) + extra;
      active.forEach(function (d) { var p = Math.min(d.cuota, d.b, avail); d.b -= p; avail -= p; });
      active.filter(function (d) { return d.b > 0.5; })
        .sort(metodo === "bola" ? function (a, b) { return a.b - b.b; } : function (a, b) { return b.r - a.r || a.b - b.b; })
        .forEach(function (d) { if (avail <= 0) return; var p = Math.min(avail, d.b); d.b -= p; avail -= p; });
      active.forEach(function (d) { if (d.b <= 0.5 && !d.paid) d.paid = m; });
    }
    res.ok = ds.every(function (d) { return d.paid > 0; });
    res.months = res.ok ? Math.max.apply(null, ds.map(function (d) { return d.paid; })) : 600;
    res.order = ds.slice().sort(function (a, b) { return (a.paid || 9999) - (b.paid || 9999); });
    return res;
  }

  // ---------- Prestaciones sociales (empleados) ----------
  // Días entre dos fechas con meses de 30, contando el primero y el último: 1 de enero a 30 de junio = 180.
  function dias360(a, b) {
    return (b.getFullYear() - a.getFullYear()) * 360 + (b.getMonth() - a.getMonth()) * 30 + (Math.min(b.getDate(), 30) - Math.min(a.getDate(), 30)) + 1;
  }
  function semestre(hoy) {
    var y = hoy.getFullYear(), primero = hoy.getMonth() < 6;
    return { ini: new Date(y, primero ? 0 : 6, 1), fin: new Date(y, primero ? 5 : 11, 30), paga: primero ? "30 de junio" : "20 de diciembre", nombre: primero ? "de junio" : "de diciembre", id: y + "-" + (primero ? 1 : 2) };
  }
  // Prima de servicios (base × días del semestre / 360), cesantías (base × días del año / 360) e intereses de
  // cesantías (12 % anual proporcional). La base suma el auxilio de transporte a quien gana hasta 2 SMMLV.
  // Desde 13 SMMLV se asume salario integral (10 SMMLV + 30 % de factor prestacional): sin prima ni cesantías.
  // p: { smmlv, auxTransporte }
  function prima(salario, ingreso, hoy, p) {
    salario = n(salario); hoy = hoy || new Date();
    var y = hoy.getFullYear(), s = semestre(hoy), integral = salario >= 13 * p.smmlv;
    var aux = salario > 0 && salario <= 2 * p.smmlv ? p.auxTransporte : 0, base = salario + aux;
    var desde = function (ini) { return ingreso && ingreso > ini ? ingreso : ini; };
    var dSem = Math.max(0, Math.min(180, dias360(desde(s.ini), s.fin))), dAno = Math.max(0, Math.min(360, dias360(desde(new Date(y, 0, 1)), new Date(y, 11, 30))));
    if (ingreso && ingreso > s.fin) dSem = 0;
    if (ingreso && ingreso > new Date(y, 11, 30)) dAno = 0;
    var ces = base * dAno / 360;
    return { integral: integral, aux: aux, base: base, sem: s, diasSem: dSem, diasAno: dAno, prima: integral ? 0 : Math.round(base * dSem / 360),
      cesantias: integral ? 0 : Math.round(ces), intereses: integral ? 0 : Math.round(ces * 0.12 * dAno / 360), ano: y };
  }

  // ---------- Seguridad social de independientes ----------
  // IBC: 40 % del ingreso, entre 1 y 25 SMMLV. Salud 12,5 %, pensión 16 %, ARL riesgo I 0,522 %.
  // Fondo de solidaridad pensional (Ley 797 de 2003, art. 8; la reforma de la Ley 2381 de 2024 está suspendida):
  // 1 % desde 4 SMMLV y, desde 16 SMMLV, 0,2 puntos más por cada salario: 1,2 % (16 a 17), 1,4 % (17 a 18),
  // 1,6 % (18 a 19), 1,8 % (19 a 20, inclusive) y 2 % (más de 20). Cada aporte se redondea a la centena de arriba, como en la PILA.
  function tasaSolidaridad(ibc, smmlv) {
    var x = ibc / smmlv;
    if (x < 4) return 0;
    if (x < 16) return 0.01;
    if (x > 20) return 0.02;
    return 0.01 + 0.002 * Math.min(4, Math.floor(x - 16) + 1);
  }
  function seguridadIndependiente(ingreso, arl, smmlv) {
    ingreso = n(ingreso);
    var ibc = Math.min(25 * smmlv, Math.max(smmlv, Math.round(ingreso * 0.4))), tfsp = tasaSolidaridad(ibc, smmlv);
    var r = function (v) { return Math.ceil(v / 100) * 100; };
    var sal = r(ibc * 0.125), pen = r(ibc * 0.16), fsp = r(ibc * tfsp), ar = arl ? r(ibc * 0.00522) : 0;
    return { ibc: ibc, salud: sal, pension: pen, fsp: fsp, tasaFsp: tfsp, arl: ar, total: sal + pen + fsp + ar, bajo: ingreso < smmlv };
  }

  // ---------- Impuestos ----------
  // ¿Declaro renta? Topes de personas naturales: ingresos brutos desde 1.400 UVT; patrimonio, compras con tarjeta,
  // compras totales o consignaciones de más de 4.500 / 1.400 UVT del año gravable.
  function topesRenta(uvt) { return { uvt: uvt, ingresos: 1400 * uvt, patrimonio: 4500 * uvt, tarjeta: 1400 * uvt, compras: 1400 * uvt, consignaciones: 1400 * uvt }; }
  function renta(d, uvt) {
    var t = topesRenta(uvt), l = [
      ["ingresos", "Lo que te entró", n(d.ingresos) >= t.ingresos, t.ingresos, n(d.ingresos)],
      ["patrimonio", "Lo que tienes", n(d.patrimonio) > t.patrimonio, t.patrimonio, n(d.patrimonio)],
      ["tarjeta", "Compras con tarjeta de crédito", n(d.tarjeta) > t.tarjeta, t.tarjeta, n(d.tarjeta)],
      ["compras", "Todas tus compras", n(d.compras) > t.compras, t.compras, n(d.compras)],
      ["consignaciones", "Consignaciones y depósitos", n(d.consignaciones) > t.consignaciones, t.consignaciones, n(d.consignaciones)]];
    return { topes: t, lista: l, debe: l.some(function (x) { return x[2]; }) };
  }
  // 4x1000 (GMF): 0,4 % de lo que sale de las cuentas. Una cuenta exenta no paga por los primeros 350 UVT del mes.
  function gmf(mov, exenta, uvt) {
    mov = Math.max(0, n(mov));
    var tope = 350 * uvt, sin = Math.round(mov * 0.004), con = Math.round(Math.max(0, mov - tope) * 0.004);
    return { tope: tope, sinExencion: sin, conExencion: con, ahorroAno: (sin - con) * 12, pagas: exenta ? con : sin };
  }

  // ---------- Dividir una cuenta ----------
  // Cada persona pone lo mismo, redondeado a `paso` pesos; tu parte absorbe la diferencia para que todo sume
  // exactamente el total. Si el redondeo hacia arriba te dejara en negativo (cuentas muy pequeñas), se redondea hacia abajo.
  function dividir(total, otros, paso) {
    total = Math.max(0, Math.round(n(total))); otros = Math.max(0, Math.floor(n(otros))); paso = paso || 50;
    var cada = Math.round(total / (otros + 1) / paso) * paso;
    if (cada * otros > total) cada = Math.floor(total / (otros + 1) / paso) * paso;
    return { cada: cada, mio: total - cada * otros };
  }

  // ---------- Variación porcentual ----------
  // (actual / anterior) - 1. Sin base (anterior en cero o negativo) no hay variación que mostrar: null.
  function variacion(actual, anterior) { actual = n(actual); anterior = n(anterior); return anterior > 0 ? actual / anterior - 1 : null; }

  // ---------- Cifras en letras (cuenta de cobro) ----------
  // 1.250.000 → "un millón doscientos cincuenta mil pesos"
  function enLetras(v) {
    v = Math.floor(Math.abs(n(v)));
    var U = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
    var D = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
    var C = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];
    function cien(x) { if (x === 100) return "cien"; var c = Math.floor(x / 100), r = x % 100, s = C[c]; if (r) s += (s ? " " : "") + (r < 30 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? " y " + U[r % 10] : "")); return s; }
    function un(t) { return t.replace(/veintiuno$/, "veintiún").replace(/uno$/, "un"); }
    function mil(x) { var m = Math.floor(x / 1000), r = x % 1000, s = m ? (m === 1 ? "" : un(cien(m)) + " ") + "mil " : ""; if (r) s += cien(r); return s.trim(); }
    if (!v) return "cero pesos";
    if (v === 1) return "un peso";
    var mm = Math.floor(v / 1e6), r = v % 1e6, s = mm ? (mm === 1 ? "un millón" : un(mil(mm)) + " millones") : "";
    if (r) s += (s ? " " : "") + un(mil(r));
    return s + (r === 0 && mm ? " de pesos" : " pesos");
  }

  root.FinCalc = {
    mensualDeEA: mensualDeEA, eaDeMensual: eaDeMensual, eaDeNominalMV: eaDeNominalMV,
    cuotaFija: cuotaFija, tablaAmortizacion: tablaAmortizacion, tablaPorCuota: tablaPorCuota, convertirTasa: convertirTasa, simularDeudas: simularDeudas,
    dias360: dias360, semestre: semestre, prima: prima,
    tasaSolidaridad: tasaSolidaridad, seguridadIndependiente: seguridadIndependiente,
    topesRenta: topesRenta, renta: renta, gmf: gmf, dividir: dividir, variacion: variacion, enLetras: enLetras
  };
})(typeof window !== "undefined" ? window : globalThis);
