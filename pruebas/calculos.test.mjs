// Exactitud financiera: compara FinCalc (fuente/logica/00-calculos-financieros.js) con valores calculados aparte:
// fórmulas cerradas, cifras escritas a mano y propiedades que deben cumplirse siempre (la división suma el total, el
// saldo termina en cero, avalancha nunca cobra más intereses que bola de nieve).
import fs from "node:fs"; import vm from "node:vm";
let fallas = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fallas++; console.log("FALLA:", m); } };
const cerca = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, m + ` (dio ${a}, se esperaba ${b})`);
const ctx = { Math, Date, isFinite };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../fuente/logica/00-calculos-financieros.js", import.meta.url), "utf8"), ctx);
const F = ctx.FinCalc;
const SMMLV = 1750905, AUX = 249095;   // decreto del salario mínimo y del auxilio de transporte de 2026

// ---------- Tasas ----------
const EA2 = (1.02 ** 12 - 1) * 100;   // 2 % mensual = 26,8241794562545 % E. A.
cerca(EA2, 26.8241794562545, 1e-9, "2 % mensual en E. A.");
cerca(F.mensualDeEA(EA2), 0.02, 1e-12, "E. A. → mensual");
cerca(F.eaDeMensual(0.02), EA2, 1e-9, "mensual → E. A.");
cerca(F.eaDeNominalMV(24), EA2, 1e-9, "24 % N. M. V. = 26,82 % E. A.");
cerca(F.mensualDeEA(0), 0, 0, "tasa cero");
cerca(F.mensualDeEA(12), 0.00948879293458, 1e-12, "12 % E. A. = 0,9489 % mensual (no 1 %)");
ok(F.mensualDeEA(-150) === -1, "tasa absurda no da NaN");
ok(F.mensualDeEA("abc") === 0, "texto como tasa cuenta como cero");

// ---------- Cuota fija y amortización ----------
// Factor de anualidad a 12 meses al 2 %: 0,09455960 (tabla financiera)
cerca(F.cuotaFija(1_000_000, 0.02, 12), 94559.5966, 1e-3, "cuota de 1 millón a 12 meses al 2 %");
cerca(F.cuotaFija(1_200_000, 0, 12), 100000, 0, "cuota sin intereses");
ok(F.cuotaFija(0, 0.02, 12) === 0 && F.cuotaFija(1000, 0.02, 0) === 0, "sin saldo o sin plazo, cuota cero");
{
  const t = F.tablaAmortizacion(1_000_000, 0.02, 12);
  ok(t.length === 12, "12 filas");
  ok(t[t.length - 1].saldo === 0, "el saldo termina en cero exacto");
  cerca(t.reduce((a, f) => a + f.abono, 0), 1_000_000, 1e-6, "los abonos suman el préstamo");
  cerca(t.reduce((a, f) => a + f.interes, 0), 12 * 94559.59662295 - 1_000_000, 1e-3, "intereses = cuotas - préstamo");
  cerca(t[0].interes, 20000, 1e-9, "interés del primer mes: 2 % del saldo");
  ok(t.every((f, i) => i === 0 || f.saldo < t[i - 1].saldo), "el saldo siempre baja");
}

