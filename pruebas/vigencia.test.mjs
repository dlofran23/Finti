// Cifras que envejecen: salario mínimo, auxilio de transporte, UVT, inflación y tasa de usura.
// CLAUDE.md pide actualizarlas cada año (o cada mes, las del asesor). Esta prueba avisa (sin fallar, por decisión del
// dueño) cuando se pasaron; en GitHub el aviso sale también como advertencia en la revisión:
// - SMMLV_TABLA (salario mínimo y auxilio de transporte) y la UVT del año en curso: desde el 1 de febrero (el decreto y la
//   resolución salen en diciembre).
// - Inflación y usura del asesor predictivo: con más de 120 días.
import fs from "node:fs";
const leer = (f) => fs.readFileSync(new URL("../fuente/logica/" + f, import.meta.url), "utf8");
const hoy = process.env.HOY ? new Date(process.env.HOY) : new Date(), ano = hoy.getFullYear(), febrero = hoy.getMonth() >= 1;
// Si no encuentra una cifra, sí falla: quiere decir que el código cambió y la revisión ya no sirve.
let fallas = 0; const falla = (m) => { fallas++; console.log("FALLA:", m); };
const avisos = []; const avisa = (m) => { avisos.push(m); console.log("AVISO:", m);
  if (process.env.GITHUB_ACTIONS) console.log("::warning title=Cifra vencida::" + m); };
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const indep = leer("54-para-independientes.js"), prima = leer("65-prima-renta-y-4x1000.js"), asesor = leer("18-asesor-predictivo.js");
const tabla = /SMMLV_TABLA = \{([\s\S]*?)\};/.exec(indep);
if (!tabla) falla("no encontré SMMLV_TABLA en 54-para-independientes.js");
else if (febrero && !new RegExp("\\b" + ano + ":\\s*\\{\\s*smmlv:").test(tabla[1])) avisa(`SMMLV_TABLA no tiene ${ano}: agrega el salario mínimo y el auxilio de transporte del decreto de ${ano}`);
const uvt = /COL_UVT = \{([^}]*)\}/.exec(prima);
if (!uvt) falla("no encontré COL_UVT en 65-prima-renta-y-4x1000.js");
else if (febrero && !new RegExp("\\b" + ano + "\\s*:").test(uvt[1])) avisa(`COL_UVT no tiene la UVT de ${ano}: agrégala con la resolución de la DIAN`);

for (const [campo, nombre] of [["inflacionFuente", "inflación"], ["usuraFuente", "tasa de usura"]]) {
  const m = new RegExp(campo + ': "[^"]*?(' + MESES.join("|") + ') de (\\d{4})"').exec(asesor);
  if (!m) { falla(`no encontré la fecha de ${campo} en 18-asesor-predictivo.js`); continue; }
  const desde = new Date(+m[2], MESES.indexOf(m[1]), 1), dias = (hoy - desde) / 864e5;
  if (dias > 120) avisa(`la ${nombre} del asesor es de ${m[1]} de ${m[2]} (${Math.round(dias)} días): actualízala en SUPUESTOS`);
}

console.log(fallas ? `${fallas} fallas` : avisos.length ? `AVISO: ${avisos.length} cifras por actualizar (detalle: node pruebas/vigencia.test.mjs)` : "cifras vigentes: bien");
process.exit(fallas ? 1 : 0);
