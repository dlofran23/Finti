// Abre una opción como lo haría la persona desde el menú corto (diciembre de 2026): primero la pantalla donde vive
// (Herramientas, Ajustes, Movimientos o Tu presupuesto) y luego su tarjeta o botón.
const DONDE = {
  ajustes: ['btn-fuentes-menu', 'btn-avisos-menu', 'btn-privado-menu', 'btn-xlsx', 'btn-copy', 'btn-export', 'f-import', 'btn-colores', 'btn-guias-menu', 'btn-aprendidas-menu', 'btn-pqr'],
  herramientas: ['btn-lista-menu', 'btn-donde-menu', 'btn-ysi-menu', 'btn-col-menu', 'btn-negocio-menu', 'btn-indep-menu', 'btn-carta-menu', 'btn-historia-menu', 'btn-anio-menu', 'btn-retos-menu', 'btn-invita-menu'],
  movimientos: ['btn-bandeja-menu', 'btn-extracto-menu'],
  presupuesto: ['btn-plantilla-menu'],
};
const pantallaDe = (id) => Object.keys(DONDE).find((v) => DONDE[v].includes(id));
async function abrirOpcion(p, id, click) {
  click = click || p.click.bind(p);
  const v = pantallaDe(id); if (!v) throw new Error('abrirOpcion: no sé dónde vive ' + id);
  if (!(await p.isVisible('#lateral [data-tab="' + v + '"]'))) { await click((await p.isVisible('#btn-menu')) ? '#btn-menu' : '#barra-mas'); await p.waitForTimeout(300); }
  await click('#lateral [data-tab="' + v + '"]'); await p.waitForTimeout(400);
  await click('[data-view="' + v + '"] [data-clic="' + id + '"]');
}
module.exports = { abrirOpcion, pantallaDe, DONDE };