// ---------- Mes a mes con una cuota elegida ----------
{
  const c = F.cuotaFija(1_000_000, 0.02, 12);
  const t = F.tablaPorCuota(1_000_000, EA2, c);
  ok(t.meses === 12 && !t.nunca, "con la cuota de la tabla francesa, 12 meses (dio " + t.meses + ")");
  cerca(t.interes, 12 * c - 1_000_000, 1e-3, "mismos intereses que la tabla francesa");
  cerca(t.pagado, 1_000_000 + t.interes, 1e-6, "lo pagado = préstamo + intereses");
  ok(t.filas[t.filas.length - 1].saldo === 0, "termina en cero");
  const a = F.tablaAmortizacion(1_000_000, 0.02, 12);
  ok(t.filas.every((f, i) => Math.abs(f.saldo - a[i].saldo) < 1e-6), "mes a mes igual a la tabla de amortización");
  const sin = F.tablaPorCuota(1_000_000, 0, 300_000);
  ok(sin.meses === 4 && sin.filas[3].cuota === 100_000, "sin intereses: 3 de 300.000 y la última de 100.000");
  ok(F.tablaPorCuota(1_000_000, EA2, 20_000).nunca, "cuota igual a los intereses: nunca termina");
  const corta = F.tablaPorCuota(1_000_000, EA2, 20_001, 24);
  ok(corta.meses === 0 && corta.filas.length === 24, "si no termina dentro del máximo, meses = 0");
}
{
  const t = F.convertirTasa(24, "nmv");
  cerca(t.ea, EA2, 1e-9, "24 % N. M. V. → 26,82 % E. A."); cerca(t.mv, 2, 1e-12, "→ 2 % mensual");
  const e = F.convertirTasa(EA2, "ea");
  cerca(e.nmv, 24, 1e-9, "26,82 % E. A. → 24 % N. M. V."); cerca(e.mv, 2, 1e-9, "→ 2 % mensual");
  const m = F.convertirTasa(2, "mv");
  cerca(m.ea, EA2, 1e-9, "2 % mensual → E. A."); cerca(m.nmv, 24, 1e-12, "2 % mensual → 24 % N. M. V.");
  cerca(F.convertirTasa(0, "ea").ea, 0, 0, "tasa cero en las tres formas");
}

// ---------- Plan de deudas ----------
{
  const c = F.cuotaFija(1_000_000, 0.02, 12);
  const r = F.simularDeudas([{ id: "a", nombre: "Tarjeta", saldo: 1_000_000, tasa: EA2, cuota: c }], 0, "avalancha", true);
  ok(r.ok && r.months === 12, "con la cuota de la tabla, 12 meses (dio " + r.months + ")");
  cerca(r.interest, 12 * c - 1_000_000, 1, "intereses iguales a los de la tabla");
}
{
  const r = F.simularDeudas([{ saldo: 1_000_000, tasa: 0, cuota: 100_000 }], 0, "avalancha", true);
  ok(r.ok && r.months === 10 && r.interest === 0, "sin intereses: 10 cuotas de 100.000");
  const x = F.simularDeudas([{ saldo: 1_000_000, tasa: 0, cuota: 100_000 }], 100_000, "avalancha", true);
  ok(x.months === 5, "con 100.000 extra, 5 meses (dio " + x.months + ")");
}
{
  // Cuota de 15.000 sobre 1 millón al 2 % mensual: no cubre los 20.000 de intereses
  const r = F.simularDeudas([{ saldo: 1_000_000, tasa: EA2, cuota: 15_000 }], 0, "avalancha", true);
  ok(!r.ok && r.months === 600, "una cuota menor que los intereses nunca termina");
}
{
  const ds = [
    { id: "tc", nombre: "Tarjeta", saldo: 3_000_000, tasa: 28, cuota: 150_000 },
    { id: "lb", nombre: "Libre inversión", saldo: 800_000, tasa: 18, cuota: 80_000 },
    { id: "ve", nombre: "Vehículo", saldo: 12_000_000, tasa: 14, cuota: 400_000 }];
  const av = F.simularDeudas(ds, 200_000, "avalancha", true), bo = F.simularDeudas(ds, 200_000, "bola", true);
  const min = F.simularDeudas(ds, 0, "avalancha", false);
  ok(av.ok && bo.ok && min.ok, "los tres planes terminan");
  ok(av.interest <= bo.interest + 1, "avalancha no cobra más intereses que bola de nieve");
  ok(av.order[0].id === "tc", "avalancha termina primero la tarjeta (tasa más alta)");
  ok(bo.order[0].id === "lb", "bola de nieve termina primero la más pequeña");
  ok(av.months < min.months && av.interest < min.interest, "el pago extra acorta el plazo y baja los intereses");
  ok(ds[0].saldo === 3_000_000, "la simulación no cambia las deudas guardadas");
}
ok(F.simularDeudas([], 0, "bola", true).months === 0, "sin deudas, cero meses");

// ---------- Prima, cesantías e intereses ----------
const p = { smmlv: SMMLV, auxTransporte: AUX }, dic = new Date(2026, 11, 10);
ok(F.dias360(new Date(2026, 0, 1), new Date(2026, 5, 30)) === 180, "primer semestre: 180 días");
ok(F.dias360(new Date(2026, 6, 1), new Date(2026, 11, 30)) === 180, "segundo semestre: 180 días");
ok(F.dias360(new Date(2026, 0, 1), new Date(2026, 11, 30)) === 360, "año: 360 días");
ok(F.dias360(new Date(2026, 9, 31), new Date(2026, 11, 30)) === 61, "el 31 cuenta como 30");
{
  const r = F.prima(2_000_000, null, dic, p);   // base 2.249.095 con auxilio
  ok(r.aux === AUX && r.base === 2_249_095, "auxilio de transporte hasta 2 SMMLV");
  ok(r.prima === 1_124_548, "prima de un semestre completo: base / 2 (dio " + r.prima + ")");
  ok(r.cesantias === 2_249_095, "cesantías de un año completo: una base");
  ok(r.intereses === 269_891, "intereses de cesantías: 12 % (dio " + r.intereses + ")");
  ok(r.sem.paga === "20 de diciembre", "la prima de diciembre se paga el 20");
}
{
  const r = F.prima(2_000_000, new Date(2026, 9, 1), dic, p);   // entró el 1 de octubre: 90 días
  ok(r.diasSem === 90 && r.diasAno === 90, "90 días trabajados");
  ok(r.prima === 562_274, "prima proporcional (dio " + r.prima + ")");
  ok(r.intereses === 16_868, "intereses proporcionales: 12 % × 90 / 360 (dio " + r.intereses + ")");
}
ok(F.prima(4_000_000, null, dic, p).aux === 0, "sin auxilio por encima de 2 SMMLV");
ok(F.prima(2 * SMMLV, null, dic, p).aux === AUX, "con auxilio en exactamente 2 SMMLV");
{ const r = F.prima(13 * SMMLV, null, dic, p); ok(r.integral && r.prima === 0 && r.cesantias === 0, "salario integral: sin prima ni cesantías"); }
ok(F.prima(2_000_000, new Date(2027, 0, 5), dic, p).prima === 0, "si aún no entra, no hay prima");

// ---------- Seguridad social de independientes ----------
{
  const r = F.seguridadIndependiente(5_000_000, true, SMMLV);   // IBC 2.000.000
  ok(r.ibc === 2_000_000, "IBC del 40 %");
  ok(r.salud === 250_000 && r.pension === 320_000 && r.arl === 10_500 && r.fsp === 0, "12,5 %, 16 % y ARL I redondeada a la centena de arriba");
  ok(r.total === 580_500, "total");
}
{
  const r = F.seguridadIndependiente(1_000_000, false, SMMLV);
  ok(r.ibc === SMMLV && r.bajo, "IBC mínimo: un salario mínimo");
  ok(r.salud === 218_900 && r.pension === 280_200, "aportes sobre el mínimo, a la centena de arriba");
}
ok(F.seguridadIndependiente(2e8, false, SMMLV).ibc === 25 * SMMLV, "IBC máximo: 25 salarios mínimos");
ok(F.tasaSolidaridad(3.99 * SMMLV, SMMLV) === 0, "sin solidaridad por debajo de 4 SMMLV");
ok(F.tasaSolidaridad(4 * SMMLV, SMMLV) === 0.01, "1 % desde 4 SMMLV");
cerca(F.tasaSolidaridad(16.5 * SMMLV, SMMLV), 0.012, 1e-12, "1,2 % entre 16 y 17");
cerca(F.tasaSolidaridad(17.5 * SMMLV, SMMLV), 0.014, 1e-12, "1,4 % entre 17 y 18");
cerca(F.tasaSolidaridad(19.5 * SMMLV, SMMLV), 0.018, 1e-12, "1,8 % entre 19 y 20");
cerca(F.tasaSolidaridad(20 * SMMLV, SMMLV), 0.018, 1e-12, "1,8 % en exactamente 20");
cerca(F.tasaSolidaridad(22 * SMMLV, SMMLV), 0.02, 1e-12, "2 % por encima de 20");
{ const r = F.seguridadIndependiente(25_000_000, false, SMMLV); ok(r.fsp === 100_000, "1 % sobre un IBC de 10 millones"); }
{ const r = F.seguridadIndependiente(1e8, false, SMMLV); ok(r.fsp === 800_000, "2 % sobre un IBC de 40 millones (dio " + r.fsp + ")"); }

// ---------- Renta y 4x1000 ----------
{
  const u = 49_799;   // UVT de 2025 (Resolución DIAN 193 de 2024)
  const t = F.topesRenta(u);
  ok(t.ingresos === 69_718_600 && t.patrimonio === 224_095_500, "topes de 1.400 y 4.500 UVT");
  ok(F.renta({ ingresos: 69_718_600 }, u).debe, "ingresos iguales al tope: declara");
  ok(!F.renta({ patrimonio: 224_095_500 }, u).debe, "patrimonio igual al tope: no declara (debe pasarlo)");
  ok(F.renta({ consignaciones: 69_718_601 }, u).debe, "consignaciones por encima del tope: declara");
  ok(!F.renta({}, u).debe, "sin datos, no declara");
}
{
  const g = F.gmf(10_000_000, false, 52_374);   // tope 350 UVT de 2026 = 18.330.900
  ok(g.tope === 18_330_900 && g.sinExencion === 40_000 && g.conExencion === 0 && g.ahorroAno === 480_000, "4x1000 de 10 millones al mes");
  ok(F.gmf(20_000_000, true, 52_374).pagas === 6_676, "con cuenta exenta solo paga lo que pasa del tope");
  ok(F.gmf(-5, false, 52_374).pagas === 0, "movimiento negativo cuenta como cero");
}

// ---------- Dividir una cuenta ----------
{
  let mal = 0;
  for (let total = 0; total <= 300_000; total += 137) for (let otros = 1; otros <= 7; otros++) {
    const d = F.dividir(total, otros, 50);
    if (d.cada * otros + d.mio !== total || d.mio < 0 || d.cada % 50 !== 0) mal++;
  }
  ok(mal === 0, "dividir: siempre suma el total, tu parte nunca es negativa y cada parte es múltiplo de 50 (" + mal + " casos mal)");
  const d = F.dividir(100_000, 2, 50);
  ok(d.cada === 33_350 && d.mio === 33_300, "100.000 entre tres");
  ok(F.dividir(80, 2, 50).mio >= 0, "cuenta muy pequeña: tu parte no queda negativa");
}

// ---------- Variación y cifras en letras ----------
cerca(F.variacion(110, 100), 0.1, 1e-12, "variación del 10 %");
ok(F.variacion(50, 0) === null, "sin mes anterior no hay variación");
const L = { 0: "cero pesos", 1: "un peso", 21: "veintiún pesos", 100: "cien pesos", 101: "ciento un pesos", 1100: "mil cien pesos",
  21_000: "veintiún mil pesos", 1_000_000: "un millón de pesos", 2_021_000: "dos millones veintiún mil pesos",
  1_250_000: "un millón doscientos cincuenta mil pesos", 31_000_000: "treinta y un millones de pesos", 999_999: "novecientos noventa y nueve mil novecientos noventa y nueve pesos" };
for (const [v, t] of Object.entries(L)) ok(F.enLetras(+v) === t, `${v} en letras: "${F.enLetras(+v)}"`);

console.log(fallas ? `${fallas} fallas de ${n}` : `cálculos financieros: ${n} verificaciones bien`);
process.exit(fallas ? 1 : 0);
